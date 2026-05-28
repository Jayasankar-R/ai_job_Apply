"use client";

import React, { useState } from "react";
import { Mail, Play, AlertCircle, Trash2, Edit, CheckCircle2, Clock, X, FileText } from "lucide-react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Input } from "../ui/input";

interface OutreachQueueProps {
  messages: any[];
  jobs: any[];
  onTriggerSend: (messageId: string) => void;
  onUpdateMessage: (messageId: string, updatedFields: { subject: string; content: string }) => void;
  onDeleteMessage: (messageId: string) => void;
  sendingIds: Record<string, boolean>;
}

export default function OutreachQueue({
  messages,
  jobs,
  onTriggerSend,
  onUpdateMessage,
  onDeleteMessage,
  sendingIds,
}: OutreachQueueProps) {
  const [selectedMsg, setSelectedMsg] = useState<any>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editSubject, setEditSubject] = useState("");
  const [editContent, setEditContent] = useState("");

  // Filters: unsent messages (DRAFT, QUEUED, FAILED)
  const unsentMessages = messages.filter(
    (m) => m.status === "DRAFT" || m.status === "QUEUED" || m.status === "FAILED"
  );

  const getJobDetails = (jobId: string) => {
    const job = jobs.find((j) => j.id === jobId);
    return job ? { company: job.company, title: job.title } : { company: "Unknown Company", title: "Unknown Role" };
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "DRAFT":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-950/40 border border-amber-900/50 px-2.5 py-0.5 rounded-full">
            <Clock className="w-3 h-3" />
            DRAFT
          </span>
        );
      case "QUEUED":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-400 bg-blue-950/40 border border-blue-900/50 px-2.5 py-0.5 rounded-full">
            <Mail className="w-3 h-3" />
            QUEUED
          </span>
        );
      case "FAILED":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-400 bg-red-950/40 border border-red-900/50 px-2.5 py-0.5 rounded-full" title={selectedMsg?.error}>
            <AlertCircle className="w-3 h-3" />
            FAILED
          </span>
        );
      default:
        return null;
    }
  };

  const handleOpenEditor = (msg: any) => {
    setSelectedMsg(msg);
    setEditSubject(msg.subject || "");
    setEditContent(msg.content || "");
    setIsEditorOpen(true);
  };

  const handleSaveChanges = () => {
    if (!selectedMsg) return;
    onUpdateMessage(selectedMsg.id, { subject: editSubject, content: editContent });
    setIsEditorOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-white text-md">Outreach Sending Queue</h3>
          <p className="text-xs text-slate-400">
            Automate and schedule outreach templates. Click Send to dispatch using Gmail API.
          </p>
        </div>
        <div className="text-xs bg-slate-900 px-3 py-1.5 rounded-md border border-slate-800 font-semibold text-indigo-400">
          {unsentMessages.length} Messages Pending
        </div>
      </div>

      {/* Queue items list */}
      <div className="space-y-3">
        {unsentMessages.length > 0 ? (
          unsentMessages.map((msg) => {
            const { company, title } = getJobDetails(msg.jobId);
            const isSending = sendingIds[msg.id] || false;

            return (
              <Card
                key={msg.id}
                className="border-slate-800/80 bg-slate-900/40 backdrop-blur-md p-4 hover:border-slate-700/60 transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-bold text-white text-sm truncate">
                      {msg.recipientName || msg.recipientEmail}
                    </h4>
                    <span className="text-xs text-slate-500">•</span>
                    <span className="text-xs text-slate-400 truncate select-all">{msg.recipientEmail}</span>
                    <span className="text-xs text-slate-500">•</span>
                    {getStatusBadge(msg.status)}
                  </div>

                  <div className="text-xs text-slate-300">
                    <span className="text-indigo-400 font-medium">{company}</span>
                    <span className="text-slate-500"> — </span>
                    <span className="text-slate-400 truncate">{title}</span>
                  </div>

                  <div className="text-xs text-slate-400 truncate font-semibold flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate text-slate-300">Subject: {msg.subject || "(No Subject)"}</span>
                  </div>

                  {msg.error && (
                    <div className="text-[11px] text-red-400 bg-red-950/20 border border-red-900/30 px-2 py-1 rounded mt-1.5 flex gap-1.5 items-center">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{msg.error}</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 shrink-0 w-full md:w-auto justify-end border-t md:border-t-0 border-slate-800/40 pt-3 md:pt-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 border-slate-800 text-slate-300 hover:bg-slate-800"
                    onClick={() => handleOpenEditor(msg)}
                  >
                    <Edit className="w-3.5 h-3.5 mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 border-red-900/40 text-red-400 hover:bg-red-950/20"
                    onClick={() => onDeleteMessage(msg.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    className="h-8 bg-indigo-600 hover:bg-indigo-500 text-white font-medium flex gap-1 items-center"
                    disabled={isSending}
                    onClick={() => onTriggerSend(msg.id)}
                  >
                    <Play className={`w-3 h-3 ${isSending ? "animate-ping" : ""}`} />
                    <span>{isSending ? "Sending..." : "Send Now"}</span>
                  </Button>
                </div>
              </Card>
            );
          })
        ) : (
          <div className="py-16 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl bg-slate-900/20">
            <Mail className="w-10 h-10 mx-auto text-slate-700 stroke-[1.2] mb-2 animate-pulse" />
            <p className="font-semibold text-sm">Outreach queue is empty</p>
            <p className="text-xs mt-1 text-slate-600">
              Discovered recruiters will let you queue custom outreach emails.
            </p>
          </div>
        )}
      </div>

      {/* DRAFT EDITOR MODAL */}
      {isEditorOpen && selectedMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in">
          <div className="relative bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl animate-fade-in-up">
            {/* Header */}
            <div className="p-4 border-b border-slate-850 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm">Edit Outreach Draft</h3>
              <button
                className="p-1 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800"
                onClick={() => setIsEditorOpen(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Subject Line</label>
                <Input value={editSubject} onChange={(e) => setEditSubject(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Email Content</label>
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  rows={10}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/60 leading-relaxed font-sans"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-850 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setIsEditorOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button onClick={handleSaveChanges} className="text-xs">
                Save Draft
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
