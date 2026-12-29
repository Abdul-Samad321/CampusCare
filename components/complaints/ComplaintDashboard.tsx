"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  ClipboardList,
  FilePlus2,
  RefreshCw,
  Search,
  TicketCheck,
  Timer,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatedCounter,
  FadeInCard,
  StaggerContainer,
  StaggerItem,
  StatusBadge,
} from "@/components/ui";
import { formatCampusDate } from "@/lib/format-date";
import { useToast } from "@/components/ui/ToastProvider";
import type { ComplaintListItem } from "@/modules/complaint/complaint.service";

const statusFilters = [
  "All",
  "Submitted",
  "Assigned",
  "In Progress",
  "Resolved",
  "Closed",
] as const;

type StatusFilter = (typeof statusFilters)[number];

function formatDate(value: string): string {
  return formatCampusDate(value);
}

export function ComplaintDashboard({
  complaints,
}: {
  complaints: ComplaintListItem[];
}) {
  const showToast = useToast();
  const [complaintRecords, setComplaintRecords] = useState(complaints);
  const [refreshing, setRefreshing] = useState(false);
  const refreshInProgress = useRef(false);
  const [filter, setFilter] = useState<StatusFilter>("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    // Sync refreshed server data after navigation or a route refresh.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setComplaintRecords(complaints);
  }, [complaints]);

  async function refreshComplaints() {
    if (refreshInProgress.current) return;
    refreshInProgress.current = true;
    setRefreshing(true);
    try {
      const response = await fetch(`/api/complaints?_t=${Date.now()}`, {
        cache: "no-store",
      });
      const result = (await response.json()) as {
        complaints?: ComplaintListItem[];
        error?: string;
      };
      if (!response.ok || !result.complaints) {
        const message = result.error ?? "Unable to refresh your complaints.";
        showToast(message, "error");
        return;
      }

      setComplaintRecords(result.complaints);
      showToast("Data refreshed");
    } catch {
      showToast("Unable to reach CampusCare. Check your connection.", "error");
    } finally {
      refreshInProgress.current = false;
      setRefreshing(false);
    }
  }

  const filteredComplaints = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return complaintRecords.filter((complaint) => {
      const matchesStatus = filter === "All" || complaint.status === filter;
      const matchesSearch =
        !normalizedSearch ||
        [
          complaint.complaintId,
          complaint.title,
          complaint.category,
          complaint.location,
          complaint.roomNumber ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedSearch);
      return matchesStatus && matchesSearch;
    });
  }, [complaintRecords, filter, search]);

  const activeCount = complaintRecords.filter(
    ({ status }) =>
      status === "Submitted" ||
      status === "Assigned" ||
      status === "In Progress",
  ).length;
  const resolvedCount = complaintRecords.filter(
    ({ status }) => status === "Resolved" || status === "Closed",
  ).length;

  const stats = [
    {
      label: "Total submitted",
      value: complaintRecords.length,
      icon: FilePlus2,
      className: "bg-blue-50 text-blue-700",
      description: "Requests sent to your campus team",
    },
    {
      label: "Active requests",
      value: activeCount,
      icon: Timer,
      className: "bg-amber-50 text-amber-700",
      description: "Submitted, assigned, or in progress",
    },
    {
      label: "Resolved & closed",
      value: resolvedCount,
      icon: TicketCheck,
      className: "bg-emerald-50 text-emerald-700",
      description: "Requests with a completed outcome",
    },
  ];

  return (
    <div className="space-y-8">
      <FadeInCard className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
            Your campus, cared for
          </p>
          <h1 className="font-heading mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            My Complaints
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
            Track the progress of your campus requests and see what happens
            next.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={refreshing}
            onClick={() => void refreshComplaints()}
            type="button"
          >
            <RefreshCw
              aria-hidden="true"
              className={`size-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          <Link
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-md shadow-blue-600/15 transition hover:-translate-y-0.5 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            href="/complaints/new"
          >
            <FilePlus2 aria-hidden="true" className="size-4" />
            New complaint
          </Link>
        </div>
      </FadeInCard>

      <StaggerContainer className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, className, description }) => (
          <StaggerItem key={label}>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.3)]">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">{label}</p>
                  <AnimatedCounter
                    className="font-heading mt-2 block text-3xl font-bold tracking-tight text-slate-950"
                    value={value}
                  />
                </div>
                <span
                  className={`flex size-10 items-center justify-center rounded-xl ${className}`}
                >
                  <Icon aria-hidden="true" className="size-5" />
                </span>
              </div>
              <p className="mt-3 text-xs text-slate-500">{description}</p>
            </div>
          </StaggerItem>
        ))}
      </StaggerContainer>

      <section aria-labelledby="complaint-list-title">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              className="font-heading text-lg font-bold text-slate-900"
              id="complaint-list-title"
            >
              Your requests
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredComplaints.length}{" "}
              {filteredComplaints.length === 1 ? "request" : "requests"} shown
            </p>
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
            <span className="sr-only">Search complaints</span>
            <input
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search your requests"
              type="search"
              value={search}
            />
          </label>
        </div>

        <div
          aria-label="Filter complaints by status"
          className="mt-4 flex min-w-0 max-w-full gap-2 overflow-x-auto overscroll-x-contain pb-2 no-scrollbar"
          role="group"
        >
          {statusFilters.map((status) => (
            <button
              aria-pressed={filter === status}
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                filter === status
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
              key={status}
              onClick={() => setFilter(status)}
              type="button"
            >
              {status}
            </button>
          ))}
        </div>

        {filteredComplaints.length > 0 ? (
          <StaggerContainer className="mt-3 grid gap-3">
            {filteredComplaints.map((complaint) => (
              <StaggerItem key={complaint.complaintId}>
                <Link
                  className="group block rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.25)] transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:p-5"
                  href={`/complaints/${encodeURIComponent(complaint.complaintId)}`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-slate-400">
                          {complaint.complaintId}
                        </span>
                        {complaint.isPossibleDuplicate && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-1 text-[10px] font-bold text-orange-700 ring-1 ring-inset ring-orange-200">
                            <TriangleAlert
                              aria-hidden="true"
                              className="size-3"
                            />
                            Possible duplicate
                          </span>
                        )}
                      </div>
                      <h3 className="font-heading mt-1.5 truncate text-base font-bold text-slate-900 transition group-hover:text-blue-700">
                        {complaint.title}
                      </h3>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {complaint.category} <span aria-hidden="true">·</span>{" "}
                        {complaint.location}
                        {complaint.roomNumber
                          ? ` · ${complaint.roomNumber}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <StatusBadge value={complaint.status} />
                      <StatusBadge value={complaint.priority} />
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 sm:w-28 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                      <span>{formatDate(complaint.createdAt)}</span>
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-blue-600"
                      />
                    </div>
                  </div>
                </Link>
              </StaggerItem>
            ))}
          </StaggerContainer>
        ) : (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center"
            initial={{ opacity: 0, y: 8 }}
          >
            <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <ClipboardList aria-hidden="true" className="size-5" />
            </span>
            <h3 className="font-heading mt-4 text-base font-bold text-slate-900">
              {complaintRecords.length === 0
                ? "No complaints yet"
                : "No matching requests"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {complaintRecords.length === 0
                ? "Submit your first request and follow its progress here."
                : "Try another search or status filter."}
            </p>
            {complaintRecords.length === 0 && (
              <Link
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800"
                href="/complaints/new"
              >
                Submit a complaint <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            )}
          </motion.div>
        )}
      </section>
    </div>
  );
}
