"use client";

import React from "react";
import { ArrowLeft, ArrowRight, Briefcase, Calendar, Star, Sparkles } from "lucide-react";
import { Card } from "../ui/card";

interface InterviewStagesProps {
  applications: any[];
  onUpdateStatus: (appId: string, status: string) => void;
}

const LANES = [
  { id: "SAVED", label: "Saved Jobs", color: "border-t-indigo-500 bg-indigo-500/5", text: "text-indigo-400" },
  { id: "APPLIED", label: "Applied", color: "border-t-blue-500 bg-blue-500/5", text: "text-blue-400" },
  { id: "INTERVIEW", label: "Interviewing", color: "border-t-amber-500 bg-amber-500/5", text: "text-amber-400 font-bold" },
  { id: "OFFER", label: "Offers Received", color: "border-t-emerald-500 bg-emerald-500/5", text: "text-emerald-400 font-bold" },
  { id: "REJECTED", label: "Archived / Rejected", color: "border-t-red-500 bg-red-500/5", text: "text-red-400" },
];

export default function InterviewStages({ applications, onUpdateStatus }: InterviewStagesProps) {
  const getLanesData = (laneId: string) => {
    return applications.filter((app) => app.status === laneId);
  };

  const shiftLeft = (appId: string, currentStatus: string) => {
    const statusOrder = ["SAVED", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"];
    const idx = statusOrder.indexOf(currentStatus);
    if (idx > 0) {
      onUpdateStatus(appId, statusOrder[idx - 1]);
    }
  };

  const shiftRight = (appId: string, currentStatus: string) => {
    const statusOrder = ["SAVED", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"];
    const idx = statusOrder.indexOf(currentStatus);
    if (idx < statusOrder.length - 1) {
      onUpdateStatus(appId, statusOrder[idx + 1]);
    }
  };

  const getMatchColor = (score: number) => {
    if (!score) return "text-slate-500 border-slate-900";
    if (score >= 80) return "text-emerald-400 border-emerald-900/30 bg-emerald-950/20";
    if (score >= 60) return "text-amber-400 border-amber-900/30 bg-amber-950/20";
    return "text-rose-400 border-rose-900/30 bg-rose-950/20";
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h3 className="font-bold text-white text-md">Interview Pipeline Kanban</h3>
        <p className="text-xs text-slate-400">
          Track and advance your job applications. Click arrow controls to move cards between pipeline stages.
        </p>
      </div>

      {/* Grid of lanes */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 overflow-x-auto pb-4">
        {LANES.map((lane) => {
          const laneApps = getLanesData(lane.id);
          return (
            <div
              key={lane.id}
              className={`flex flex-col rounded-xl border border-slate-800/80 min-h-[500px] max-h-[650px] w-full border-t-2 ${lane.color} shrink-0`}
            >
              {/* Lane Title Header */}
              <div className="p-3 border-b border-slate-800/50 flex justify-between items-center bg-slate-950/30 rounded-t-xl shrink-0">
                <span className={`text-xs font-bold uppercase tracking-wider ${lane.text}`}>
                  {lane.label}
                </span>
                <span className="text-[10px] bg-slate-900 px-2 py-0.5 rounded border border-slate-800 font-bold text-slate-400">
                  {laneApps.length}
                </span>
              </div>

              {/* Lane Cards Scroll Body */}
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {laneApps.length > 0 ? (
                  laneApps.map((app) => {
                    const job = app.job || {};
                    const score = app.matchScore || 0;

                    return (
                      <Card
                        key={app.id}
                        className="p-4 border-slate-850 bg-slate-950/40 hover:bg-slate-900/30 transition-all hover:border-slate-800 flex flex-col gap-3 group relative animate-fade-in-up"
                      >
                        <div className="space-y-1">
                          <h4 className="font-bold text-white text-xs truncate leading-tight group-hover:text-indigo-300 transition-colors">
                            {job.title}
                          </h4>
                          <p className="text-[10px] text-slate-400 font-medium truncate">
                            {job.company}
                          </p>
                        </div>

                        <div className="flex justify-between items-center text-[10px]">
                          <span className={`px-2 py-0.5 rounded border font-semibold ${getMatchColor(score)}`}>
                            {score ? `${Math.round(score)}% Fit` : "N/A"}
                          </span>
                          
                          <span className="text-slate-500 font-medium">
                            {new Date(app.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                          </span>
                        </div>

                        {lane.id === "INTERVIEW" && (
                          <div className="text-[9px] text-amber-300 bg-amber-950/20 border border-amber-900/30 px-2 py-1 rounded">
                            Stage: Technical Interview
                          </div>
                        )}

                        {/* Navigation controls */}
                        <div className="flex justify-between items-center border-t border-slate-850 pt-2 mt-1 gap-2">
                          <button
                            disabled={lane.id === "SAVED"}
                            onClick={() => shiftLeft(app.id, lane.id)}
                            className="p-1 hover:bg-slate-800 rounded disabled:opacity-30 disabled:hover:bg-transparent text-slate-400 hover:text-slate-200 transition-all"
                            title="Move Back"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          
                          <span className="text-[9px] text-slate-600 font-mono">ID: {app.id.substring(0, 4)}</span>
                          
                          <button
                            disabled={lane.id === "REJECTED"}
                            onClick={() => shiftRight(app.id, lane.id)}
                            className="p-1 hover:bg-slate-800 rounded disabled:opacity-30 disabled:hover:bg-transparent text-slate-400 hover:text-slate-200 transition-all"
                            title="Move Forward"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </Card>
                    );
                  })
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-600 py-12 border border-dashed border-slate-850/60 rounded-lg">
                    <Briefcase className="w-6 h-6 stroke-[1.2] opacity-40 mb-1" />
                    <span className="text-[10px]">No Applications</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
