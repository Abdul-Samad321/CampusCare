"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  Users,
  Wrench,
  X,
  CircleAlert,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { SessionUser, UserRole } from "@/types";
import { formatCampusDateTime } from "@/lib/format-date";
import { useToast } from "@/components/ui/ToastProvider";

type NavigationItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
};

type NotificationItem = {
  notificationId: string;
  complaintId: string;
  message: string;
  readStatus: boolean;
  date: string;
};

const navigation: Record<UserRole, NavigationItem[]> = {
  "Student / Faculty / Staff": [
    { label: "My Complaints", href: "/complaints", icon: ClipboardList },
    { label: "New Complaint", href: "/complaints/new", icon: FilePlus2 },
  ],
  Administrator: [
    { label: "Dashboard & Reports", href: "/admin?tab=reports", icon: LayoutDashboard },
    { label: "All Complaints", href: "/admin?tab=complaints", icon: ClipboardList },
    { label: "Duplicate Queue", href: "/admin?tab=duplicates", icon: CircleAlert },
    { label: "Users & Categories", href: "/admin?tab=manage", icon: Users },
  ],
  "Maintenance Staff": [
    { label: "Assigned Tasks", href: "/staff", icon: Wrench },
  ],
};

function formatNotificationDate(value: string): string {
  return formatCampusDateTime(value);
}

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  const showToast = useToast();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationError, setNotificationError] = useState("");
  const [signOutError, setSignOutError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const notificationRefreshInProgress = useRef(false);

  useEffect(() => {
    // Keep route and query-tab navigation from leaving the mobile drawer open.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobileOpen(false);
  }, [routeKey]);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
    };
  }, [mobileOpen]);

  const loadNotifications = useCallback(async (manual = false) => {
    if (notificationRefreshInProgress.current) return false;
    notificationRefreshInProgress.current = true;
    setNotificationsLoading(true);
    try {
      const response = await fetch(`/api/notifications?_t=${Date.now()}`, {
        cache: "no-store",
      });
      const result = (await response.json()) as {
        error?: string;
        notifications?: NotificationItem[];
        unreadCount?: number;
      };

      if (!response.ok || !result.notifications) {
        const message =
          result.error ?? "Notifications are temporarily unavailable.";
        setNotificationError(
          message,
        );
        if (manual) showToast(message, "error");
        return false;
      }

      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount ?? 0);
      setNotificationError("");
      if (manual) showToast("Data refreshed");
      return true;
    } catch {
      const message = "Unable to load notifications. Check your connection.";
      setNotificationError(message);
      if (manual) showToast(message, "error");
      return false;
    } finally {
      notificationRefreshInProgress.current = false;
      setNotificationsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    // The effect synchronizes the notification feed with the API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadNotifications();
    const refreshInterval = window.setInterval(
      () => void loadNotifications(),
      60_000,
    );
    return () => window.clearInterval(refreshInterval);
  }, [loadNotifications]);

  async function updateNotifications(
    payload: { action: "read"; notificationId: string } | { action: "read-all" },
  ) {
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        error?: string;
        notifications?: NotificationItem[];
        unreadCount?: number;
      };

      if (!response.ok || !result.notifications) {
        const message = result.error ?? "Unable to update notifications.";
        setNotificationError(
          message,
        );
        showToast(message, "error");
        return false;
      }

      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount ?? 0);
      setNotificationError("");
      if (payload.action === "read-all") {
        showToast("Notifications marked as read.");
      }
      return true;
    } catch {
      const message = "Unable to update notifications. Please retry.";
      setNotificationError(message);
      showToast(message, "error");
      return false;
    }
  }

  async function openNotification(notification: NotificationItem) {
    if (!notification.readStatus) {
      await updateNotifications({
        action: "read",
        notificationId: notification.notificationId,
      });
    }

    setNotificationsOpen(false);
    router.push(`/complaints/${encodeURIComponent(notification.complaintId)}`);
  }

  async function signOut() {
    setIsSigningOut(true);
    setSignOutError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        const message = "Unable to sign out. Please retry.";
        setSignOutError(message);
        showToast(message, "error");
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch {
      const message = "Unable to reach CampusCare. Please retry.";
      setSignOutError(message);
      showToast(message, "error");
    } finally {
      setIsSigningOut(false);
    }
  }

  const links = navigation[user.role];
  const activeNavigationItem = links.find((item) => {
    const [path, query] = item.href.split("?");
    const tab = query ? new URLSearchParams(query).get("tab") : null;
    return (
      (pathname === path || pathname.startsWith(`${path}/`)) &&
      (tab
        ? searchParams.get("tab") === tab ||
          (!searchParams.has("tab") && tab === "reports")
        : true)
    );
  });
  const currentPageTitle =
    activeNavigationItem?.label ??
    (pathname.startsWith("/complaints/") ? "Complaint details" : "Workspace");

  function sidebarContent(isMobile = false) {
    return (
      <>
        <div className="flex h-[72px] items-center gap-3 px-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20">
            <ShieldCheck aria-hidden="true" className="size-5" />
          </span>
          {(!collapsed || isMobile) && (
            <span className="font-heading text-lg font-bold tracking-tight text-slate-950">
              Campus<span className="text-blue-600">Care</span>
            </span>
          )}
          {isMobile && (
            <button
              aria-label="Close navigation"
              className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              onClick={() => setMobileOpen(false)}
              type="button"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          )}
        </div>

        <div className="px-3 pt-4">
          {(!collapsed || isMobile) && (
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Workspace
            </p>
          )}
          <nav aria-label="Main navigation" className="space-y-1">
            {links.map(({ label, href, icon: Icon }) => {
              const [path, query] = href.split("?");
              const tab = query ? new URLSearchParams(query).get("tab") : null;
              const active =
                (pathname === path || pathname.startsWith(`${path}/`)) &&
                (tab
                  ? searchParams.get("tab") === tab ||
                    (!searchParams.has("tab") && tab === "reports")
                  : true);

              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${
                    active
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                  }`}
                  href={href}
                  key={href}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed && !isMobile ? label : undefined}
                >
                  <Icon aria-hidden="true" className="size-[18px] shrink-0" />
                  {(!collapsed || isMobile) && <span>{label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-4">
          {user.role === "Student / Faculty / Staff" &&
            (!collapsed || isMobile) && (
            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5">
              <p className="text-xs font-bold text-slate-800">
                Need a hand?
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                Your campus support team is here to help.
              </p>
              <Link
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-800"
                href="/complaints/new"
                onClick={() => setMobileOpen(false)}
              >
                Submit a request <ChevronRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>
          )}
          <button
            aria-label={collapsed && !isMobile ? "Expand sidebar" : "Collapse sidebar"}
            className="mt-3 hidden h-10 w-full items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 lg:flex"
            onClick={() => setCollapsed((current) => !current)}
            type="button"
          >
            {collapsed ? (
              <ChevronRight aria-hidden="true" className="size-4" />
            ) : (
              <>
                <ChevronLeft aria-hidden="true" className="size-4" />
                <span className="ml-1 text-xs font-semibold">Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/80 text-slate-900">
      <motion.aside
        animate={{ width: collapsed ? 84 : 264 }}
        className="fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-slate-200/80 bg-white/90 backdrop-blur-xl lg:flex"
        initial={false}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        {sidebarContent()}
      </motion.aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.button
              aria-label="Close navigation"
              animate={{ opacity: 1 }}
              className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[2px] lg:hidden"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              type="button"
            />
            <motion.aside
              animate={{ x: 0 }}
              className="fixed inset-y-0 left-0 z-50 flex w-[min(86vw,300px)] flex-col border-r border-slate-200 bg-white shadow-2xl lg:hidden"
              exit={{ x: "-100%" }}
              initial={{ x: "-100%" }}
              transition={{ duration: 0.24, ease: "easeOut" }}
            >
              {sidebarContent(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div
        className={`min-h-screen transition-[margin] duration-200 ${
          collapsed ? "lg:ml-[84px]" : "lg:ml-[264px]"
        }`}
      >
        <header className="sticky top-0 z-20 flex h-[72px] min-w-0 items-center justify-between border-b border-slate-200/80 bg-white/85 px-3 backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              aria-label="Open navigation"
              className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
              type="button"
            >
              <Menu aria-hidden="true" className="size-5" />
            </button>
            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
              <span>CampusCare</span>
              <ChevronRight aria-hidden="true" className="size-3.5" />
              <span className="truncate font-semibold text-slate-700">
                {currentPageTitle}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <div className="relative">
              <button
                aria-busy={notificationsLoading}
                aria-expanded={notificationsOpen}
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                className="relative flex size-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
                disabled={notificationsLoading}
                onClick={() => {
                  setNotificationsOpen((open) => !open);
                  if (!notificationsOpen) void loadNotifications(true);
                }}
                type="button"
              >
                {notificationsLoading ? (
                  <RefreshCw
                    aria-hidden="true"
                    className="size-[19px] animate-spin"
                  />
                ) : (
                  <Bell aria-hidden="true" className="size-[19px]" />
                )}
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-4 text-white ring-2 ring-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notificationsOpen && (
                  <motion.div
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="fixed inset-x-3 top-16 z-50 w-auto max-w-[calc(100vw-1.5rem)] origin-top-right rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/10 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                  >
                    <div className="flex items-center justify-between px-3 py-2">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900">
                          Notifications
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {unreadCount} unread
                        </p>
                      </div>
                      <button
                        className="rounded-lg px-2 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-400"
                        disabled={unreadCount === 0}
                        onClick={() => void updateNotifications({ action: "read-all" })}
                        type="button"
                      >
                        Mark all read
                      </button>
                    </div>

                    {notificationError && (
                      <p className="mx-2 my-1 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
                        {notificationError}
                      </p>
                    )}
                    <div className="max-h-[min(60vh,420px)] overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-3 py-8 text-center text-sm text-slate-500">
                          You&apos;re all caught up.
                        </p>
                      ) : (
                        notifications.map((notification) => (
                          <button
                            className={`flex w-full gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-slate-50 ${
                              notification.readStatus ? "" : "bg-blue-50/60"
                            }`}
                            key={notification.notificationId}
                            onClick={() => void openNotification(notification)}
                            type="button"
                          >
                            <span
                              className={`mt-1.5 size-2 shrink-0 rounded-full ${
                                notification.readStatus
                                  ? "bg-slate-300"
                                  : "bg-blue-600"
                              }`}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs leading-5 text-slate-700">
                                {notification.message}
                              </span>
                              <span className="mt-1 block text-[10px] text-slate-400">
                                {formatNotificationDate(notification.date)}
                              </span>
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <span className="hidden h-8 w-px bg-slate-200 sm:block" />
            <div className="hidden min-w-0 max-w-24 text-right sm:block sm:max-w-40">
              <p className="break-words text-[11px] font-bold text-slate-800 sm:text-xs">
                {user.name}
              </p>
              <p className="mt-0.5 break-words text-[9px] font-medium text-slate-500 sm:text-[10px]">
                {user.role}
              </p>
            </div>
            <span
              aria-label={user.name}
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-800"
            >
              {user.name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join("")}
            </span>
            <button
              aria-label="Sign out"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
              disabled={isSigningOut}
              onClick={() => void signOut()}
              type="button"
            >
              <LogOut aria-hidden="true" className="size-[17px]" />
            </button>
          </div>
        </header>

        {signOutError && (
          <div className="mx-4 mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-7" role="alert">
            {signOutError}
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-7 sm:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}
