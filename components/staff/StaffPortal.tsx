"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  MapPin,
  RefreshCw,
  Wrench,
  X,
} from "lucide-react";
import Image from "next/image";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { useToast } from "@/components/ui/ToastProvider";
import { formatCampusDateTime } from "@/lib/format-date";
import { useCallback, useEffect, useState } from "react";
import { AnimatedCounter, FadeInCard, StaggerContainer, StaggerItem } from "@/components/ui/MotionPrimitives";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { ComplaintPriority, ComplaintStatus } from "@/types";

type TaskHistory = {
  oldStatus: string;
  newStatus: ComplaintStatus;
  note: string;
  date: string;
  changedBy: { name: string; role: string } | null;
};

type StaffTask = {
  complaintId: string;
  title: string;
  description: string;
  category: string;
  location: string;
  roomNumber?: string;
  image?: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  createdAt?: string;
  createdBy: { name: string; email: string } | null;
  statusHistory: TaskHistory[];
};

type StaffTaskResponse = {
  tasks: StaffTask[];
  stats: { assignedTasks: number; inProgress: number; resolvedByMe: number };
};

const taskFilters = [
  { label: "All Assigned", status: "All" },
  { label: "Assigned", status: "Assigned" },
  { label: "In Progress", status: "In Progress" },
  { label: "Resolved", status: "Resolved" },
] as const;

function formatDate(value?: string) {
  if (!value) return "Date unavailable";
  return formatCampusDateTime(value);
}

export function StaffPortal() {
  const showToast = useToast();
  const [filter, setFilter] = useState<(typeof taskFilters)[number]["status"]>("All");
  const [data, setData] = useState<StaffTaskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [resolutionTask, setResolutionTask] = useState<StaffTask | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter !== "All") params.set("status", filter);
      params.set("_t", Date.now().toString());
      const response = await fetch(`/api/staff/tasks?${params}`, {
        cache: "no-store",
      });
      const result = (await response.json()) as StaffTaskResponse & { error?: string };
      if (!response.ok || !result.tasks) {
        setError(result.error ?? "Unable to load assigned tasks.");
        return false;
      }
      setData(result);
      setError("");
      return true;
    } catch {
      setError("Unable to reach CampusCare. Check your connection and retry.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    // Load the selected task view from its role-protected API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadTasks();
  }, [loadTasks]);

  async function refreshTasks() {
    const refreshed = await loadTasks();
    showToast(
      refreshed ? "Data refreshed" : "Unable to refresh assigned tasks.",
      refreshed ? "success" : "error",
    );
  }

  async function updateStatus(
    task: StaffTask,
    newStatus: "In Progress" | "Resolved",
    note?: string,
  ) {
    setBusyId(task.complaintId);
    setError("");
    try {
      const response = await fetch(
        `/api/staff/tasks/${encodeURIComponent(task.complaintId)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newStatus, note }),
        },
      );
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        const message = result.error ?? "Unable to update this task.";
        setError(message);
        showToast(message, "error");
        return false;
      }
      const refreshed = await loadTasks();
      showToast(
        refreshed
          ? "Task status updated."
          : "Task updated, but the task list could not refresh.",
        refreshed ? "success" : "error",
      );
      return true;
    } catch {
      const message = "Unable to reach CampusCare. Please retry.";
      setError(message);
      showToast(message, "error");
      return false;
    } finally {
      setBusyId("");
    }
  }

  async function submitResolution(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resolutionTask || !resolutionNote.trim()) return;
    const saved = await updateStatus(
      resolutionTask,
      "Resolved",
      resolutionNote.trim(),
    );
    if (saved) {
      setResolutionTask(null);
      setResolutionNote("");
    }
  }

  return (
    <div className="space-y-8">
      <FadeInCard>
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
              Maintenance workspace
            </p>
            <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Assigned tasks
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Review service requests, update progress, and record a clear resolution for each repair.
            </p>
          </div>
          <button
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60 sm:w-auto"
            disabled={loading}
            onClick={() => void refreshTasks()}
            type="button"
          >
            <RefreshCw
              aria-hidden="true"
              className={`size-4 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </FadeInCard>

      <StaggerContainer className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Assigned tasks", value: data?.stats.assignedTasks ?? 0, icon: Wrench },
          { label: "In progress", value: data?.stats.inProgress ?? 0, icon: Clock3 },
          { label: "Resolved by me", value: data?.stats.resolvedByMe ?? 0, icon: Check },
        ].map(({ label, value, icon: Icon }) => (
          <StaggerItem key={label}>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <p className="mt-4 text-sm font-medium text-slate-500">{label}</p>
              <AnimatedCounter
                className="mt-1 block font-heading text-3xl font-bold tracking-tight text-slate-950"
                value={value}
              />
            </div>
          </StaggerItem>
        ))}
      </StaggerContainer>

      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex w-full min-w-0 max-w-full flex-nowrap gap-2 overflow-x-auto overscroll-x-contain pb-1 no-scrollbar sm:flex-1"
            role="tablist"
            aria-label="Filter tasks"
          >
            {taskFilters.map((item) => (
              <button
                aria-selected={filter === item.status}
                className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                  filter === item.status
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700"
                }`}
                key={item.status}
                onClick={() => setFilter(item.status)}
                role="tab"
                type="button"
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="w-full text-xs font-medium text-slate-500 sm:w-auto sm:text-right">
            {data?.tasks.length ?? 0} task{data?.tasks.length === 1 ? "" : "s"}
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && !data ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading your task list…
          </div>
        ) : data?.tasks.length ? (
          <StaggerContainer className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {data.tasks.map((task) => (
              <StaggerItem key={task.complaintId}>
                <TaskCard
                  busy={busyId === task.complaintId}
                  onStart={() => void updateStatus(task, "In Progress", "Work started.")}
                  onResolve={() => setResolutionTask(task)}
                  task={task}
                />
              </StaggerItem>
            ))}
          </StaggerContainer>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Wrench aria-hidden="true" className="size-5" />
            </span>
            <h2 className="mt-4 font-heading text-lg font-bold text-slate-900">
              No tasks in this view
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              New assignments will appear here automatically.
            </p>
          </div>
        )}
      </section>

      <AnimatePresence>
        {resolutionTask && (
          <motion.div
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-sm sm:p-5"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setResolutionTask(null);
            }}
          >
            <motion.form
              animate={{ y: 0, opacity: 1 }}
              className="max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl sm:w-full sm:p-6"
              exit={{ y: 16, opacity: 0 }}
              initial={{ y: 16, opacity: 0 }}
              onSubmit={(event) => void submitResolution(event)}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                    Complete repair
                  </p>
                  <h2 className="mt-2 break-words font-heading text-xl font-bold text-slate-950">
                    Mark {resolutionTask.complaintId} resolved
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">{resolutionTask.title}</p>
                </div>
                <button
                  aria-label="Close resolution form"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  onClick={() => setResolutionTask(null)}
                  type="button"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>
              <label className="mt-5 block text-sm font-semibold text-slate-700">
                Resolution note <span className="text-rose-600">*</span>
                <textarea
                  autoFocus
                  className="mt-2 min-h-32 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  maxLength={1000}
                  onChange={(event) => setResolutionNote(event.target.value)}
                  placeholder="Describe the work completed and how the issue was verified."
                  required
                  value={resolutionNote}
                />
              </label>
              <button
                className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!resolutionNote.trim() || busyId === resolutionTask.complaintId}
                type="submit"
              >
                {busyId === resolutionTask.complaintId ? "Saving…" : "Confirm resolution"}
                <ArrowRight aria-hidden="true" className="size-4" />
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TaskCard({
  task,
  busy,
  onStart,
  onResolve,
}: {
  task: StaffTask;
  busy: boolean;
  onStart: () => void;
  onResolve: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.article
      className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-md ${
        task.priority === "Urgent" ? "border-rose-200" : "border-slate-200/80"
      }`}
      layout
    >
      {task.priority === "Urgent" && (
        <div className="h-1 bg-gradient-to-r from-rose-500 via-orange-500 to-rose-400" />
      )}
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wide text-blue-700">
              {task.complaintId} <span className="mx-1 text-slate-300">/</span> {task.category}
            </p>
            <h2 className="mt-2 break-words font-heading text-lg font-bold leading-snug text-slate-950">
              {task.title}
            </h2>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <StatusBadge value={task.priority} />
            <StatusBadge value={task.status} />
          </div>
        </div>

        <p className="mt-3 line-clamp-3 break-words text-sm leading-6 text-slate-600">
          {task.description}
        </p>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 break-words text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="size-3.5 text-blue-600" />
            {task.location}{task.roomNumber ? ` · ${task.roomNumber}` : ""}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-3.5" />
            {formatDate(task.createdAt)}
          </span>
          {task.createdBy && <span>Reported by {task.createdBy.name}</span>}
        </div>

        {task.image && (
          <ImageLightbox
            alt={`Photo attached to ${task.complaintId}`}
            className="mt-4 block overflow-hidden rounded-xl border border-slate-200"
            src={task.image}
          >
            <Image
              alt={`Photo attached to ${task.complaintId}`}
              className="h-44 w-full object-cover"
              height={352}
              src={task.image}
              unoptimized
              width={800}
            />
          </ImageLightbox>
        )}

        <button
          aria-expanded={expanded}
          className="mt-4 flex w-full items-center justify-between border-t border-slate-100 pt-4 text-left text-xs font-semibold text-slate-600 hover:text-blue-700"
          onClick={() => setExpanded((value) => !value)}
          type="button"
        >
          Status history
          <ChevronDown
            aria-hidden="true"
            className={`size-4 transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.ol
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden"
              exit={{ height: 0, opacity: 0 }}
              initial={{ height: 0, opacity: 0 }}
            >
              <div className="space-y-3 pb-1 pt-4">
                {task.statusHistory.map((item, index) => (
                  <li className="relative flex gap-3" key={`${item.date}-${index}`}>
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-blue-500 ring-4 ring-blue-50" />
                    <span className="min-w-0">
                      <span className="text-xs font-bold text-slate-800">
                        {item.oldStatus === "None" ? item.newStatus : `${item.oldStatus} → ${item.newStatus}`}
                      </span>
                      <span className="mt-0.5 block text-xs leading-5 text-slate-600">{item.note}</span>
                      <span className="mt-1 block text-[10px] text-slate-400">
                        {item.changedBy?.name ?? "CampusCare"} · {formatDate(item.date)}
                      </span>
                    </span>
                  </li>
                ))}
              </div>
            </motion.ol>
          )}
        </AnimatePresence>

        {(task.status === "Assigned" || task.status === "In Progress") && (
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
            {task.status === "Assigned" ? (
              <button
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 sm:w-auto"
                disabled={busy}
                onClick={onStart}
                type="button"
              >
                {busy ? "Updating…" : "Start work"}
                <ArrowRight aria-hidden="true" className="size-4" />
              </button>
            ) : (
              <button
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 sm:w-auto"
                disabled={busy}
                onClick={onResolve}
                type="button"
              >
                Mark resolved
                <Check aria-hidden="true" className="size-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
}
