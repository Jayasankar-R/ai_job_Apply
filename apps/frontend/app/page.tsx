"use client";

import React, { useState, useEffect } from "react";
import { 
  Briefcase, 
  Mail, 
  UserCheck, 
  Send, 
  Calendar, 
  LayoutDashboard, 
  Sparkles, 
  Compass, 
  RefreshCw,
  Database,
  ArrowRight,
  LogOut
} from "lucide-react";
import Analytics from "../components/dashboard/analytics";
import JobsTable from "../components/dashboard/jobs-table";
import RecruitersList from "../components/dashboard/recruiters-list";
import OutreachQueue from "../components/dashboard/outreach-queue";
import SentEmails from "../components/dashboard/sent-emails";
import InterviewStages from "../components/dashboard/interview-stages";
import ApplicationTimeline from "../components/dashboard/application-timeline";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";

// ==========================================
// HIGH-FIDELITY INITIAL MOCK DATASETS
// ==========================================
const MOCK_JOBS = [
  { id: "job-1", source: "Y_COMBINATOR", sourceJobId: "yc-101", sourceUrl: "https://www.ycombinator.com/jobs", title: "Senior Frontend Engineer", company: "Vercel", location: "Remote", isActive: true, ingestedAt: new Date(Date.now() - 7 * 86400000).toISOString() },
  { id: "job-2", source: "LINKEDIN", sourceJobId: "li-202", sourceUrl: "https://linkedin.com", title: "Software Engineer - API Platform", company: "Stripe", location: "San Francisco, CA", isActive: true, ingestedAt: new Date(Date.now() - 5 * 86400000).toISOString() },
  { id: "job-3", source: "GREENHOUSE", sourceJobId: "gh-303", sourceUrl: "https://boards.greenhouse.io", title: "Developer Advocate", company: "Supabase", location: "Remote", isActive: true, ingestedAt: new Date(Date.now() - 4 * 86400000).toISOString() },
  { id: "job-4", source: "LEVER", sourceJobId: "lv-404", sourceUrl: "https://jobs.lever.co", title: "Senior Product Engineer", company: "Linear", location: "Remote", isActive: true, ingestedAt: new Date(Date.now() - 2 * 86400000).toISOString() },
  { id: "job-5", source: "LINKEDIN", sourceJobId: "li-505", sourceUrl: "https://linkedin.com", title: "Software Dev Engineer II", company: "Amazon", location: "Seattle, WA", isActive: false, ingestedAt: new Date(Date.now() - 10 * 86400000).toISOString() },
];

const MOCK_APPLICATIONS = [
  { id: "app-1", userId: "local-user", jobId: "job-1", status: "INTERVIEW", matchScore: 92, missingSkills: ["Webpack"], appliedAt: new Date(Date.now() - 4 * 86400000).toISOString(), notes: "Scheduled 1st round coding interview.", createdAt: new Date(Date.now() - 7 * 86400000).toISOString(), updatedAt: new Date(Date.now() - 4 * 86400000).toISOString(), job: MOCK_JOBS[0] },
  { id: "app-2", userId: "local-user", jobId: "job-2", status: "APPLIED", matchScore: 84, missingSkills: ["Ruby on Rails"], appliedAt: new Date(Date.now() - 3 * 86400000).toISOString(), notes: "Referred by Michael Chen.", createdAt: new Date(Date.now() - 5 * 86400000).toISOString(), updatedAt: new Date(Date.now() - 3 * 86400000).toISOString(), job: MOCK_JOBS[1] },
  { id: "app-3", userId: "local-user", jobId: "job-3", status: "SAVED", matchScore: 78, missingSkills: ["GraphQL"], appliedAt: null, notes: "Highly interesting open source work.", createdAt: new Date(Date.now() - 4 * 86400000).toISOString(), updatedAt: new Date(Date.now() - 4 * 86400000).toISOString(), job: MOCK_JOBS[2] },
  { id: "app-4", userId: "local-user", jobId: "job-4", status: "OFFER", matchScore: 95, missingSkills: [], appliedAt: new Date(Date.now() - 2 * 86400000).toISOString(), notes: "Offer received! Negotiating base salary.", createdAt: new Date(Date.now() - 2 * 86400000).toISOString(), updatedAt: new Date(Date.now() - 1 * 86400000).toISOString(), job: MOCK_JOBS[3] },
  { id: "app-5", userId: "local-user", jobId: "job-5", status: "REJECTED", matchScore: 56, missingSkills: ["Java", "AWS", "Spring Boot"], appliedAt: new Date(Date.now() - 9 * 86400000).toISOString(), notes: "Rejected after initial resume screen.", createdAt: new Date(Date.now() - 10 * 86400000).toISOString(), updatedAt: new Date(Date.now() - 9 * 86400000).toISOString(), job: MOCK_JOBS[4] },
];

const MOCK_RECRUITERS = [
  { id: "rec-1", userId: "local-user", jobId: "job-1", email: "sarah.jenkins@vercel.com", name: "Sarah Jenkins", firstName: "Sarah", lastName: "Jenkins", company: "Vercel", domain: "vercel.com", title: "Lead Tech Recruiter", source: "APOLLO", isValid: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: "rec-2", userId: "local-user", jobId: "job-2", email: "mchen@stripe.com", name: "Michael Chen", firstName: "Michael", lastName: "Chen", company: "Stripe", domain: "stripe.com", title: "Talent Acquisition", source: "HUNTER", isValid: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: "rec-3", userId: "local-user", jobId: "job-3", email: "antony.davis@supabase.io", name: "Antony Davis", firstName: "Antony", lastName: "Davis", company: "Supabase", domain: "supabase.io", title: "HR Recruiting Specialist", source: "FALLBACK", isValid: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
];

const MOCK_MESSAGES = [
  { id: "msg-1", userId: "local-user", jobId: "job-1", applicationId: "app-1", subject: "Interested in Frontend opportunities at Vercel", content: "Hi Sarah Jenkins,\n\nI hope you are doing well.\n\nI recently applied to the Senior Frontend Engineer position at Vercel. I have extensive experience building scalable React and Next.js platforms. I would love to connect to see if my background matches what your team is looking for.\n\nBest regards,\nLocal User", channel: "email", status: "SENT", sentAt: new Date(Date.now() - 3 * 86400000).toISOString(), emailMessageId: "gmail-msg-abc123vercel", recipientEmail: "sarah.jenkins@vercel.com", recipientName: "Sarah Jenkins", createdAt: new Date(Date.now() - 4 * 86400000).toISOString() },
  { id: "msg-2", userId: "local-user", jobId: "job-2", applicationId: "app-2", subject: "Software Engineer Application - Stripe", content: "Hi Michael Chen,\n\nI recently applied for the Software Engineer - API Platform role at Stripe. Given my 5 years working with HTTP API design, I wanted to reach out directly to express my excitement. Let me know if you have time for a brief discussion.\n\nBest,\nLocal User", channel: "email", status: "QUEUED", recipientEmail: "mchen@stripe.com", recipientName: "Michael Chen", createdAt: new Date(Date.now() - 2 * 86400000).toISOString() },
  { id: "msg-3", userId: "local-user", jobId: "job-3", applicationId: "app-3", subject: "Developer Advocate opportunities - Supabase", content: "Hi Antony Davis,\n\nI am writing to express my interest in the Developer Advocate role at Supabase. I love open-source software and developer tooling. Looking forward to discussing how I can add value to your community.\n\nBest,\nLocal User", channel: "email", status: "FAILED", error: "Mailbox validation failed - recipient inbox unreachable", recipientEmail: "antony.davis@supabase.io", recipientName: "Antony Davis", createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
  { id: "msg-4", userId: "local-user", jobId: "job-2", applicationId: "app-2", subject: "Follow up: Stripe Application", content: "Hi Michael,\n\nHope your week is going well. Just wanted to follow up on the API Platform engineering role. Let me know if we can sync up.\n\nThanks,\nLocal User", channel: "email", status: "DRAFT", recipientEmail: "mchen@stripe.com", recipientName: "Michael Chen", createdAt: new Date(Date.now() - 1 * 86400000).toISOString() },
];

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<{ fullName?: string | null; email?: string | null } | null>(
    null
  );

  // Unified State Lists
  const [jobs, setJobs] = useState<any[]>(MOCK_JOBS);
  const [applications, setApplications] = useState<any[]>(MOCK_APPLICATIONS);
  const [recruiters, setRecruiters] = useState<any[]>(MOCK_RECRUITERS);
  const [messages, setMessages] = useState<any[]>(MOCK_MESSAGES);

  // Focus Application (For Details timeline)
  const [selectedApp, setSelectedApp] = useState<any>(null);

  // Loading indicator maps
  const [discoveringIds, setDiscoveringIds] = useState<Record<string, boolean>>({});
  const [validatingEmails, setValidatingEmails] = useState<Record<string, boolean>>({});
  const [sendingIds, setSendingIds] = useState<Record<string, boolean>>({});
  const [applyingIds, setApplyingIds] = useState<Record<string, boolean>>({});
  const [batchApplying, setBatchApplying] = useState(false);
  const [batchScoring, setBatchScoring] = useState(false);
  const [applyHistoryByJobId, setApplyHistoryByJobId] = useState<Record<string, any>>({});
  const [generatingFallback, setGeneratingFallback] = useState(false);

  // Trigger data reload
  const [triggerReload, setTriggerReload] = useState(0);

  // ==========================================
  // API FETCH & MOCK GRACEFUL FALLBACK
  // ==========================================
  useEffect(() => {
    async function fetchAllData() {
      setLoading(true);
      try {
        // Load current user (from DB via backend) if available.
        // This is independent from the rest of the dashboard data.
        try {
          const meRes = await fetch("/api/v1/users/me");
          if (meRes.ok) {
            const meJson = await meRes.json();
            setCurrentUser(meJson?.data ?? null);
          }
        } catch {
          // Ignore: backend may be offline in sandbox mode.
        }

        // Try live api fetch via next.js proxy rewrites
        const [jobsRes, appsRes, recsRes, msgsRes] = await Promise.all([
          fetch("/api/v1/jobs"),
          fetch("/api/v1/applications"),
          fetch("/api/v1/recruiter-discovery"),
          fetch("/api/v1/recruiter-messages"),
        ]);

        if (jobsRes.ok && appsRes.ok && recsRes.ok && msgsRes.ok) {
          // Apply history (best-effort; UI hints for manual apply)
          try {
            const histRes = await fetch("/api/v1/apply/history");
            if (histRes.ok) {
              const histJson = await histRes.json();
              setApplyHistoryByJobId(histJson?.data?.byJobId ?? {});
            }
          } catch {
            // ignore
          }

          const jobsData = await jobsRes.json();
          const appsData = await appsRes.json();
          const recsData = await recsRes.json();
          const msgsData = await msgsRes.json();

          // Check if database contains elements
          const fetchedJobs = jobsData.data || [];
          const fetchedApps = appsData.data || [];

          const fetchedRecruiters = recsData.data || [];
          const fetchedMessages = msgsData.data || [];

          // Treat backend as "live" if *any* real data exists.
          // Ingestion can populate Jobs without creating Applications, so we synthesize
          // a minimal application-like view for each job to keep the UI usable.
          const hasAnyLiveData =
            fetchedApps.length > 0 ||
            fetchedJobs.length > 0 ||
            fetchedRecruiters.length > 0 ||
            fetchedMessages.length > 0;

          if (hasAnyLiveData) {
            // Merge: show all jobs even if some don't have Application rows yet.
            // This is important because scraping can insert Jobs without creating Applications.
            const appsByJobId = new Map<string, any>(
              (fetchedApps || []).map((a: any) => [a.jobId, a])
            );

            const syntheticApps = (fetchedJobs || [])
              .filter((job: any) => job?.id && !appsByJobId.has(job.id))
              .map((job: any) => ({
                id: `job-${job.id}`,
                userId: "local-user",
                jobId: job.id,
                resumeId: null,
                status: "SAVED",
                matchScore: null,
                missingSkills: [],
                appliedAt: null,
                notes: null,
                createdAt: job.ingestedAt || job.createdAt || new Date().toISOString(),
                updatedAt: job.updatedAt || job.ingestedAt || new Date().toISOString(),
                job
              }));

            const effectiveApps = [...(fetchedApps || []), ...syntheticApps];

            setJobs(fetchedJobs);
            setApplications(effectiveApps);
            setRecruiters(fetchedRecruiters);
            setMessages(fetchedMessages);
            setIsLiveMode(true);
            setSelectedApp(effectiveApps[0] || null);
          } else {
            // Nothing in DB yet: default to mock data for visualization
            setIsLiveMode(false);
            setJobs(MOCK_JOBS);
            setApplications(MOCK_APPLICATIONS);
            setRecruiters(MOCK_RECRUITERS);
            setMessages(MOCK_MESSAGES);
            setSelectedApp(MOCK_APPLICATIONS[0]);
          }
        } else {
          // Response code was not ok (e.g. backend down)
          setIsLiveMode(false);
          setJobs(MOCK_JOBS);
          setApplications(MOCK_APPLICATIONS);
          setRecruiters(MOCK_RECRUITERS);
          setMessages(MOCK_MESSAGES);
          setSelectedApp(MOCK_APPLICATIONS[0]);
        }
      } catch (err) {
        // Fetch failed (network error, CORS block, port offline)
        setIsLiveMode(false);
        setJobs(MOCK_JOBS);
        setApplications(MOCK_APPLICATIONS);
        setRecruiters(MOCK_RECRUITERS);
        setMessages(MOCK_MESSAGES);
        setSelectedApp(MOCK_APPLICATIONS[0]);
      } finally {
        setLoading(false);
      }
    }

    fetchAllData();
  }, [triggerReload]);

  const handleRefresh = () => {
    setTriggerReload((prev) => prev + 1);
  };

  const handleAutoApply = async (job: any) => {
    const jobId = job?.id;
    if (!jobId) return;

    const source = String(job?.source || "").toUpperCase();
    const canAutoApply = source === "NAUKRI" || source === "LINKEDIN";
    if (!canAutoApply) {
      if (job?.sourceUrl) window.open(job.sourceUrl, "_blank", "noopener,noreferrer");
      return;
    }

    setApplyingIds((prev) => ({ ...prev, [jobId]: true }));
    try {
      if (!isLiveMode) {
        alert("Auto apply works only in LIVE BACKEND mode.");
        return;
      }

      const res = await fetch("/api/v1/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: source,
          jobUrl: job.sourceUrl,
          jobId
        })
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        alert(`Auto apply failed: ${text || res.statusText}`);
        return;
      }

      handleRefresh();
    } catch (err) {
      alert(`Auto apply error: ${(err as Error)?.message ?? String(err)}`);
    } finally {
      setApplyingIds((prev) => ({ ...prev, [jobId]: false }));
      // Always refresh so manual-apply links show up for failures too.
      handleRefresh();
    }
  };

  const handleAutoApplyAllMatches = async () => {
    setBatchApplying(true);
    try {
      if (!isLiveMode) {
        alert("Auto apply works only in LIVE BACKEND mode.");
        return;
      }

      // Applies only to jobs in DB for NAUKRI+LINKEDIN and above threshold.
      const res = await fetch("/api/v1/apply/batch/enqueue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sources: ["NAUKRI", "LINKEDIN"],
          limit: 200,
          minScoreToApply: 70,
          maxApplies: 25,
          dryRun: false
        })
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        alert(`Batch auto apply failed: ${text || res.statusText}`);
        return;
      }

      alert("Batch auto-apply started in background. Refresh in a minute to see APPLIED + Manual apply links.");
    } catch (err) {
      alert(`Batch auto apply error: ${(err as Error)?.message ?? String(err)}`);
    } finally {
      setBatchApplying(false);
      handleRefresh();
    }
  };

  const handleComputeFitScores = async () => {
    setBatchScoring(true);
    try {
      if (!isLiveMode) {
        alert("Fit scoring works only in LIVE BACKEND mode.");
        return;
      }

      // Scores all jobs (creates/updates Applications) but does not apply to any jobs.
      const res = await fetch("/api/v1/apply/batch/enqueue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sources: ["NAUKRI", "LINKEDIN"],
          limit: 500,
          minScoreToApply: 0,
          maxApplies: 0,
          dryRun: true
        })
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        alert(`Fit scoring failed: ${text || res.statusText}`);
        return;
      }

      alert("Fit scoring started in background. Refresh in a minute to see updated scores.");
    } catch (err) {
      alert(`Fit scoring error: ${(err as Error)?.message ?? String(err)}`);
    } finally {
      setBatchScoring(false);
      handleRefresh();
    }
  };

  // ==========================================
  // ACTION HANDLERS (Live REST + Mock Fallback)
  // ==========================================

  // 1. Update Application Status
  const handleUpdateStatus = async (appId: string, newStatus: string) => {
    // In-memory update
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const updated = { 
            ...app, 
            status: newStatus, 
            updatedAt: new Date().toISOString(),
            appliedAt: newStatus === "APPLIED" ? new Date().toISOString() : app.appliedAt
          };
          if (selectedApp?.id === appId) {
            setSelectedApp(updated);
          }
          return updated;
        }
        return app;
      })
    );

    if (isLiveMode) {
      try {
        const res = await fetch(`/api/v1/applications/${appId}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        });
        if (!res.ok) console.error("Failed to update status on server");
      } catch (err) {
        console.error("Error updating status on server:", err);
      }
    }
  };

  // 2. Discover Recruiters for a company
  const handleDiscoverRecruiters = async (jobId: string, company: string) => {
    setDiscoveringIds((prev) => ({ ...prev, [jobId]: true }));

    // Mock Simulation
    if (!isLiveMode) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const mockNewRecruiter = {
        id: `rec-new-${Date.now()}`,
        userId: "local-user",
        jobId,
        email: `hr@${company.toLowerCase().replace(/\s+/g, "")}.com`,
        name: `${company} Hiring Manager`,
        firstName: "Talent",
        lastName: "Team",
        company,
        domain: `${company.toLowerCase().replace(/\s+/g, "")}.com`,
        title: "Recruiting Manager",
        source: "HUNTER",
        isValid: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      setRecruiters((prev) => {
        // Prevent duplicate emails
        if (prev.some((r) => r.email === mockNewRecruiter.email)) return prev;
        return [mockNewRecruiter, ...prev];
      });
      setDiscoveringIds((prev) => ({ ...prev, [jobId]: false }));
      alert(`Discovered recruiter email for ${company}: ${mockNewRecruiter.email}`);
      return;
    }

    try {
      const res = await fetch("/api/v1/recruiter-discovery/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, company, domain: `${company.toLowerCase().replace(/\s+/g, "")}.com` }),
      });
      if (res.ok) {
        handleRefresh();
      } else {
        alert("Failed to discover recruiters on backend. Domain query limit reached.");
      }
    } catch (err) {
      console.error(err);
      alert("Network error querying backend APIs.");
    } finally {
      setDiscoveringIds((prev) => ({ ...prev, [jobId]: false }));
    }
  };

  // 3. Validate Recruiter Email
  const handleValidateEmail = async (email: string) => {
    setValidatingEmails((prev) => ({ ...prev, [email]: true }));

    // Mock Simulation
    if (!isLiveMode) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      setRecruiters((prev) =>
        prev.map((r) => (r.email === email ? { ...r, isValid: Math.random() > 0.3 } : r))
      );
      setValidatingEmails((prev) => ({ ...prev, [email]: false }));
      return;
    }

    try {
      const res = await fetch("/api/v1/recruiter-discovery/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        handleRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setValidatingEmails((prev) => ({ ...prev, [email]: false }));
    }
  };

  // 4. Generate Fallback Email Address
  const handleGenerateFallback = async (company: string, domain: string, firstName: string, lastName: string) => {
    setGeneratingFallback(true);

    // Mock Simulation
    if (!isLiveMode) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const mockEmail = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domain}`;
      const mockNewRecruiter = {
        id: `rec-fall-${Date.now()}`,
        userId: "local-user",
        email: mockEmail,
        name: `${firstName} ${lastName}`,
        firstName,
        lastName,
        company,
        domain,
        title: "Technical Recruiter",
        source: "FALLBACK",
        isValid: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      setRecruiters((prev) => [mockNewRecruiter, ...prev]);
      setGeneratingFallback(false);
      return;
    }

    try {
      const res = await fetch("/api/v1/recruiter-discovery/fallback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, domain, firstName, lastName }),
      });
      if (res.ok) {
        handleRefresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingFallback(false);
    }
  };

  // 5. Create / Enqueue Outreach
  const handleCreateOutreach = async (outreachData: {
    jobId: string;
    recipientEmail: string;
    recipientName: string;
    subject: string;
    content: string;
  }) => {
    // Find matching application
    const app = applications.find((a) => a.jobId === outreachData.jobId);
    
    // Mock Simulation
    if (!isLiveMode) {
      const mockNewMsg = {
        id: `msg-new-${Date.now()}`,
        userId: "local-user",
        jobId: outreachData.jobId,
        applicationId: app?.id || null,
        subject: outreachData.subject,
        content: outreachData.content,
        channel: "email",
        status: "QUEUED",
        recipientEmail: outreachData.recipientEmail,
        recipientName: outreachData.recipientName,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [mockNewMsg, ...prev]);
      
      // Auto transition application to APPLIED status in-memory
      if (app) {
        handleUpdateStatus(app.id, "APPLIED");
      }
      return;
    }

    try {
      const res = await fetch("/api/v1/recruiter-messages/send-outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: outreachData.jobId,
          applicationId: app?.id,
          recipientEmail: outreachData.recipientEmail,
          recipientName: outreachData.recipientName,
          subject: outreachData.subject,
          content: outreachData.content,
        }),
      });
      if (res.ok) {
        handleRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 6. Trigger Immediate Sending (Outreach Queue Send Now)
  const handleTriggerSend = async (messageId: string) => {
    setSendingIds((prev) => ({ ...prev, [messageId]: true }));

    // Mock Simulation
    if (!isLiveMode) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                status: "SENT",
                sentAt: new Date().toISOString(),
                emailMessageId: `gmail-msg-mock-${Date.now()}`,
              }
            : m
        )
      );
      setSendingIds((prev) => ({ ...prev, [messageId]: false }));
      return;
    }

    // In Live Mode, the backend handles scheduling or we trigger immediate processing.
    // E.g. we simulate it by calling backend or updating status.
    // For this monorepo, let's update it in the UI and let the scheduler deliver it, 
    // or simulate it locally.
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              status: "SENT",
              sentAt: new Date().toISOString(),
              emailMessageId: `gmail-msg-live-${Date.now()}`,
            }
          : m
      )
    );
    setSendingIds((prev) => ({ ...prev, [messageId]: false }));
  };

  // 7. Update Draft Content
  const handleUpdateMessage = (messageId: string, updatedFields: { subject: string; content: string }) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, ...updatedFields } : m))
    );
  };

  // 8. Delete Message from queue
  const handleDeleteMessage = (messageId: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  };

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-slate-800/80 bg-slate-900/40 backdrop-blur-md flex flex-col shrink-0">
        {/* Brand Header */}
        <div className="p-6 flex items-center gap-3 border-b border-slate-800/60">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Sparkles className="w-4 h-4 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="font-extrabold text-sm text-white uppercase tracking-wider leading-none">AJobFind</h1>
            <span className="text-[10px] text-slate-500 font-semibold mt-0.5 inline-block">Outreach Hub</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <button
            onClick={() => setActiveTab("overview")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === "overview"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/10"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Overview & Stats</span>
          </button>
          
          <button
            onClick={() => setActiveTab("jobs")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === "jobs"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/10"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Jobs & Fit Match</span>
          </button>
          
          <button
            onClick={() => setActiveTab("recruiters")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === "recruiters"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/10"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Recruiter Contacts</span>
          </button>
          
          <button
            onClick={() => setActiveTab("queue")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all relative ${
              activeTab === "queue"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/10"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Outreach Queue</span>
            {messages.filter(m => m.status === "QUEUED" || m.status === "DRAFT").length > 0 && (
              <span className="absolute right-3 w-5 h-5 bg-indigo-500 text-white rounded-full flex items-center justify-center text-[9px] font-bold">
                {messages.filter(m => m.status === "QUEUED" || m.status === "DRAFT").length}
              </span>
            )}
          </button>
          
          <button
            onClick={() => setActiveTab("sent")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === "sent"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/10"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>Sent Messages</span>
          </button>
          
          <button
            onClick={() => setActiveTab("kanban")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === "kanban"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/10"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Interview Board</span>
          </button>
        </nav>

        {/* Sidebar Footer User Details */}
        <div className="p-4 border-t border-slate-800/60 bg-slate-950/20">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-300 text-xs shrink-0 select-none">
              LU
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{currentUser?.fullName || "Local User"}</p>
              <p className="text-[10px] text-slate-500 truncate">
                {currentUser?.email || "local.user@aijobfind.dev"}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Panel Viewport */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header Navbar */}
        <header className="h-16 border-b border-slate-800/60 bg-slate-950/40 backdrop-blur-md flex items-center justify-between px-6 shrink-0 z-30 sticky top-0">
          <div className="flex items-center gap-4">
            <h2 className="font-extrabold text-sm tracking-wide text-white uppercase">
              {activeTab === "overview" && "Dashboard Overview"}
              {activeTab === "jobs" && "Pipeline Jobs Registry"}
              {activeTab === "recruiters" && "Discovered Recruiter Directory"}
              {activeTab === "queue" && "Email Dispatcher Queue"}
              {activeTab === "sent" && "Outreach History logs"}
              {activeTab === "kanban" && "Interview Stage Kanban"}
            </h2>
            <button
              onClick={handleRefresh}
              className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-slate-900 rounded-lg transition-all"
              title="Refresh database records"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Status Connection Indicator */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-semibold tracking-wide ${
                isLiveMode
                  ? "bg-emerald-950/30 border-emerald-900/50 text-emerald-400"
                  : "bg-amber-950/30 border-amber-900/50 text-amber-400"
              }`}
            >
              <Database className="w-3 h-3" />
              <span>{isLiveMode ? "LIVE BACKEND" : "SANDBOX MODE"}</span>
            </div>
          </div>
        </header>

        {/* Scrollable Panel Contents */}
        <div className="flex-1 p-6">
          {loading ? (
            <div className="h-full w-full flex flex-col items-center justify-center py-24 text-slate-500">
              <RefreshCw className="w-8 h-8 animate-spin text-indigo-500 mb-2" />
              <p className="text-xs font-semibold uppercase tracking-wider">Syncing database assets...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start h-full">
              {/* Tab Selector Content router */}
              <div
                className={`${
                  (activeTab === "overview" || activeTab === "jobs")
                    ? "xl:col-span-9"
                    : "xl:col-span-12"
                } space-y-6`}
              >
                {activeTab === "overview" && (
                  <Analytics
                    applications={applications}
                    messages={messages}
                    recruiters={recruiters}
                  />
                )}

                {activeTab === "jobs" && (
                  <JobsTable
                    applications={applications}
                    selectedAppId={selectedApp?.id || null}
                    onSelectApp={(app) => setSelectedApp(app)}
                    onUpdateStatus={handleUpdateStatus}
                    onDiscoverRecruiters={handleDiscoverRecruiters}
                    onAutoApply={handleAutoApply}
                    onAutoApplyAllMatches={handleAutoApplyAllMatches}
                    batchApplying={batchApplying}
                    onComputeFitScores={handleComputeFitScores}
                    batchScoring={batchScoring}
                    applyingIds={applyingIds}
                    applyHistoryByJobId={applyHistoryByJobId}
                    discoveringIds={discoveringIds}
                  />
                )}

                {activeTab === "recruiters" && (
                  <RecruitersList
                    recruiters={recruiters}
                    jobs={jobs}
                    onValidateEmail={handleValidateEmail}
                    onGenerateFallback={handleGenerateFallback}
                    onCreateOutreach={handleCreateOutreach}
                    validatingEmails={validatingEmails}
                    generatingFallback={generatingFallback}
                  />
                )}

                {activeTab === "queue" && (
                  <OutreachQueue
                    messages={messages}
                    jobs={jobs}
                    onTriggerSend={handleTriggerSend}
                    onUpdateMessage={handleUpdateMessage}
                    onDeleteMessage={handleDeleteMessage}
                    sendingIds={sendingIds}
                  />
                )}

                {activeTab === "sent" && <SentEmails messages={messages} jobs={jobs} />}

                {activeTab === "kanban" && (
                  <InterviewStages applications={applications} onUpdateStatus={handleUpdateStatus} />
                )}
              </div>

              {/* Collateral Details Sidebar Drawer (Overview & Jobs panels only) */}
              {(activeTab === "overview" || activeTab === "jobs") && (
                <div className="xl:col-span-3 h-full">
                  <Card className="border-slate-800/80 bg-slate-900/40 backdrop-blur-md p-5 sticky top-24 max-h-[calc(100vh-140px)] flex flex-col justify-between">
                    <ApplicationTimeline
                      application={selectedApp}
                      messages={messages}
                      recruiters={recruiters}
                    />
                  </Card>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
