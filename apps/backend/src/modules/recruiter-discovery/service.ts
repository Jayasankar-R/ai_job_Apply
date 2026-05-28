import dns from "dns/promises";
import { env } from "../../core/config/env.js";
import { logger } from "../../core/logger/logger.js";
import { RecruiterDiscoveryRepository } from "./repository.js";
import { AppError } from "../../core/errors/app-error.js";

export type VerificationResult = {
  isValid: boolean;
  score: number;
  mxRecords: boolean;
  smtpCheck: boolean;
  status: string;
  source: string; // "hunter" or "local"
  raw?: any;
};

export class RecruiterDiscoveryService {
  constructor(private readonly repository: RecruiterDiscoveryRepository) {}

  /**
   * Helper to clean names for email construction
   */
  private cleanNamePart(part: string): string {
    return part
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]/g, "");
  }

  /**
   * Validate email format and MX records
   */
  async validateEmail(email: string): Promise<VerificationResult> {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        isValid: false,
        score: 0,
        mxRecords: false,
        smtpCheck: false,
        status: "invalid_format",
        source: "local",
      };
    }

    const domain = email.split("@")[1] || "";

    // If Hunter.io API Key is configured, use it for validation
    if (env.HUNTER_API_KEY) {
      try {
        const url = `https://api.hunter.io/v2/email-verifier?email=${encodeURIComponent(
          email
        )}&api_key=${env.HUNTER_API_KEY}`;
        const response = await fetch(url);
        
        if (response.ok) {
          const json = (await response.json()) as any;
          const hunterData = json.data;

          return {
            isValid: hunterData.status === "valid" || hunterData.status === "accept_all",
            score: hunterData.score || 0,
            mxRecords: !!hunterData.mx_records,
            smtpCheck: !!hunterData.smtp_check,
            status: hunterData.status,
            source: "hunter",
            raw: hunterData,
          };
        } else {
          logger.warn(
            { status: response.status, email },
            "Hunter.io verification failed. Falling back to local DNS check."
          );
        }
      } catch (err) {
        logger.error({ err, email }, "Error calling Hunter.io verification API");
      }
    }

    // Local MX check fallback
    try {
      const mxRecords = await dns.resolveMx(domain);
      const hasMx = mxRecords && mxRecords.length > 0;
      return {
        isValid: hasMx,
        score: hasMx ? 50 : 0,
        mxRecords: hasMx,
        smtpCheck: false, // Cannot verify SMTP check locally without establishing connection
        status: hasMx ? "mx_valid" : "mx_invalid",
        source: "local",
      };
    } catch (err) {
      logger.warn({ err, domain }, "Local DNS MX lookup failed");
      return {
        isValid: false,
        score: 0,
        mxRecords: false,
        smtpCheck: false,
        status: "dns_error",
        source: "local",
      };
    }
  }

  /**
   * Discover recruiters via Hunter.io and Apollo.io
   */
  async discoverRecruiters(userId: string, domain: string, jobId?: string | null) {
    const recruitersFound: any[] = [];
    const domainClean = domain.toLowerCase().trim();

    // 1. Apollo.io Search
    if (env.APOLLO_API_KEY) {
      try {
        logger.info({ domain: domainClean }, "Running Apollo.io recruiter search");
        // 1a. Search people by domain and title keywords
        const searchUrl = "https://api.apollo.io/api/v1/mixed_people/api_search";
        const searchResponse = await fetch(searchUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env.APOLLO_API_KEY}`,
          },
          body: JSON.stringify({
            q_organization_domains: [domainClean],
            person_titles: [
              "recruiter",
              "talent acquisition",
              "hiring manager",
              "head of talent",
              "recruiting",
              "talent partner",
              "technical recruiter",
            ],
            per_page: 10,
          }),
        });

        if (searchResponse.ok) {
          const searchJson = (await searchResponse.json()) as any;
          const contacts = searchJson.contacts || [];
          const contactIds = contacts.map((c: any) => c.id);

          if (contactIds.length > 0) {
            // 1b. Bulk enrichment to get emails
            const matchUrl = "https://api.apollo.io/api/v1/people/bulk_match";
            const matchResponse = await fetch(matchUrl, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${env.APOLLO_API_KEY}`,
              },
              body: JSON.stringify({
                person_ids: contactIds,
              }),
            });

            if (matchResponse.ok) {
              const matchJson = (await matchResponse.json()) as any;
              const matchedPeople = matchJson.people || [];

              for (const person of matchedPeople) {
                if (person.email) {
                  const verifiedStatus = await this.validateEmail(person.email);
                  const stored = await this.repository.upsertRecruiter({
                    userId,
                    jobId,
                    email: person.email,
                    name: person.name || `${person.first_name || ""} ${person.last_name || ""}`.trim(),
                    firstName: person.first_name,
                    lastName: person.last_name,
                    company: person.organization?.name || domainClean,
                    domain: domainClean,
                    title: person.title || "Recruiter",
                    source: "APOLLO",
                    isValid: verifiedStatus.isValid,
                    validationLog: verifiedStatus,
                  });
                  recruitersFound.push(stored);
                }
              }
            } else {
              logger.warn({ status: matchResponse.status }, "Apollo bulk match call failed");
            }
          }
        } else {
          logger.warn({ status: searchResponse.status }, "Apollo mixed people search call failed");
        }
      } catch (err) {
        logger.error({ err, domain: domainClean }, "Apollo.io integration error");
      }
    }

    // 2. Hunter.io Domain Search
    if (env.HUNTER_API_KEY) {
      try {
        logger.info({ domain: domainClean }, "Running Hunter.io domain search");
        const url = `https://api.hunter.io/v2/domain-search?domain=${encodeURIComponent(
          domainClean
        )}&api_key=${env.HUNTER_API_KEY}`;
        const response = await fetch(url);

        if (response.ok) {
          const json = (await response.json()) as any;
          const emails = json.data?.emails || [];
          const companyName = json.data?.organization || domainClean;

          for (const emailObj of emails) {
            const position = emailObj.position || "";
            const isRecruitingRole = /recruiter|talent|hiring|recruit|acquisition|human resources|hr|people/i.test(
              position
            );

            // Save if position is recruitment-related, or if we need a fallback of personal emails
            if (isRecruitingRole || emailObj.type === "personal") {
              const emailVal = emailObj.value;
              const verifiedStatus = await this.validateEmail(emailVal);
              const stored = await this.repository.upsertRecruiter({
                userId,
                jobId,
                email: emailVal,
                name: `${emailObj.first_name || ""} ${emailObj.last_name || ""}`.trim() || undefined,
                firstName: emailObj.first_name,
                lastName: emailObj.last_name,
                company: companyName,
                domain: domainClean,
                title: position || (isRecruitingRole ? "Recruiter" : "Team Member"),
                source: "HUNTER",
                isValid: verifiedStatus.isValid,
                validationLog: verifiedStatus,
              });
              recruitersFound.push(stored);
            }
          }
        } else {
          logger.warn({ status: response.status }, "Hunter.io domain search call failed");
        }
      } catch (err) {
        logger.error({ err, domain: domainClean }, "Hunter.io integration error");
      }
    }

    return recruitersFound;
  }

  /**
   * Fallback pattern generation and verification
   */
  async generateFallbackRecruiter(params: {
    userId: string;
    jobId?: string | null;
    firstName: string;
    lastName: string;
    domain: string;
    company: string;
    title?: string | null;
  }) {
    const { userId, jobId, firstName, lastName, domain, company, title } = params;
    const cleanFirst = this.cleanNamePart(firstName);
    const cleanLast = this.cleanNamePart(lastName);
    const cleanDomain = domain.toLowerCase().trim();

    if (!cleanFirst || !cleanLast || !cleanDomain) {
      throw new AppError("First name, last name, and domain are required for fallback generation", 400);
    }

    // 1. Generate patterns
    const patterns = [
      `${cleanFirst}.${cleanLast}@${cleanDomain}`,       // john.doe@domain.com
      `${cleanFirst}@${cleanDomain}`,                    // john@domain.com
      `${cleanFirst.charAt(0)}${cleanLast}@${cleanDomain}`, // jdoe@domain.com
      `${cleanFirst}${cleanLast}@${cleanDomain}`,        // johndoe@domain.com
      `${cleanFirst}${cleanLast.charAt(0)}@${cleanDomain}`, // johnd@domain.com
      `${cleanLast}@${cleanDomain}`,                    // doe@domain.com
    ];

    // 2. Validate patterns sequentially, find first valid email
    let validEmail: string | null = null;
    let finalVerification: VerificationResult | null = null;

    logger.info({ firstName, lastName, domain: cleanDomain }, "Validating fallback email patterns");

    for (const emailCandidate of patterns) {
      const verification = await this.validateEmail(emailCandidate);
      if (verification.isValid) {
        validEmail = emailCandidate;
        finalVerification = verification;
        break; // Found a valid email!
      }
    }

    // If none are fully valid, we select the first one (most common pattern) and mark isValid = false
    const emailToStore = validEmail || patterns[0] || "";
    const validationStatus = finalVerification || {
      isValid: false,
      score: 0,
      mxRecords: false,
      smtpCheck: false,
      status: "fallback_invalid_all",
      source: "local",
    };

    const stored = await this.repository.upsertRecruiter({
      userId,
      jobId,
      email: emailToStore,
      name: `${firstName} ${lastName}`.trim(),
      firstName,
      lastName,
      company,
      domain: cleanDomain,
      title: title || "Recruiter (Fallback)",
      source: "FALLBACK",
      isValid: validationStatus.isValid,
      validationLog: validationStatus,
    });

    return {
      recruiter: stored,
      validatedEmail: validEmail,
      allPatternsTested: patterns,
    };
  }

  /**
   * List all stored recruiters with filters
   */
  async listRecruiters(userId: string, filters: { domain?: string; company?: string; jobId?: string }) {
    return this.repository.listRecruiters(userId, filters);
  }
}
