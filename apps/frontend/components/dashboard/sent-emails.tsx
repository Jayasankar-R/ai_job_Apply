"use client";

import React, { useState } from "react";
import { Mail, CheckCircle2, Calendar, Eye, X, FileText, ExternalLink } from "lucide-react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

interface SentEmailsProps {
  messages: any[];
  jobs: any[];
}

export default function SentEmails({ messages, jobs }: SentEmailsProps) {
  const [selectedMsg, setSelectedMsg] = useState<any>(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);

  // Filter for SENT messages only
  const sentMessages = messages.filter((m) => m.status === "SENT");

  const getJobDetails = (jobId: string) => {
    const job = jobs.find((j) => j.id === jobId);
    return job ? { company: job.company, title: job.title } : { company: "Unknown Company", title: "Unknown Role" };
  };

  const handleOpenViewer = (msg: any) => {
    setSelectedMsg(msg);
    setIsViewerOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h3 className="font-bold text-white text-md">Sent Emails History</h3>
        <p className="text-xs text-slate-400">
          Logs and metrics of successfully delivered recruiter outreach messages.
        </p>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sentMessages.length > 0 ? (
          sentMessages.map((msg) => {
            const { company, title } = getJobDetails(msg.jobId);
            const sentDate = msg.sentAt 
              ? new Date(msg.sentAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
              : new Date(msg.createdAt).toLocaleString(undefined, { month: "short", day: "numeric" });

            return (
              <Card
                key={msg.id}
                className="border-slate-800/80 bg-slate-900/40 hover:bg-slate-900/50 backdrop-blur-md p-5 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <div className="flex gap-2">
                      <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-white text-sm truncate">
                          {msg.recipientName || msg.recipientEmail}
                        </h4>
                        <p className="text-slate-400 text-xs truncate mt-0.5 select-all">
                          {msg.recipientEmail}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs space-y-1 bg-slate-950/40 p-2.5 rounded border border-slate-850">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Company</span>
                      <span className="font-semibold text-slate-300">{company}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Position</span>
                      <span className="text-slate-300 truncate max-w-[150px]">{title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Sent Date</span>
                      <span className="text-slate-300 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-500" />
                        {sentDate}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-400 font-semibold truncate flex items-center gap-1.5 pt-1">
                    <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate text-slate-300">Subject: {msg.subject || "(No Subject)"}</span>
                  </div>
                </div>

                <div className="border-t border-slate-850 bg-slate-950/20 px-5 py-3 -mx-5 -mb-5 mt-4 flex justify-between items-center text-xs">
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Delivered
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2.5 border-slate-850 hover:bg-slate-800 text-[11px] flex gap-1 items-center"
                    onClick={() => handleOpenViewer(msg)}
                  >
                    <Eye className="w-3 h-3" />
                    <span>View Email</span>
                  </Button>
                </div>
              </Card>
            );
          })
        ) : (
          <div className="col-span-full py-16 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl bg-slate-900/20">
            <Mail className="w-10 h-10 mx-auto text-slate-700 stroke-[1.2] mb-2 animate-pulse" />
            <p className="font-semibold text-sm">No sent emails tracked</p>
            <p className="text-xs mt-1 text-slate-600">
              When outreach queue items are sent successfully, logs will appear here.
            </p>
          </div>
        )}
      </div>

      {/* EMAIL VIEWER MODAL */}
      {isViewerOpen && selectedMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in">
          <div className="relative bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl animate-fade-in-up">
            {/* Header */}
            <div className="p-4 border-b border-slate-850 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-white text-sm">Outreach Message History</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  To: {selectedMsg.recipientName || selectedMsg.recipientEmail} ({selectedMsg.recipientEmail})
                </p>
              </div>
              <button
                className="p-1 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800"
                onClick={() => setIsViewerOpen(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="space-y-1 bg-slate-950/60 p-3 rounded-lg border border-slate-850 text-xs">
                <div>
                  <span className="text-slate-500 font-medium">Subject: </span>
                  <span className="text-slate-200 font-semibold">{selectedMsg.subject}</span>
                </div>
                {selectedMsg.emailMessageId && (
                  <div>
                    <span className="text-slate-500 font-medium">Message ID: </span>
                    <span className="text-slate-400 font-mono select-all text-[10px]">
                      {selectedMsg.emailMessageId}
                    </span>
                  </div>
                )}
              </div>
              
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Email Text</label>
                <div className="bg-slate-950 border border-slate-850 rounded-lg p-4 text-sm text-slate-200 whitespace-pre-wrap leading-relaxed font-sans select-text max-h-[40vh] overflow-y-auto">
                  {selectedMsg.content}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-850 flex justify-end">
              <Button onClick={() => setIsViewerOpen(false)} className="text-xs">
                Close Viewer
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
