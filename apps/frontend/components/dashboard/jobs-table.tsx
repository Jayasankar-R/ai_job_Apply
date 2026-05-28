"use client";

import React, { useState } from "react";
import { Search, ExternalLink, SlidersHorizontal, Compass, Sparkles } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select } from "../ui/select";
import { Card } from "../ui/card";

interface JobsTableProps {
  applications: any[];
  selectedAppId: string | null;
  onSelectApp: (app: any) => void;
  onUpdateStatus: (appId: string, status: string) => void;
  onDiscoverRecruiters: (jobId: string, company: string) => void;
  onAutoApply: (job: any) => void;
  onAutoApplyAllMatches: () => void;
  batchApplying: boolean;
  onComputeFitScores: () => void;
  batchScoring: boolean;
  applyingIds: Record<string, boolean>;
  applyHistoryByJobId?: Record<string, any>;
  discoveringIds: Record<string, boolean>;
}

export default function JobsTable({
  applications,
  selectedAppId,
  onSelectApp,
  onUpdateStatus,
  onDiscoverRecruiters,
  onAutoApply,
  onAutoApplyAllMatches,
  batchApplying,
  onComputeFitScores,
  batchScoring,
  applyingIds,
  applyHistoryByJobId,
  discoveringIds,
}: JobsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [minMatchScore, setMinMatchScore] = useState(0);
  const [sortBy, setSortBy] = useState("date-desc");

  // Filtering options
  const statusOptions = [
    { value: "ALL", label: "All Statuses" },
    { value: "SAVED", label: "Saved" },
    { value: "APPLIED", label: "Applied" },
    { value: "INTERVIEW", label: "Interviewing" },
    { value: "OFFER", label: "Offer Received" },
    { value: "REJECTED", label: "Rejected" },
    { value: "WITHDRAWN", label: "Withdrawn" },
  ];

  const sortOptions = [
    { value: "date-desc", label: "Newest First" },
    { value: "date-asc", label: "Oldest First" },
    { value: "score-desc", label: "Match Score (High-Low)" },
    { value: "score-asc", label: "Match Score (Low-High)" },
    { value: "company-asc", label: "Company (A-Z)" },
  ];

  const appStatuses = [
    { value: "SAVED", label: "Saved" },
    { value: "APPLIED", label: "Applied" },
    { value: "INTERVIEW", label: "Interviewing" },
    { value: "OFFER", label: "Offer Received" },
    { value: "REJECTED", label: "Rejected" },
    { value: "WITHDRAWN", label: "Withdrawn" },
  ];

  // Apply filters
  const filteredApps = applications
    .filter((app) => {
      const job = app.job || {};
      const matchCompany = job.company?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchTitle = job.title?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchSearch = searchTerm === "" || matchCompany || matchTitle;

      const matchStatus = statusFilter === "ALL" || app.status === statusFilter;

      const score = app.matchScore || 0;
      const matchScoreVal = score >= minMatchScore;

      return matchSearch && matchStatus && matchScoreVal;
    })
    .sort((a, b) => {
      if (sortBy === "date-desc") {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
      if (sortBy === "date-asc") {
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      }
      if (sortBy === "score-desc") {
        return (b.matchScore || 0) - (a.matchScore || 0);
      }
      if (sortBy === "score-asc") {
        return (a.matchScore || 0) - (b.matchScore || 0);
      }
      if (sortBy === "company-asc") {
        const cA = (a.job?.company || "").toLowerCase();
        const cB = (b.job?.company || "").toLowerCase();
        return cA.localeCompare(cB);
      }
      return 0;
    });

  const getSourceColor = (source: string) => {
    switch (source?.toUpperCase()) {
      case "GREENHOUSE":
        return "bg-emerald-950/50 text-emerald-400 border-emerald-900/50";
      case "LEVER":
        return "bg-teal-950/50 text-teal-400 border-teal-900/50";
      case "LINKEDIN":
        return "bg-blue-950/50 text-blue-400 border-blue-900/50";
      case "Y_COMBINATOR":
        return "bg-orange-950/50 text-orange-400 border-orange-900/50";
      default:
        return "bg-slate-900 text-slate-400 border-slate-800";
    }
  };

  const getMatchScoreColor = (score: number) => {
    if (!score) return "text-slate-500 bg-slate-950/40 border-slate-900";
    if (score >= 80) return "text-emerald-400 bg-emerald-950/30 border-emerald-900/30";
    if (score >= 60) return "text-amber-400 bg-amber-950/30 border-amber-900/30";
    return "text-rose-400 bg-rose-950/30 border-rose-900/30";
  };

  return (
    <div className="space-y-4">
      {/* Search and Filters panel */}
      <Card className="p-4 border-slate-800/80 bg-slate-900/20 backdrop-blur-md">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          {/* Search Input */}
          <div className="md:col-span-4 space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
              <Input
                placeholder="Company, title, keywords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {/* Status Dropdown */}
          <div className="md:col-span-3 space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Status</label>
            <Select
              options={statusOptions}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            />
          </div>

          {/* Sort Dropdown */}
          <div className="md:col-span-2 space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sort By</label>
            <Select
              options={sortOptions}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            />
          </div>

          {/* Match score slider */}
          <div className="md:col-span-3 space-y-1.5 px-1 pb-1">
            <div className="flex justify-between items-center text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <span>Min Match score</span>
              <span className="text-indigo-400 font-bold">{minMatchScore}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={minMatchScore}
              onChange={(e) => setMinMatchScore(Number(e.target.value))}
              className="w-full accent-indigo-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>

          <div className="md:col-span-12 flex justify-end">
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3 mr-2 border-indigo-900/40 text-indigo-400 hover:bg-indigo-950/20 text-xs flex gap-1 items-center"
              disabled={batchScoring}
              onClick={onComputeFitScores}
              title="Compute fit scores for all Naukri/LinkedIn jobs (no applying)."
            >
              <Sparkles className={`w-3.5 h-3.5 ${batchScoring ? "animate-spin" : ""}`} />
              <span>{batchScoring ? "Scoring..." : "Compute fit scores"}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3 border-emerald-900/40 text-emerald-400 hover:bg-emerald-950/20 text-xs flex gap-1 items-center"
              disabled={batchApplying}
              onClick={onAutoApplyAllMatches}
              title="Auto-apply to NAUKRI/LINKEDIN jobs that meet match criteria. Failed ones will show 'Manual apply'."
            >
              <Sparkles className={`w-3.5 h-3.5 ${batchApplying ? "animate-spin" : ""}`} />
              <span>{batchApplying ? "Auto applying..." : "Auto apply all matches"}</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Table view */}
      <Card className="overflow-hidden border-slate-800/80 bg-slate-900/40 backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/40 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Role & Company</th>
                <th className="py-3.5 px-4 hidden md:table-cell">Source</th>
                <th className="py-3.5 px-4 text-center">Fit</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {filteredApps.length > 0 ? (
                filteredApps.map((app) => {
                  const isSelected = selectedAppId === app.id;
                  const job = app.job || {};
                  const isDiscovering = discoveringIds[job.id] || false;
                  const isApplying = applyingIds[job.id] || false;
                  const canAutoApply = String(job.source || "").toUpperCase() === "NAUKRI" || String(job.source || "").toUpperCase() === "LINKEDIN";
                  const lastApply = applyHistoryByJobId?.[job.id];
                  const isApplied = String(app.status || "").toUpperCase() === "APPLIED";
                  const showManualRedirect = !isApplied && Boolean(lastApply && lastApply.status !== "submitted");

                  return (
                    <tr
                      key={app.id}
                      onClick={() => onSelectApp(app)}
                      className={`group hover:bg-slate-800/30 transition-all duration-150 cursor-pointer ${
                        isSelected ? "bg-indigo-500/5 hover:bg-indigo-500/10 border-l-2 border-l-indigo-500 pl-[14px]" : ""
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col min-w-0">
                          <span className="font-semibold text-white group-hover:text-indigo-300 transition-colors truncate">
                            {job.title}
                          </span>
                          <span className="text-slate-400 text-xs mt-0.5 truncate flex items-center gap-1.5">
                            {job.company}
                            {job.location && (
                              <>
                                <span className="text-slate-600">•</span>
                                <span className="text-slate-500 truncate">{job.location}</span>
                              </>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded border font-medium ${getSourceColor(
                            job.source
                          )}`}
                        >
                          {job.source}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`text-xs px-2 py-1 rounded-md border font-semibold inline-block ${getMatchScoreColor(
                            app.matchScore
                          )}`}
                        >
                          {app.matchScore ? `${Math.round(app.matchScore)}%` : "N/A"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={app.status}
                          onChange={(e) => onUpdateStatus(app.id, e.target.value)}
                          className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 transition-all"
                        >
                          {appStatuses.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-2">
                          {job.sourceUrl && (
                            <a
                              href={job.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-slate-800 rounded transition-all"
                              title="Open original job posting"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {showManualRedirect && job.sourceUrl && (
                            <a
                              href={job.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="h-7 inline-flex items-center px-2 rounded border border-rose-900/40 text-rose-400 hover:bg-rose-950/20 text-xs font-semibold"
                              title={lastApply?.error ? `Last auto-apply failed: ${lastApply.error}` : "Auto-apply did not submit. Open to apply manually."}
                            >
                              Manual apply
                            </a>
                          )}
                          {!isApplied && (
                            <Button
                              variant="outline"
                              size="sm"
                              className={`h-7 px-2 text-xs flex gap-1 items-center ${
                                canAutoApply
                                  ? "border-emerald-900/40 text-emerald-400 hover:bg-emerald-950/20"
                                  : "border-slate-800 text-slate-500 hover:bg-slate-900/40"
                              }`}
                              disabled={!canAutoApply || isApplying}
                              title={
                                canAutoApply
                                  ? "Auto apply using your uploaded resume"
                                  : "Manual only (auto apply supported only for Naukri/LinkedIn)"
                              }
                              onClick={() => {
                                if (!canAutoApply) return;
                                onAutoApply(job);
                              }}
                            >
                              <Sparkles className={`w-3 h-3 ${isApplying ? "animate-spin" : ""}`} />
                              <span>{canAutoApply ? (isApplying ? "Applying..." : "Apply") : "Manual only"}</span>
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 border-indigo-900/40 text-indigo-400 hover:bg-indigo-950/20 text-xs flex gap-1 items-center"
                            disabled={isDiscovering}
                            onClick={() => onDiscoverRecruiters(job.id, job.company)}
                          >
                            <Compass className={`w-3 h-3 ${isDiscovering ? "animate-spin" : ""}`} />
                            <span>{isDiscovering ? "Searching..." : "Find Recruiter"}</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    <SlidersHorizontal className="w-8 h-8 mx-auto text-slate-700 stroke-[1.2] mb-2 animate-bounce" />
                    <p className="font-semibold text-sm">No applications found</p>
                    <p className="text-xs mt-1 text-slate-600">Try adjusting your filters or search criteria.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
