"use client";

import React, { useState } from "react";
import { User, Mail, ShieldAlert, ShieldCheck, Compass, Send, CheckCircle2, AlertCircle, X, Sparkles } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Card } from "../ui/card";

interface RecruitersListProps {
  recruiters: any[];
  jobs: any[];
  onValidateEmail: (email: string) => void;
  onGenerateFallback: (company: string, domain: string, firstName: string, lastName: string) => void;
  onCreateOutreach: (outreachData: {
    jobId: string;
    recipientEmail: string;
    recipientName: string;
    subject: string;
    content: string;
  }) => void;
  validatingEmails: Record<string, boolean>;
  generatingFallback: boolean;
}

export default function RecruitersList({
  recruiters,
  jobs,
  onValidateEmail,
  onGenerateFallback,
  onCreateOutreach,
  validatingEmails,
  generatingFallback,
}: RecruitersListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [selectedRecruiter, setSelectedRecruiter] = useState<any>(null);

  // Composer Form States
  const [composerJobId, setComposerJobId] = useState("");
  const [composerSubject, setComposerSubject] = useState("");
  const [composerContent, setComposerContent] = useState("");

  const filteredRecruiters = recruiters.filter((r) => {
    const matchName = r.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCompany = r.company?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchEmail = r.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchTitle = r.title?.toLowerCase().includes(searchTerm.toLowerCase());
    return searchTerm === "" || matchName || matchCompany || matchEmail || matchTitle;
  });

  const getValidationBadge = (isValid: boolean | null) => {
    if (isValid === true) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-950/40 border border-emerald-900/50 px-2 py-0.5 rounded-full">
          <ShieldCheck className="w-3 h-3" />
          Verified
        </span>
      );
    }
    if (isValid === false) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-400 bg-rose-950/40 border border-rose-900/50 px-2 py-0.5 rounded-full">
          <ShieldAlert className="w-3 h-3" />
          Invalid
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-950/40 border border-amber-900/50 px-2 py-0.5 rounded-full">
        <AlertCircle className="w-3 h-3" />
        Unverified
      </span>
    );
  };

  const handleOpenComposer = (recruiter: any) => {
    setSelectedRecruiter(recruiter);
    // Find a default matching job for the recruiter's company
    const matchingJob = jobs.find((j) => j.company.toLowerCase() === recruiter.company.toLowerCase());
    setComposerJobId(matchingJob ? matchingJob.id : jobs[0]?.id || "");
    
    // Auto-fill template subject & content
    setComposerSubject(`Interested in opportunities at ${recruiter.company} - Senior Software Engineer`);
    setComposerContent(
      `Hi ${recruiter.firstName || recruiter.name || "there"},\n\nI hope this email finds you well.\n\nI recently came across the Software Engineer opening at ${recruiter.company} and felt my background in building distributed web applications aligned perfectly with your team's needs. I have attached my resume and would love to connect for 10 minutes to discuss how my skill set fits the role.\n\nBest regards,\nLocal User`
    );
    setIsComposerOpen(true);
  };

  const handleSendOutreach = () => {
    if (!selectedRecruiter) return;
    onCreateOutreach({
      jobId: composerJobId,
      recipientEmail: selectedRecruiter.email,
      recipientName: selectedRecruiter.name || `${selectedRecruiter.firstName} ${selectedRecruiter.lastName}`,
      subject: composerSubject,
      content: composerContent,
    });
    setIsComposerOpen(false);
  };

  const handleGenerateCustomFallback = () => {
    // Simple template inputs
    const firstName = prompt("Enter First Name:") || "Recruiter";
    const lastName = prompt("Enter Last Name:") || "";
    const company = prompt("Enter Company Name:") || "Google";
    const domain = prompt("Enter Company Domain (e.g. google.com):") || "google.com";

    onGenerateFallback(company, domain, firstName, lastName);
  };

  return (
    <div className="space-y-4">
      {/* Search Header */}
      <Card className="p-4 border-slate-800/80 bg-slate-900/20 backdrop-blur-md flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
          <Input
            placeholder="Filter recruiters..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Button
            variant="outline"
            className="w-full md:w-auto border-indigo-900/40 text-indigo-400 hover:bg-indigo-950/20 text-xs flex gap-1.5 items-center"
            disabled={generatingFallback}
            onClick={handleGenerateCustomFallback}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Generate Fallback Pattern</span>
          </Button>
        </div>
      </Card>

      {/* Recruiter Contacts Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredRecruiters.length > 0 ? (
          filteredRecruiters.map((r) => {
            const isVal = validatingEmails[r.email] || false;
            return (
              <Card
                key={r.id || r.email}
                className="border-slate-800/85 bg-slate-900/40 hover:bg-slate-900/60 backdrop-blur-sm transition-all duration-200 flex flex-col justify-between"
              >
                <div className="p-5 space-y-3.5">
                  <div className="flex justify-between items-start">
                    <div className="flex gap-3">
                      <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-sm shrink-0">
                        {r.firstName ? r.firstName[0] : r.name ? r.name[0] : "R"}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-white truncate text-sm">
                          {r.name || `${r.firstName} ${r.lastName}`}
                        </h4>
                        <p className="text-slate-400 text-xs truncate mt-0.5">
                          {r.title || "Recruiter"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800/40 pb-1.5">
                      <span className="text-slate-500 font-medium">Company</span>
                      <span className="font-semibold text-white truncate">{r.company}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800/40 pb-1.5">
                      <span className="text-slate-500 font-medium">Email</span>
                      <span className="font-medium text-slate-200 truncate select-all">{r.email}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 font-medium">Source</span>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                        {r.source}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-800/50 bg-slate-950/20 px-5 py-3.5 flex justify-between items-center gap-2">
                  {getValidationBadge(r.isValid)}

                  <div className="flex gap-2">
                    {r.isValid !== true && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 border-slate-850 hover:bg-slate-800 text-[11px]"
                        disabled={isVal}
                        onClick={() => onValidateEmail(r.email)}
                      >
                        {isVal ? "Validating..." : "Verify"}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      className="h-7 px-2.5 text-[11px] flex gap-1 items-center"
                      onClick={() => handleOpenComposer(r)}
                    >
                      <Send className="w-3 h-3" />
                      <span>Outreach</span>
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })
        ) : (
          <div className="col-span-full py-16 text-center text-slate-500">
            <User className="w-10 h-10 mx-auto text-slate-700 stroke-[1.2] mb-2 animate-pulse" />
            <p className="font-semibold text-sm">No recruiters found</p>
            <p className="text-xs mt-1 text-slate-600">Discovered recruiters will show up here.</p>
          </div>
        )}
      </div>

      {/* FLOATING EMAIL COMPOSER MODAL */}
      {isComposerOpen && selectedRecruiter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in">
          <div className="relative bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl animate-fade-in-up">
            {/* Header */}
            <div className="p-4 border-b border-slate-850 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Compose Recruiter Outreach</h3>
                  <p className="text-[10px] text-slate-400">
                    To: {selectedRecruiter.name || `${selectedRecruiter.firstName} ${selectedRecruiter.lastName}`} ({selectedRecruiter.email})
                  </p>
                </div>
              </div>
              <button
                className="p-1 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-all"
                onClick={() => setIsComposerOpen(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Composer Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {/* Linked Job Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Associated Job Posting</label>
                <select
                  value={composerJobId}
                  onChange={(e) => setComposerJobId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/60"
                >
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.company} — {job.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Email Subject */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Subject Line</label>
                <Input
                  value={composerSubject}
                  onChange={(e) => setComposerSubject(e.target.value)}
                  placeholder="Enter email subject..."
                />
              </div>

              {/* Email Content Body */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Email Body</label>
                <textarea
                  value={composerContent}
                  onChange={(e) => setComposerContent(e.target.value)}
                  rows={8}
                  placeholder="Draft your outreach letter..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/60 font-sans leading-relaxed resize-y"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-850 flex justify-end gap-2 shrink-0">
              <Button variant="ghost" onClick={() => setIsComposerOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button onClick={handleSendOutreach} className="text-xs flex gap-1.5 items-center">
                <Send className="w-3.5 h-3.5" />
                <span>Enqueue Outreach</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
