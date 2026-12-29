"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  CircleAlert,
  ClipboardList,
  Clock3,
  Download,
  FilePlus2,
  Filter,
  LoaderCircle,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Star,
  RefreshCw,
  X,
} from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatedCounter, FadeInCard, StaggerContainer, StaggerItem } from "@/components/ui/MotionPrimitives";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  USER_ROLES,
} from "@/lib/constants";
import type { AccountStatus, ComplaintPriority, ComplaintStatus, UserRole } from "@/types";
import {
  formatCampusDateKey,
  formatCampusDateTime,
} from "@/lib/format-date";

type ReviewComplaint = {
  complaintId: string;
  title: string;
  description: string;
  category: string;
  location: string;
  roomNumber?: string;
  image?: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  isPossibleDuplicate: boolean;
  duplicateOf?: string;
  duplicateReviewed: boolean;
  duplicateComplaint?: {
    complaintId: string;
    title: string;
    category: string;
    location: string;
    status: ComplaintStatus;
  } | null;
  createdAt?: string;
  updatedAt?: string;
  createdBy: { userId: string; name: string; email: string } | null;
  assignedTo: { userId: string; name: string; email: string } | null;
};

type ComplaintDetails = Omit<ReviewComplaint, "createdBy" | "assignedTo"> & {
  createdBy: { name: string };
  assignedTo: {
    userId: string;
    name: string;
    email: string;
    role: string;
  } | null;
  statusHistory: {
    oldStatus: string;
    newStatus: ComplaintStatus;
    changedBy: { name: string; role: string } | null;
    date: string;
    note: string;
  }[];
  feedback: { rating: number; comment?: string; date: string } | null;
};

type AdminUser = {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt?: string;
};

type CategoryLocation = {
  id: string;
  type: "category" | "location";
  categoryName?: string;
  building?: string;
  roomDetails?: string;
  isActive: boolean;
};

type Breakdown = { label: string; count: number };
type AdminSummary = {
  totalComplaints: number;
  pendingAction: number;
  resolvedAndClosed: number;
  flaggedDuplicates: number;
  byStatus: Breakdown[];
  byCategory: Breakdown[];
  byPriority: Breakdown[];
  averageFeedbackRating: number | null;
  recentFeedback: {
    complaintId: string;
    title: string;
    userName: string;
    rating: number;
    comment?: string;
    date: string;
  }[];
};

type DashboardData = {
  summary: AdminSummary;
  complaints: ReviewComplaint[];
  staff: { userId: string; name: string; email: string }[];
  categories: string[];
  locations: string[];
};

type ComplaintFilters = {
  search: string;
  status: string;
  category: string;
  location: string;
  priority: string;
  dateFrom: string;
  dateTo: string;
  duplicatesOnly: boolean;
};

const emptyFilters: ComplaintFilters = {
  search: "",
  status: "",
  category: "",
  location: "",
  priority: "",
  dateFrom: "",
  dateTo: "",
  duplicatesOnly: false,
};

const tabLabels: Record<string, string> = {
  reports: "Dashboard & Reports",
  complaints: "All Complaints & Triage",
  duplicates: "Duplicate review queue",
  manage: "Users & Categories",
};

function formatDate(value?: string) {
  if (!value) return "Date unavailable";
  return formatCampusDateTime(value);
}

function csvCell(value: string) {
  const safeValue = /^[\t\r ]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safeValue.replace(/"/g, '""')}"`;
}

function formatCsvDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : formatCampusDateTime(date);
}

function downloadComplaintsCsv(complaints: ReviewComplaint[]) {
  const headers = [
    "Complaint ID",
    "Title",
    "Category",
    "Location",
    "Room",
    "Priority",
    "Status",
    "Assigned Staff",
    "Duplicate Flag",
    "Created Date",
    "Updated Date",
  ];
  const rows = complaints.map((complaint) => [
    complaint.complaintId,
    complaint.title,
    complaint.category,
    complaint.location,
    complaint.roomNumber ?? "",
    complaint.priority,
    complaint.status,
    complaint.assignedTo?.name ?? "",
    complaint.isPossibleDuplicate ? "Yes" : "No",
    formatCsvDate(complaint.createdAt),
    formatCsvDate(complaint.updatedAt),
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = formatCampusDateKey(new Date());

  link.href = url;
  link.download = `campuscare-report-${date}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function ExportCsvButton({
  complaints,
  disabled,
}: {
  complaints: ReviewComplaint[];
  disabled: boolean;
}) {
  return (
    <button
      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      disabled={disabled}
      onClick={() => downloadComplaintsCsv(complaints)}
      type="button"
    >
      <Download aria-hidden="true" className="size-4" />
      Export CSV Report
    </button>
  );
}

async function readResponse<T>(response: Response): Promise<T> {
  const result = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(result.error ?? "The request could not be completed.");
  }
  return result;
}

export function AdminPortal() {
  const showToast = useToast();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab") ?? "reports";
  const activeTab = Object.hasOwn(tabLabels, requestedTab)
    ? requestedTab
    : "reports";
  const [draftFilters, setDraftFilters] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [selectedComplaintId, setSelectedComplaintId] = useState("");
  const [details, setDetails] = useState<ComplaintDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [entries, setEntries] = useState<CategoryLocation[]>([]);
  const [managementLoading, setManagementLoading] = useState(false);
  const [managementError, setManagementError] = useState("");
  const [createUserOpen, setCreateUserOpen] = useState(false);

  const filterQuery = useMemo(() => {
    const params = new URLSearchParams();
    const effectiveFilters = {
      ...filters,
      duplicatesOnly: activeTab === "duplicates" || filters.duplicatesOnly,
    };
    for (const [key, value] of Object.entries(effectiveFilters)) {
      if (typeof value === "boolean") {
        if (value) params.set("duplicatesOnly", "true");
      } else if (value) {
        params.set(key, value);
      }
    }
    return params.toString();
  }, [activeTab, filters]);

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true);
    try {
      const params = new URLSearchParams(filterQuery);
      params.set("_t", Date.now().toString());
      const response = await fetch(`/api/admin/dashboard?${params}`, {
        cache: "no-store",
      });
      const result = await readResponse<DashboardData>(response);
      setDashboard(result);
      setDashboardError("");
      return true;
    } catch (error) {
      setDashboardError(
        error instanceof Error ? error.message : "Unable to load administrator data.",
      );
      return false;
    } finally {
      setDashboardLoading(false);
    }
  }, [filterQuery]);

  const loadManagement = useCallback(async () => {
    setManagementLoading(true);
    try {
      const [usersResponse, entriesResponse] = await Promise.all([
        fetch("/api/admin/users", { cache: "no-store" }),
        fetch("/api/admin/categories", { cache: "no-store" }),
      ]);
      const [usersResult, entriesResult] = await Promise.all([
        readResponse<{ users: AdminUser[] }>(usersResponse),
        readResponse<{ categoriesAndLocations: CategoryLocation[] }>(entriesResponse),
      ]);
      setUsers(usersResult.users);
      setEntries(entriesResult.categoriesAndLocations);
      setManagementError("");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to load management data.";
      setManagementError(message);
      showToast(message, "error");
    } finally {
      setManagementLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    // The complaint list is synchronized with the active filters and URL tab.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (activeTab === "manage") {
      // Fetch management records when the corresponding portal section opens.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void loadManagement();
    }
  }, [activeTab, loadManagement]);

  const openComplaint = useCallback(async (complaintId: string) => {
    setSelectedComplaintId(complaintId);
    setDetails(null);
    setDetailsLoading(true);
    setActionError("");
    try {
      const response = await fetch(
        `/api/complaints/${encodeURIComponent(complaintId)}`,
        { cache: "no-store" },
      );
      const result = await readResponse<{ complaint: ComplaintDetails }>(response);
      setDetails(result.complaint);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to load complaint details.";
      setActionError(message);
      showToast(message, "error");
    } finally {
      setDetailsLoading(false);
    }
  }, [showToast]);

  async function handleComplaintAction(
    url: string,
    body: unknown,
    successMessage: string,
    closeModal = false,
  ): Promise<boolean> {
    try {
      await fetchComplaintAction(url, body);
      setActionError("");
      if (closeModal) setSelectedComplaintId("");
      showToast(successMessage);
      void loadDashboard().then((refreshed) => {
        if (!refreshed) {
          showToast("The complaint updated, but the list could not refresh.", "error");
        }
      });
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to update this complaint.";
      setActionError(message);
      showToast(message, "error");
      return false;
    }
  }

  async function fetchComplaintAction(url: string, body: unknown) {
    setActionError("");
    const response = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    await readResponse(response);
  }

  async function refreshDashboard() {
    const refreshed = await loadDashboard();
    showToast(
      refreshed ? "Data refreshed" : "Unable to refresh administrator data.",
      refreshed ? "success" : "error",
    );
  }

  async function updateUser(userId: string, patch: Partial<AdminUser>) {
    setManagementError("");
    try {
      const response = await fetch(
        `/api/admin/users/${encodeURIComponent(userId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        },
      );
      const result = await readResponse<{ user: AdminUser }>(response);
      setUsers((current) =>
        current.map((user) =>
          user.userId === userId ? { ...user, ...result.user } : user,
        ),
      );
      showToast("User account updated.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to update this user.";
      setManagementError(message);
      showToast(message, "error");
    }
  }

  async function createCategoryLocation(
    payload:
      | { type: "category"; categoryName: string }
      | { type: "location"; building: string; roomDetails?: string },
  ) {
    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      await readResponse(response);
      await Promise.all([loadManagement(), loadDashboard()]);
      showToast("Category or location added.");
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Unable to add this category or location.",
        "error",
      );
      throw error;
    }
  }

  async function updateCategoryLocation(
    entry: CategoryLocation,
    patch: { categoryName?: string; building?: string; roomDetails?: string; isActive?: boolean },
  ) {
    setManagementError("");
    try {
      const response = await fetch(
        `/api/admin/categories/${encodeURIComponent(entry.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: entry.type, ...patch }),
        },
      );
      await readResponse(response);
      await Promise.all([loadManagement(), loadDashboard()]);
      showToast("Category or location updated.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to update this category or location.";
      setManagementError(message);
      showToast(message, "error");
    }
  }

  const summary = dashboard?.summary;

  return (
    <div className="space-y-8">
      <FadeInCard>
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
              Facility management
            </p>
            <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              {tabLabels[activeTab]}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Monitor campus requests, coordinate maintenance work, and keep service records accountable.
            </p>
          </div>
          {activeTab !== "manage" && (
            <button
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60 sm:w-auto"
              disabled={dashboardLoading}
              onClick={() => void refreshDashboard()}
              type="button"
            >
              <RefreshCw
                aria-hidden="true"
                className={`size-4 ${dashboardLoading ? "animate-spin" : ""}`}
              />
              Refresh data
            </button>
          )}
        </div>
      </FadeInCard>

      {(dashboardError || managementError || (!selectedComplaintId && actionError)) && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{dashboardError || managementError || actionError}</span>
        </div>
      )}

      {activeTab === "reports" && (
        <ReportsTab
          summary={summary}
          complaints={dashboard?.complaints ?? []}
          loading={dashboardLoading}
        />
      )}
      {activeTab === "complaints" && (
        <ComplaintsTab
          complaints={dashboard?.complaints ?? []}
          draftFilters={draftFilters}
          filters={filters}
          loading={dashboardLoading}
          categories={dashboard?.categories ?? []}
          locations={dashboard?.locations ?? []}
          onApply={() => setFilters(draftFilters)}
          onChange={(field, value) =>
            setDraftFilters((current) => ({ ...current, [field]: value }))
          }
          onClear={() => {
            setDraftFilters(emptyFilters);
            setFilters(emptyFilters);
          }}
          onOpen={(id) => void openComplaint(id)}
        />
      )}
      {activeTab === "duplicates" && (
        <DuplicateQueue
          complaints={dashboard?.complaints ?? []}
          loading={dashboardLoading}
          onOpen={(id) => void openComplaint(id)}
          onReview={(id, action, note) =>
            void handleComplaintAction(
              `/api/admin/complaints/${encodeURIComponent(id)}/duplicate`,
              { action, note },
              "Duplicate review updated.",
            )
          }
        />
      )}
      {activeTab === "manage" && (
        <ManagementTab
          users={users}
          entries={entries}
          loading={managementLoading}
          onAddUser={() => setCreateUserOpen(true)}
          onUpdateUser={(userId, patch) => void updateUser(userId, patch)}
          onCreateEntry={createCategoryLocation}
          onUpdateEntry={updateCategoryLocation}
        />
      )}

      <AnimatePresence>
        {selectedComplaintId && (
          <ReviewModal
            complaint={details}
            loading={detailsLoading}
            staff={dashboard?.staff ?? []}
            error={actionError}
            onClose={() => setSelectedComplaintId("")}
            onAssign={async (payload) =>
              await handleComplaintAction(
                `/api/admin/complaints/${encodeURIComponent(selectedComplaintId)}/assign`,
                payload,
                `Complaint assigned to ${
                  dashboard?.staff.find(
                    (person) => person.userId === payload.assignedTo,
                  )?.name ?? "maintenance staff"
                }.`,
                true,
              )
            }
            onCloseTicket={async (note) =>
              await handleComplaintAction(
                `/api/admin/complaints/${encodeURIComponent(selectedComplaintId)}/close`,
                { note },
                "Complaint closed.",
                true,
              )
            }
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {createUserOpen && (
          <CreateUserModal
            onClose={() => setCreateUserOpen(false)}
            onCreated={async () => {
              setCreateUserOpen(false);
              await loadManagement();
              showToast("User account created.");
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ReportsTab({
  summary,
  complaints,
  loading,
}: {
  summary?: AdminSummary;
  complaints: ReviewComplaint[];
  loading: boolean;
}) {
  const kpis = [
    { label: "Total complaints", value: summary?.totalComplaints ?? 0, icon: ClipboardList, tone: "blue" },
    { label: "Pending action", value: summary?.pendingAction ?? 0, icon: Clock3, tone: "amber" },
    { label: "Resolved & closed", value: summary?.resolvedAndClosed ?? 0, icon: Check, tone: "emerald" },
    { label: "Flagged duplicates", value: summary?.flaggedDuplicates ?? 0, icon: CircleAlert, tone: "rose" },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <ExportCsvButton complaints={complaints} disabled={loading} />
      </div>
      <StaggerContainer className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, tone }) => (
          <StaggerItem key={label}>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <span className={`flex size-10 items-center justify-center rounded-xl ${
                tone === "blue" ? "bg-blue-50 text-blue-700" :
                tone === "amber" ? "bg-amber-50 text-amber-700" :
                tone === "emerald" ? "bg-emerald-50 text-emerald-700" :
                "bg-rose-50 text-rose-700"
              }`}>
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

      <div className="grid gap-5 xl:grid-cols-3">
        <DistributionCard title="By status" entries={summary?.byStatus ?? []} loading={loading} />
        <DistributionCard title="By category" entries={summary?.byCategory ?? []} loading={loading} />
        <DistributionCard title="By priority" entries={summary?.byPriority ?? []} loading={loading} />
      </div>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-bold text-slate-950">Recent feedback</h2>
            <p className="mt-1 text-xs text-slate-500">Ratings submitted after completed maintenance work.</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">
            <Star aria-hidden="true" className="size-4 fill-amber-400 text-amber-400" />
            {summary?.averageFeedbackRating == null
              ? "No ratings yet"
              : `${summary.averageFeedbackRating.toFixed(1)} average`}
          </div>
        </div>
        {summary?.recentFeedback.length ? (
          <div className="mt-5 grid gap-3 lg:grid-cols-2">
            {summary.recentFeedback.map((item, index) => (
              <motion.article
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                initial={{ opacity: 0, y: 8 }}
                key={`${item.complaintId}-${index}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-blue-700">{item.complaintId}</p>
                    <h3 className="mt-1 break-words text-sm font-bold text-slate-800">{item.title}</h3>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-amber-700">
                    <Star aria-hidden="true" className="size-3.5 fill-amber-400 text-amber-400" />
                    {item.rating}/5
                  </span>
                </div>
                {item.comment && (
                  <p className="mt-3 break-words text-sm leading-5 text-slate-600">{item.comment}</p>
                )}
                <p className="mt-3 text-[11px] text-slate-400">
                  {item.userName} · {formatDate(item.date)}
                </p>
              </motion.article>
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
            Feedback ratings will appear here once requesters review resolved work.
          </p>
        )}
      </section>
    </div>
  );
}

function DistributionCard({
  title,
  entries,
  loading,
}: {
  title: string;
  entries: Breakdown[];
  loading: boolean;
}) {
  const max = Math.max(1, ...entries.map((entry) => entry.count));
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <h2 className="font-heading text-base font-bold text-slate-950">{title}</h2>
      {loading && !entries.length ? (
        <p className="mt-6 text-sm text-slate-400">Loading report…</p>
      ) : entries.length ? (
        <div className="mt-5 space-y-4">
          {entries.map((entry, index) => (
            <div key={entry.label}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                <span className="truncate font-semibold text-slate-600">{entry.label}</span>
                <span className="font-bold tabular-nums text-slate-800">{entry.count}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <motion.div
                  animate={{ width: `${(entry.count / max) * 100}%` }}
                  className={`h-full rounded-full ${
                    index % 3 === 0 ? "bg-blue-500" : index % 3 === 1 ? "bg-indigo-400" : "bg-cyan-500"
                  }`}
                  initial={{ width: 0 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-6 text-sm text-slate-400">No records to chart yet.</p>
      )}
    </section>
  );
}

function ComplaintsTab({
  complaints,
  draftFilters,
  filters,
  loading,
  categories,
  locations,
  onApply,
  onClear,
  onChange,
  onOpen,
}: {
  complaints: ReviewComplaint[];
  draftFilters: ComplaintFilters;
  filters: ComplaintFilters;
  loading: boolean;
  categories: string[];
  locations: string[];
  onApply: () => void;
  onClear: () => void;
  onChange: (field: keyof ComplaintFilters, value: string | boolean) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="relative sm:col-span-2 lg:col-span-3">
            <span className="sr-only">Search complaints</span>
            <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              onChange={(event) => onChange("search", event.target.value)}
              placeholder="Search ID, title, description…"
              value={draftFilters.search}
            />
          </label>
          <FilterSelect label="Status" allLabel="All statuses" value={draftFilters.status} options={COMPLAINT_STATUSES} onChange={(value) => onChange("status", value)} />
          <FilterSelect label="Category" allLabel="All categories" value={draftFilters.category} options={categories} onChange={(value) => onChange("category", value)} />
          <FilterSelect label="Location" allLabel="All locations" value={draftFilters.location} options={locations} onChange={(value) => onChange("location", value)} />
          <FilterSelect label="Priority" allLabel="All priorities" value={draftFilters.priority} options={COMPLAINT_PRIORITIES} onChange={(value) => onChange("priority", value)} />
          <label className="text-[11px] font-semibold text-slate-500">
            Date from
            <input
              className="mt-1 block h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-700 outline-none focus:border-blue-500"
              onChange={(event) => onChange("dateFrom", event.target.value)}
              type="date"
              value={draftFilters.dateFrom}
            />
          </label>
          <label className="text-[11px] font-semibold text-slate-500">
            Date to
            <input
              className="mt-1 block h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-700 outline-none focus:border-blue-500"
              onChange={(event) => onChange("dateTo", event.target.value)}
              type="date"
              value={draftFilters.dateTo}
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-600">
            <input
              checked={draftFilters.duplicatesOnly}
              className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              onChange={(event) => onChange("duplicatesOnly", event.target.checked)}
              type="checkbox"
            />
            Duplicates only
          </label>
          <button
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700"
            onClick={onApply}
            type="button"
          >
            <Filter aria-hidden="true" className="size-4" />
            Apply filters
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-semibold text-slate-600">
          {loading ? "Refreshing…" : `${complaints.length} complaint${complaints.length === 1 ? "" : "s"}`}
        </p>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          {(filters.search || filters.status || filters.category || filters.location || filters.priority || filters.dateFrom || filters.dateTo || filters.duplicatesOnly) && (
            <button
              className="min-h-11 text-left text-xs font-bold text-blue-700 hover:text-blue-900 sm:min-h-0"
              onClick={onClear}
              type="button"
            >
              Clear filters
            </button>
          )}
          <ExportCsvButton complaints={complaints} disabled={loading} />
        </div>
      </div>

      {complaints.length ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {complaints.map((complaint) => (
            <AdminComplaintCard complaint={complaint} key={complaint.complaintId} onOpen={onOpen} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ClipboardList}
          title={loading ? "Loading complaint records…" : "No complaints match these filters"}
          description={loading ? "Please wait while the records are refreshed." : "Adjust the filters to broaden your search."}
        />
      )}
    </section>
  );
}

function FilterSelect({
  label,
  allLabel,
  value,
  options,
  onChange,
}: {
  label: string;
  allLabel: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-[11px] font-semibold text-slate-500">
      {label}
      <select
        className="mt-1 block h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700 outline-none focus:border-blue-500"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option value="">{allLabel}</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

function AdminComplaintCard({
  complaint,
  onOpen,
}: {
  complaint: ReviewComplaint;
  onOpen: (id: string) => void;
}) {
  return (
    <motion.article
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      layout
    >
      <button
        className="block w-full text-left"
        onClick={() => onOpen(complaint.complaintId)}
        type="button"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-blue-700">{complaint.complaintId}</p>
            <h2 className="mt-1.5 break-words font-heading text-lg font-bold text-slate-950">{complaint.title}</h2>
          </div>
          <ArrowRight aria-hidden="true" className="mt-1 size-4 shrink-0 text-slate-400" />
        </div>
        <p className="mt-2 line-clamp-2 break-words text-sm leading-5 text-slate-600">{complaint.description}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <StatusBadge value={complaint.status} />
          <StatusBadge value={complaint.priority} />
          {complaint.isPossibleDuplicate && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-inset ring-rose-200">
              <CircleAlert aria-hidden="true" className="size-3.5" /> Possible duplicate
            </span>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1"><MapPin aria-hidden="true" className="size-3.5" />{complaint.location}{complaint.roomNumber ? ` · ${complaint.roomNumber}` : ""}</span>
          <span className="inline-flex items-center gap-1"><CalendarDays aria-hidden="true" className="size-3.5" />{formatDate(complaint.createdAt)}</span>
          <span>{complaint.category}</span>
        </div>
        <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3 text-xs sm:flex-row sm:items-center sm:justify-between">
          <span className="break-words text-slate-500">
            {complaint.assignedTo ? `Assigned to ${complaint.assignedTo.name}` : "Unassigned"}
          </span>
          <span className="font-bold text-blue-700">Review & assign</span>
        </div>
      </button>
    </motion.article>
  );
}

function DuplicateQueue({
  complaints,
  loading,
  onOpen,
  onReview,
}: {
  complaints: ReviewComplaint[];
  loading: boolean;
  onOpen: (id: string) => void;
  onReview: (id: string, action: "confirm" | "dismiss", note: string) => void;
}) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const flagged = complaints.filter((complaint) => complaint.isPossibleDuplicate);
  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-rose-100 bg-rose-50/70 p-4 text-sm leading-6 text-rose-900">
        Inspect the reported request and its suspected match. Confirming keeps the flag for visibility; dismissing clears it. No request is automatically merged or deleted.
      </div>
      {flagged.length ? flagged.map((complaint) => (
        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6" key={complaint.complaintId}>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <DuplicateSide
              label="Flagged complaint"
              complaint={{
                complaintId: complaint.complaintId,
                title: complaint.title,
                category: complaint.category,
                location: complaint.location,
                status: complaint.status,
              }}
              onOpen={() => onOpen(complaint.complaintId)}
            />
            <DuplicateSide
              label="Suspected matching complaint"
              complaint={complaint.duplicateComplaint ?? null}
              missingId={complaint.duplicateOf}
              onOpen={() => {
                if (complaint.duplicateOf) onOpen(complaint.duplicateOf);
              }}
            />
          </div>
          <label className="mt-5 block text-xs font-semibold text-slate-600">
            Review note
            <input
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              onChange={(event) => setNotes((current) => ({ ...current, [complaint.complaintId]: event.target.value }))}
              placeholder="Record why this was confirmed or dismissed"
              value={notes[complaint.complaintId] ?? ""}
            />
          </label>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
            <button
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
              disabled={!notes[complaint.complaintId]?.trim()}
              onClick={() => onReview(complaint.complaintId, "dismiss", notes[complaint.complaintId].trim())}
              type="button"
            >
              <X aria-hidden="true" className="size-4" />
              Not a duplicate · dismiss flag
            </button>
            <button
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto"
              disabled={!notes[complaint.complaintId]?.trim()}
              onClick={() => onReview(complaint.complaintId, "confirm", notes[complaint.complaintId].trim())}
              type="button"
            >
              <Check aria-hidden="true" className="size-4" />
              Confirm duplicate · keep flag
            </button>
          </div>
        </article>
      )) : (
        <EmptyState
          icon={CircleAlert}
          title={loading ? "Loading duplicate queue…" : "No flagged duplicates"}
          description={loading ? "Checking possible duplicate reports." : "New potential matches will appear here for review."}
        />
      )}
    </section>
  );
}

function DuplicateSide({
  label,
  complaint,
  missingId,
  onOpen,
}: {
  label: string;
  complaint: { complaintId: string; title: string; category: string; location: string; status: ComplaintStatus } | null;
  missingId?: string;
  onOpen: () => void;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{label}</p>
      {complaint ? (
        <>
          <button className="mt-2 text-left" onClick={onOpen} type="button">
            <span className="text-xs font-bold text-blue-700">{complaint.complaintId}</span>
            <span className="mt-1 block break-words font-heading text-base font-bold text-slate-900">{complaint.title}</span>
          </button>
          <p className="mt-2 break-words text-xs text-slate-600">{complaint.category} · {complaint.location}</p>
          <div className="mt-3"><StatusBadge value={complaint.status} /></div>
        </>
      ) : (
        <p className="mt-3 text-sm text-slate-500">
          No matching record found{missingId ? ` for ${missingId}` : ""}.
        </p>
      )}
    </div>
  );
}

function ManagementTab({
  users,
  entries,
  loading,
  onAddUser,
  onUpdateUser,
  onCreateEntry,
  onUpdateEntry,
}: {
  users: AdminUser[];
  entries: CategoryLocation[];
  loading: boolean;
  onAddUser: () => void;
  onUpdateUser: (id: string, patch: Partial<AdminUser>) => void;
  onCreateEntry: (payload: { type: "category"; categoryName: string } | { type: "location"; building: string; roomDetails?: string }) => Promise<void>;
  onUpdateEntry: (entry: CategoryLocation, patch: { categoryName?: string; building?: string; roomDetails?: string; isActive?: boolean }) => void;
}) {
  const [entryError, setEntryError] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newLocation, setNewLocation] = useState("");

  async function submitCategory(event: FormEvent) {
    event.preventDefault();
    if (!newCategory.trim()) return;
    try {
      await onCreateEntry({ type: "category", categoryName: newCategory.trim() });
      setNewCategory("");
      setEntryError("");
    } catch (error) {
      setEntryError(error instanceof Error ? error.message : "Unable to add category.");
    }
  }

  async function submitLocation(event: FormEvent) {
    event.preventDefault();
    if (!newLocation.trim()) return;
    try {
      await onCreateEntry({ type: "location", building: newLocation.trim() });
      setNewLocation("");
      setEntryError("");
    } catch (error) {
      setEntryError(error instanceof Error ? error.message : "Unable to add location.");
    }
  }

  const categories = entries.filter((entry) => entry.type === "category");
  const locations = entries.filter((entry) => entry.type === "location");

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col items-start gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-950">User accounts</h2>
            <p className="mt-1 text-xs text-slate-500">Manage access, roles, and account availability.</p>
          </div>
          <button className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 sm:w-auto" onClick={onAddUser} type="button">
            <Plus aria-hidden="true" className="size-4" /> Add user
          </button>
        </div>
        <div className="w-full max-w-full overflow-x-auto overscroll-x-contain">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr><th className="px-5 py-3 font-bold">User</th><th className="px-5 py-3 font-bold">Role</th><th className="px-5 py-3 font-bold">Account status</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.userId}>
                  <td className="px-5 py-3.5">
                    <p className="break-words font-semibold text-slate-800">{user.name}</p>
                    <p className="mt-0.5 break-all text-xs text-slate-500">{user.email} · {user.userId}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <select
                      aria-label={`Role for ${user.name}`}
                      className="h-9 max-w-60 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
                      onChange={(event) => onUpdateUser(user.userId, { role: event.target.value as UserRole })}
                      value={user.role}
                    >
                      {USER_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                    </select>
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      aria-label={`${user.accountStatus === "Active" ? "Deactivate" : "Activate"} ${user.name}`}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                        user.accountStatus === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                      }`}
                      onClick={() => onUpdateUser(user.userId, {
                        accountStatus: user.accountStatus === "Active" ? "Inactive" : "Active",
                      })}
                      type="button"
                    >
                      {user.accountStatus}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && !users.length && <p className="p-6 text-center text-sm text-slate-500">Loading user accounts…</p>}
          {!loading && !users.length && <p className="p-6 text-center text-sm text-slate-500">No user accounts found.</p>}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-950">Categories & campus locations</h2>
          <p className="mt-1 text-xs text-slate-500">Inactive options are hidden from new complaint forms.</p>
        </div>
        {entryError && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{entryError}</p>}
        <div className="mt-5 grid gap-6 xl:grid-cols-2">
          <div>
            <form className="flex gap-2" onSubmit={(event) => void submitCategory(event)}>
              <input
                className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
                onChange={(event) => setNewCategory(event.target.value)}
                placeholder="Add a complaint category"
                value={newCategory}
              />
              <button className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-3 text-xs font-bold text-white hover:bg-blue-700" type="submit">
                <Plus aria-hidden="true" className="size-4" /> Add
              </button>
            </form>
            <div className="mt-3 space-y-2">
              {categories.map((entry) => (
                <ManagedEntryRow entry={entry} key={entry.id} onUpdate={onUpdateEntry} />
              ))}
            </div>
          </div>
          <div>
            <form className="flex gap-2" onSubmit={(event) => void submitLocation(event)}>
              <input
                className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
                onChange={(event) => setNewLocation(event.target.value)}
                placeholder="Add a campus building or location"
                value={newLocation}
              />
              <button className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-3 text-xs font-bold text-white hover:bg-blue-700" type="submit">
                <Plus aria-hidden="true" className="size-4" /> Add
              </button>
            </form>
            <div className="mt-3 space-y-2">
              {locations.map((entry) => (
                <ManagedEntryRow entry={entry} key={entry.id} onUpdate={onUpdateEntry} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function ManagedEntryRow({
  entry,
  onUpdate,
}: {
  entry: CategoryLocation;
  onUpdate: (entry: CategoryLocation, patch: { categoryName?: string; building?: string; isActive?: boolean }) => void;
}) {
  const currentName = entry.type === "category" ? entry.categoryName ?? "" : entry.building ?? "";
  const [name, setName] = useState(currentName);
  useEffect(() => {
    // Keep the editor in sync after the parent reloads its records.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(currentName);
  }, [currentName]);

  const dirty = name.trim() !== currentName;
  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2">
      {entry.type === "category" ? (
        <FilePlus2 aria-hidden="true" className="ml-1 size-4 shrink-0 text-blue-600" />
      ) : (
        <Building2 aria-hidden="true" className="ml-1 size-4 shrink-0 text-blue-600" />
      )}
      <input
        aria-label={`${entry.type === "category" ? "Category" : "Location"} name`}
        className="h-8 min-w-0 flex-1 bg-transparent px-1 text-sm font-medium text-slate-700 outline-none"
        onChange={(event) => setName(event.target.value)}
        value={name}
      />
      {dirty && (
        <button
          className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-blue-700"
          onClick={() => onUpdate(
            entry,
            entry.type === "category" ? { categoryName: name.trim() } : { building: name.trim() },
          )}
          type="button"
        >
          Save
        </button>
      )}
      <button
        aria-label={`${entry.isActive ? "Deactivate" : "Activate"} ${currentName}`}
        className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold ${
          entry.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-600"
        }`}
        onClick={() => onUpdate(entry, { isActive: !entry.isActive })}
        type="button"
      >
        {entry.isActive ? "Active" : "Inactive"}
      </button>
    </div>
  );
}

function ReviewModal({
  complaint,
  loading,
  staff,
  error,
  onClose,
  onAssign,
  onCloseTicket,
}: {
  complaint: ComplaintDetails | null;
  loading: boolean;
  staff: DashboardData["staff"];
  error: string;
  onClose: () => void;
  onAssign: (payload: { priority: ComplaintPriority; assignedTo: string; note: string }) => Promise<boolean>;
  onCloseTicket: (note: string) => Promise<boolean>;
}) {
  const [priority, setPriority] = useState<ComplaintPriority>("Medium");
  const [assignedTo, setAssignedTo] = useState("");
  const [note, setNote] = useState("");
  const [closeNote, setCloseNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (complaint) {
      // Prefill the assignment controls from the latest complaint record.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPriority(complaint.priority);
      setAssignedTo(complaint.assignedTo?.userId ?? "");
      setNote("");
    }
  }, [complaint]);

  async function submitAssignment(event: FormEvent) {
    event.preventDefault();
    if (!complaint || !assignedTo || !note.trim()) return;
    setBusy(true);
    const saved = await onAssign({ priority, assignedTo, note: note.trim() });
    if (!saved) setBusy(false);
  }

  async function closeTicket() {
    setBusy(true);
    const saved = await onCloseTicket(closeNote);
    if (!saved) setBusy(false);
  }

  return (
    <motion.div
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-sm sm:p-5"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.section
        animate={{ y: 0, opacity: 1 }}
        className="max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl sm:w-full"
        exit={{ y: 20, opacity: 0 }}
        initial={{ y: 20, opacity: 0 }}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white/95 px-4 py-4 backdrop-blur sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-blue-700">Complaint triage</p>
            <h2 className="mt-1 break-words font-heading text-xl font-bold text-slate-950">
              {complaint?.complaintId ?? (loading ? "Loading complaint…" : "Complaint details")}
            </h2>
          </div>
          <button aria-label="Close complaint details" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" onClick={onClose} type="button">
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        {error && <p className="mx-4 mt-4 break-words rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-6" role="alert">{error}</p>}
        {loading || !complaint ? (
          <p className="p-6 text-center text-sm text-slate-500 sm:p-10">Loading full complaint details…</p>
        ) : (
          <div className="space-y-5 p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="break-words font-heading text-xl font-bold text-slate-950">{complaint.title}</h3>
                <p className="mt-1 break-words text-sm text-slate-500">{complaint.category} · {complaint.location}{complaint.roomNumber ? ` · ${complaint.roomNumber}` : ""}</p>
              </div>
              <div className="flex gap-2"><StatusBadge value={complaint.status} /><StatusBadge value={complaint.priority} /></div>
            </div>
            <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{complaint.description}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <p className="rounded-xl border border-slate-100 p-3 text-xs text-slate-600">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Reported by</span>
                <span className="mt-1 block font-semibold text-slate-800">{complaint.createdBy.name}</span>
              </p>
              <p className="rounded-xl border border-slate-100 p-3 text-xs text-slate-600">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Assigned staff</span>
                <span className="mt-1 block font-semibold text-slate-800">{complaint.assignedTo?.name ?? "Unassigned"}</span>
              </p>
            </div>
            {complaint.image && (
              <ImageLightbox
                alt={`Attachment for ${complaint.complaintId}`}
                className="block w-full overflow-hidden rounded-xl border border-slate-200"
                src={complaint.image}
              >
                <Image alt={`Attachment for ${complaint.complaintId}`} className="max-h-72 w-full object-contain" height={576} src={complaint.image} unoptimized width={1000} />
              </ImageLightbox>
            )}
            <div className="rounded-xl border border-slate-200 p-4">
              <h3 className="font-heading text-sm font-bold text-slate-900">Status history</h3>
              <ol className="mt-3 space-y-4">
                {complaint.statusHistory.map((item, index) => (
                  <li className="flex gap-3" key={`${item.date}-${index}`}>
                    <span className="mt-1 size-2 shrink-0 rounded-full bg-blue-500 ring-4 ring-blue-50" />
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-slate-800">
                        {item.oldStatus === "None" ? item.newStatus : `${item.oldStatus} → ${item.newStatus}`}
                      </span>
                      <span className="mt-1 block break-words text-xs leading-5 text-slate-600">{item.note}</span>
                      <span className="mt-1 block text-[10px] text-slate-400">{item.changedBy?.name ?? "CampusCare"} · {formatDate(item.date)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <form className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 sm:p-5" onSubmit={(event) => void submitAssignment(event)}>
              <div className="flex items-center gap-2">
                <ShieldCheck aria-hidden="true" className="size-4 text-blue-700" />
                <h3 className="font-heading text-sm font-bold text-slate-900">Review & assign</h3>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-slate-600">
                  Priority
                  <select className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500" onChange={(event) => setPriority(event.target.value as ComplaintPriority)} value={priority}>
                    {COMPLAINT_PRIORITIES.map((value) => <option key={value} value={value}>{value}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-600">
                  Maintenance staff
                  <select className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500" onChange={(event) => setAssignedTo(event.target.value)} required value={assignedTo}>
                    <option value="">Choose active staff</option>
                    {staff.map((person) => <option key={person.userId} value={person.userId}>{person.name} · {person.email}</option>)}
                  </select>
                </label>
              </div>
              <label className="mt-3 block text-xs font-semibold text-slate-600">
                Assignment note
                <textarea className="mt-1.5 min-h-20 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-blue-500" maxLength={1000} onChange={(event) => setNote(event.target.value)} placeholder="Add context for the assigned team" required value={note} />
              </label>
              <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                {complaint.status === "Resolved" && (
                  <button
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 text-sm font-bold text-emerald-700 hover:bg-emerald-50 sm:w-auto"
                    disabled={busy}
                    onClick={() => void closeTicket()}
                    type="button"
                  >
                    {busy ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin"
                      />
                    ) : (
                      <Check aria-hidden="true" className="size-4" />
                    )}
                    {busy ? "Closing…" : "Close ticket"}
                  </button>
                )}
                <button className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto" disabled={busy || !assignedTo || !note.trim()} type="submit">
                  {busy ? (
                    <>
                      Saving…
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin"
                      />
                    </>
                  ) : (
                    <>
                      Save assignment
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </>
                  )}
                </button>
              </div>
              {complaint.status === "Resolved" && (
                <label className="mt-3 block text-xs font-semibold text-slate-600">
                  Optional close note
                  <input className="mt-1.5 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-blue-500" onChange={(event) => setCloseNote(event.target.value)} value={closeNote} />
                </label>
              )}
            </form>
          </div>
        )}
      </motion.section>
    </motion.div>
  );
}

function CreateUserModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const showToast = useToast();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "Student / Faculty / Staff" as UserRole,
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      await readResponse(response);
      await onCreated();
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Unable to create user.";
      setError(message);
      showToast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div animate={{ opacity: 1 }} className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-sm sm:p-5" exit={{ opacity: 0 }} initial={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <motion.form animate={{ y: 0, opacity: 1 }} className="max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-2xl overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl sm:w-full sm:p-6" exit={{ y: 16, opacity: 0 }} initial={{ y: 16, opacity: 0 }} onSubmit={(event) => void submit(event)}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Account management</p>
            <h2 className="mt-2 font-heading text-xl font-bold text-slate-950">Add user</h2>
          </div>
          <button aria-label="Close add user form" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={onClose} type="button"><X aria-hidden="true" className="size-5" /></button>
        </div>
        {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{error}</p>}
        <div className="mt-5 space-y-3">
          <InputField label="Full name" value={form.name} onChange={(name) => setForm((current) => ({ ...current, name }))} required />
          <InputField label="University email" value={form.email} onChange={(email) => setForm((current) => ({ ...current, email }))} required type="email" />
          <InputField autoComplete="new-password" label="Temporary password" value={form.password} onChange={(password) => setForm((current) => ({ ...current, password }))} required type="password" />
          <label className="block text-xs font-semibold text-slate-600">Role
            <select className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-blue-500" onChange={(event) => setForm((current) => ({ ...current, role: event.target.value as UserRole }))} value={form.role}>
              {USER_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
          </label>
        </div>
        <button className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50" disabled={busy} type="submit">
          {busy ? "Creating account…" : "Create user account"} <ArrowRight aria-hidden="true" className="size-4" />
        </button>
      </motion.form>
    </motion.div>
  );
}

function InputField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className="block text-xs font-semibold text-slate-600">{label}
      <input autoComplete={autoComplete} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-500" onChange={(event) => onChange(event.target.value)} required={required} type={type} value={value} />
    </label>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof ClipboardList;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Icon aria-hidden="true" className="size-5" />
      </span>
      <h2 className="mt-4 font-heading text-lg font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}
