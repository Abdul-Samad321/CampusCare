import {
  ArrowDown,
  BadgeCheck,
  CircleDot,
  Clock3,
  Minus,
  TriangleAlert,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { ComplaintPriority, ComplaintStatus } from "@/types";

export type { ComplaintPriority, ComplaintStatus } from "@/types";

type BadgeConfig = {
  icon: LucideIcon;
  label: string;
  className: string;
};

const badgeConfig: Record<ComplaintStatus | ComplaintPriority, BadgeConfig> = {
  Submitted: {
    icon: CircleDot,
    label: "Submitted",
    className: "bg-slate-100 text-slate-700 ring-slate-200",
  },
  Assigned: {
    icon: CircleDot,
    label: "Assigned",
    className: "bg-blue-50 text-blue-700 ring-blue-200",
  },
  "In Progress": {
    icon: Clock3,
    label: "In Progress",
    className: "bg-amber-50 text-amber-700 ring-amber-200",
  },
  Resolved: {
    icon: BadgeCheck,
    label: "Resolved",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  Closed: {
    icon: XCircle,
    label: "Closed",
    className: "bg-slate-100 text-slate-600 ring-slate-200",
  },
  Low: {
    icon: ArrowDown,
    label: "Low",
    className: "bg-slate-100 text-slate-600 ring-slate-200",
  },
  Medium: {
    icon: Minus,
    label: "Medium",
    className: "bg-orange-50 text-orange-700 ring-orange-200",
  },
  Urgent: {
    icon: TriangleAlert,
    label: "Urgent",
    className: "bg-rose-50 text-rose-700 ring-rose-200",
  },
};

export function StatusBadge({
  value,
}: {
  value: ComplaintStatus | ComplaintPriority;
}) {
  const { icon: Icon, label, className } = badgeConfig[value];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${className}`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {label}
    </span>
  );
}
