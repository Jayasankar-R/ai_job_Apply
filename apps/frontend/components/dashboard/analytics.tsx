"use client";

import React, { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Briefcase, Mail, CheckCircle2, AlertCircle, Clock, Calendar, TrendingUp } from "lucide-react";

interface AnalyticsProps {
  applications: any[];
  messages: any[];
  recruiters: any[];
}

export default function Analytics({ applications, messages, recruiters }: AnalyticsProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Compute metrics
  const totalApps = applications.length;
  
  const avgMatchScore = totalApps
    ? Math.round(
        applications.reduce((acc, app) => acc + (app.matchScore || 0), 0) / totalApps
      )
    : 0;

  const sentMessages = messages.filter((m) => m.status === "SENT");
  const totalSent = sentMessages.length;
  const queueMessages = messages.filter((m) => m.status === "QUEUED" || m.status === "DRAFT");
  const totalQueue = queueMessages.length;

  const interviewApps = applications.filter((app) => app.status === "INTERVIEW");
  const totalInterviews = interviewApps.length;

  const offerApps = applications.filter((app) => app.status === "OFFER");
  const totalOffers = offerApps.length;

  // Status breakdown for Pie Chart
  const statusCounts = applications.reduce((acc: any, app) => {
    acc[app.status] = (acc[app.status] || 0) + 1;
    return acc;
  }, {});

  const statusColors: Record<string, string> = {
    SAVED: "#6366f1", // indigo
    APPLIED: "#3b82f6", // blue
    INTERVIEW: "#eab308", // yellow/gold
    OFFER: "#10b981", // green
    REJECTED: "#ef4444", // red
    WITHDRAWN: "#64748b", // slate
  };

  const statusLabels: Record<string, string> = {
    SAVED: "Saved",
    APPLIED: "Applied",
    INTERVIEW: "Interviewing",
    OFFER: "Offer Received",
    REJECTED: "Rejected",
    WITHDRAWN: "Withdrawn",
  };

  const pieData = Object.keys(statusCounts).map((status) => ({
    name: statusLabels[status] || status,
    value: statusCounts[status],
    color: statusColors[status] || "#cbd5e1",
  }));

  // Activity over last 7 days (Mock trend based on data size)
  const timelineData = [
    { day: "Mon", Applications: Math.ceil(totalApps * 0.15), Outreach: Math.ceil(totalSent * 0.1) },
    { day: "Tue", Applications: Math.ceil(totalApps * 0.25), Outreach: Math.ceil(totalSent * 0.2) },
    { day: "Wed", Applications: Math.ceil(totalApps * 0.4), Outreach: Math.ceil(totalSent * 0.35) },
    { day: "Thu", Applications: Math.ceil(totalApps * 0.55), Outreach: Math.ceil(totalSent * 0.6) },
    { day: "Fri", Applications: Math.ceil(totalApps * 0.75), Outreach: Math.ceil(totalSent * 0.75) },
    { day: "Sat", Applications: Math.ceil(totalApps * 0.9), Outreach: Math.ceil(totalSent * 0.85) },
    { day: "Sun", Applications: totalApps, Outreach: totalSent },
  ];

  if (!isMounted) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-slate-900/60 rounded-xl border border-slate-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-slate-900/60 rounded-xl border border-slate-800" />
          <div className="h-96 bg-slate-900/60 rounded-xl border border-slate-800" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Applications Card */}
        <Card className="relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all duration-500" />
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Applications</p>
                <h3 className="text-3xl font-bold text-white mt-1">{totalApps}</h3>
              </div>
              <div className="p-3 rounded-lg bg-indigo-500/10 text-indigo-400">
                <Briefcase className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-center gap-2 mt-4 text-xs text-indigo-300">
              <span className="font-semibold">{offerApps.length} Offers</span>
              <span className="text-slate-500">•</span>
              <span>{applications.filter(a => a.status === "REJECTED").length} Rejected</span>
            </div>
          </CardContent>
        </Card>

        {/* Avg Match Score Card */}
        <Card className="relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/10 rounded-full blur-2xl group-hover:bg-violet-500/20 transition-all duration-500" />
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Avg. Match Score</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <h3 className="text-3xl font-bold text-white">{avgMatchScore}%</h3>
                </div>
              </div>
              <div className={`p-3 rounded-lg ${
                avgMatchScore >= 80 ? "bg-emerald-500/10 text-emerald-400" :
                avgMatchScore >= 60 ? "bg-amber-500/10 text-amber-400" : "bg-red-500/10 text-red-400"
              }`}>
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div 
                  className={`h-1.5 rounded-full ${
                    avgMatchScore >= 80 ? "bg-gradient-to-r from-emerald-500 to-teal-400" :
                    avgMatchScore >= 60 ? "bg-gradient-to-r from-amber-500 to-orange-400" : 
                    "bg-gradient-to-r from-red-500 to-rose-400"
                  }`} 
                  style={{ width: `${avgMatchScore}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Active Interviews Card */}
        <Card className="relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-all duration-500" />
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Interviews</p>
                <h3 className="text-3xl font-bold text-white mt-1">{totalInterviews}</h3>
              </div>
              <div className="p-3 rounded-lg bg-amber-500/10 text-amber-400">
                <Calendar className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-center gap-2 mt-4 text-xs text-amber-300">
              <span className="font-semibold">Next Stage Scheduled</span>
            </div>
          </CardContent>
        </Card>

        {/* Sent & Queue Card */}
        <Card className="relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/10 rounded-full blur-2xl group-hover:bg-sky-500/20 transition-all duration-500" />
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Outreach Sent</p>
                <h3 className="text-3xl font-bold text-white mt-1">{totalSent}</h3>
              </div>
              <div className="p-3 rounded-lg bg-sky-500/10 text-sky-400">
                <Mail className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-center gap-2 mt-4 text-xs text-sky-300">
              <span className="font-semibold">{totalQueue} in Queue / Draft</span>
              <span className="text-slate-500">•</span>
              <span>{recruiters.length} Discovered</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Graphs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Area Trend Chart */}
        <Card className="lg:col-span-2 border-slate-800/80 bg-slate-900/40 backdrop-blur-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-md font-bold text-white">Outreach & Application Activity</CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Visualizing application submissions and email outreach completions over time
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorOutreach" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.5} />
                  <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <ChartTooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "8px",
                      color: "#f8fafc",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="Applications"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorApps)"
                  />
                  <Area
                    type="monotone"
                    dataKey="Outreach"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorOutreach)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Pie Status Breakdown */}
        <Card className="border-slate-800/80 bg-slate-900/40 backdrop-blur-md flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-md font-bold text-white">Application Pipeline</CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Breakdown of current application pipeline stages
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 p-6 flex flex-col justify-between">
            <div className="h-48 w-full flex justify-center items-center relative">
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <ChartTooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "8px",
                        color: "#f8fafc",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-slate-500 text-sm">No application statuses to show</div>
              )}
              {pieData.length > 0 && (
                <div className="absolute flex flex-col items-center">
                  <span className="text-xs text-slate-400">Total</span>
                  <span className="text-2xl font-bold text-white">{totalApps}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
              {pieData.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 text-slate-300">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="truncate">{item.name} ({item.value})</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
