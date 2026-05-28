"use client";

import React from "react";
import { Check, Clock, Search, Mail, Calendar, Sparkles, Trophy, AlertTriangle } from "lucide-react";

interface ApplicationTimelineProps {
  application: any;
  messages: any[];
  recruiters: any[];
}

export default function ApplicationTimeline({ application, messages, recruiters }: ApplicationTimelineProps) {
  if (!application) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-500 p-6 text-center">
        <Clock className="w-12 h-12 stroke-[1.2] text-slate-700 mb-3 animate-pulse" />
        <p className="text-sm font-medium text-slate-400">No application selected</p>
        <p className="text-xs text-slate-600 mt-1 max-w-[200px]">
          Click on any job row in the Jobs Table to inspect its timeline.
        </p>
      </div>
    );
  }

  const { status, matchScore, createdAt, job } = application;
  const company = job?.company || "Company";
  const title = job?.title || "Role";

  // Check stats for timeline milestones
  const appRecruiters = recruiters.filter((r) => r.jobId === job.id || r.company.toLowerCase() === company.toLowerCase());
  const recruiterFound = appRecruiters.length > 0;

  const appMessages = messages.filter((m) => m.jobId === job.id || m.recipientEmail && appRecruiters.some(r => r.email === m.recipientEmail));
  const outreachDrafted = appMessages.length > 0;
  const outreachSent = appMessages.some((m) => m.status === "SENT");
  const outreachQueued = appMessages.some((m) => m.status === "QUEUED");
  const outreachFailed = appMessages.some((m) => m.status === "FAILED");

  // Determine stage active indexes
  // 1: Ingested & Saved (Always complete)
  // 2: Match analysis (Always complete)
  // 3: Recruiter Discovery
  // 4: Outreach generation
  // 5: Outreach delivery
  // 6: Interviewing
  // 7: Decision / Offer

  const milestones = [
    {
      title: "Job Ingested & Saved",
      description: `Job listed from source and added to pipeline.`,
      status: "completed",
      icon: Search,
      date: new Date(createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    },
    {
      title: "Match Score Analysis",
      description: matchScore 
        ? `Match score analyzed: ${matchScore}% fit calculated.`
        : "Match analysis computed successfully.",
      status: "completed",
      icon: Sparkles,
      badge: matchScore ? `${matchScore}% Match` : undefined,
      badgeColor: matchScore >= 80 ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                 matchScore >= 60 ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : 
                 "bg-red-500/10 text-red-400 border-red-500/20",
    },
    {
      title: "Recruiter Discovery",
      description: recruiterFound
        ? `Discovered ${appRecruiters.length} recruiter contact(s) for ${company}.`
        : `Searching Apollo & Hunter.io APIs for ${company} recruiters.`,
      status: recruiterFound ? "completed" : "pending",
      icon: Search,
    },
    {
      title: "Outreach Generation",
      description: outreachSent 
        ? "AI cover letter generated and customized." 
        : outreachDrafted
        ? "Outreach mail draft created in queue."
        : recruiterFound 
        ? "Ready to draft outreach message to recruiter."
        : "Waiting for recruiter contact information.",
      status: outreachDrafted || outreachSent ? "completed" : recruiterFound ? "active" : "pending",
      icon: Mail,
    },
    {
      title: "Email Outreach Delivery",
      description: outreachSent
        ? `Outreach sent to recruiter (${appMessages.find(m => m.status === "SENT")?.recipientEmail}).`
        : outreachFailed
        ? "Delivery failed. Review connection or email validation logs."
        : outreachQueued
        ? "Email is enqueued in the sending scheduler."
        : "Awaiting outreach dispatch action.",
      status: outreachSent ? "completed" : outreachFailed ? "failed" : (outreachQueued ? "active" : "pending"),
      icon: Mail,
    },
    {
      title: "Interview Rounds",
      description: status === "INTERVIEW"
        ? "Active interviewing stages initialized."
        : status === "OFFER" || status === "REJECTED" || status === "WITHDRAWN"
        ? "Interviewing stage complete."
        : "Awaiting recruiter response & scheduling request.",
      status: (status === "INTERVIEW" || status === "OFFER") ? "completed" : (outreachSent ? "active" : "pending"),
      icon: Calendar,
    },
    {
      title: "Process Outcome",
      description: status === "OFFER"
        ? "Congratulations! Offer received."
        : status === "REJECTED"
        ? "Application declined."
        : status === "WITHDRAWN"
        ? "Application withdrawn."
        : "Pipeline active. Decision pending.",
      status: (status === "OFFER" || status === "REJECTED" || status === "WITHDRAWN") ? "completed" : "pending",
      icon: Trophy,
    },
  ];

  return (
    <div className="h-full flex flex-col">
      <div className="border-b border-slate-800/80 pb-4 mb-4">
        <h4 className="font-bold text-white text-sm truncate">{title}</h4>
        <p className="text-xs text-indigo-400 font-medium truncate mt-0.5">{company}</p>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 space-y-5 relative pl-4 before:absolute before:left-[27px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-800">
        {milestones.map((m, idx) => {
          const Icon = m.icon;
          let dotColor = "border-slate-800 bg-slate-950 text-slate-500";
          let textColor = "text-slate-400";
          let descColor = "text-slate-500";
          let isPulse = false;

          if (m.status === "completed") {
            dotColor = "border-indigo-500 bg-indigo-950 text-indigo-400";
            textColor = "text-slate-200";
            descColor = "text-slate-400";
          } else if (m.status === "active") {
            dotColor = "border-amber-500 bg-amber-950/80 text-amber-400 shadow-md shadow-amber-500/10";
            textColor = "text-slate-200 font-medium";
            descColor = "text-slate-300";
            isPulse = true;
          } else if (m.status === "failed") {
            dotColor = "border-red-500 bg-red-950 text-red-400";
            textColor = "text-red-300 font-medium";
            descColor = "text-slate-400";
          }

          return (
            <div key={idx} className="flex gap-4 relative animate-fade-in-up" style={{ animationDelay: `${idx * 50}ms` }}>
              <div className="relative z-10">
                <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${dotColor} ${isPulse ? "animate-pulse" : ""}`}>
                  {m.status === "completed" ? (
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  ) : m.status === "failed" ? (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                </div>
              </div>
              <div className="flex-1 min-w-0 pt-0.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <h5 className={`text-xs font-semibold ${textColor}`}>{m.title}</h5>
                  {m.date && <span className="text-[10px] text-slate-500 font-medium">{m.date}</span>}
                  {m.badge && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${m.badgeColor}`}>
                      {m.badge}
                    </span>
                  )}
                </div>
                <p className={`text-[11px] mt-1 leading-relaxed ${descColor}`}>{m.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
