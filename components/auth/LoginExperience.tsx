"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  GraduationCap,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { loginSchema } from "@/lib/validators";
import type { DemoAccount } from "@/lib/demo-credentials";

const demoIcons = {
  student: GraduationCap,
  administrator: ShieldCheck,
  staff: Wrench,
} as const;

type LoginExperienceProps = {
  demoAccounts: readonly DemoAccount[];
};

export function LoginExperience({ demoAccounts }: LoginExperienceProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [demoStatus, setDemoStatus] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [loginError, setLoginError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState("");
  const [seedError, setSeedError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError("");

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: typeof fieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          (field === "email" || field === "password") &&
          !nextErrors[field]
        ) {
          nextErrors[field] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSigningIn(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = (await response.json()) as {
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok || !result.redirectTo) {
        setLoginError(result.error ?? "Unable to sign in. Please try again.");
        return;
      }

      router.replace(result.redirectTo);
      router.refresh();
    } catch {
      setLoginError("Unable to reach CampusCare. Check your connection and retry.");
    } finally {
      setIsSigningIn(false);
    }
  }

  async function handleSeedData() {
    setIsSeeding(true);
    setSeedMessage("");
    setSeedError("");

    try {
      const response = await fetch("/api/seed", { method: "POST" });
      const result = (await response.json()) as {
        error?: string;
        counts?: { users: number; complaints: number };
      };

      if (!response.ok || !result.counts) {
        setSeedError(result.error ?? "Unable to prepare demo data.");
        return;
      }

      setSeedMessage(
        `Demo data is ready: ${result.counts.users} users and ${result.counts.complaints} sample complaints.`,
      );
    } catch {
      setSeedError("Unable to reach the demo data service. Please retry.");
    } finally {
      setIsSeeding(false);
    }
  }

  function fillDemo(account: DemoAccount) {
    setEmail(account.email);
    setPassword(account.password);
    setDemoStatus(
      `Ready: ${account.name} (${account.role}) - tap Sign in securely`,
    );
    setFieldErrors({});
    setLoginError("");

    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });

      const scrollTargets = [
        document.querySelector<HTMLElement>("main"),
        document.documentElement,
        document.body,
      ];
      const scrolledElement = scrollTargets.find(
        (element) => element && element.scrollTop > 0,
      );
      scrolledElement?.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  return (
    <main className="relative flex min-h-screen w-full max-w-full items-center justify-center overflow-hidden overflow-x-hidden px-4 py-8 sm:px-8 sm:py-10">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] bg-[radial-gradient(ellipse_at_top,_#dbeafe_0%,_#f8fafc_58%,_transparent_82%)]" />
      <div className="pointer-events-none absolute -left-28 top-1/3 -z-10 size-72 rounded-full bg-indigo-100/50 blur-3xl" />
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-6 lg:grid-cols-2">
        <motion.section
          className="glass-panel rounded-3xl p-6 sm:p-9"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <Link
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
            href="/"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to CampusCare
          </Link>

          <div className="mt-8 flex size-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
            <Building2 aria-hidden="true" className="size-6" />
          </div>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
            Welcome back
          </p>
          <h1 className="font-heading mt-2 text-3xl font-bold tracking-tight text-slate-950">
            Sign in to your portal
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Use your university account to manage campus care requests.
          </p>

          <form
            className="mt-7 space-y-4"
            onSubmit={handleSubmit}
            noValidate
          >
            <div>
              <label
                className="mb-1.5 block text-sm font-semibold text-slate-700"
                htmlFor="email"
              >
                University email
              </label>
              <input
                autoComplete="username"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                id="email"
                name="email"
                onChange={(event) => {
                  setEmail(event.target.value);
                  setDemoStatus("");
                  setFieldErrors((current) => ({ ...current, email: undefined }));
                }}
                placeholder="you@campuscare.edu.pk"
                type="email"
                value={email}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
              />
              {fieldErrors.email ? (
                <p className="mt-1.5 text-xs font-medium text-rose-700" id="email-error">
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>

            <div>
              <label
                className="mb-1.5 block text-sm font-semibold text-slate-700"
                htmlFor="password"
              >
                Password
              </label>
              <input
                autoComplete="current-password"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                id="password"
                name="password"
                onChange={(event) => {
                  setPassword(event.target.value);
                  setDemoStatus("");
                  setFieldErrors((current) => ({
                    ...current,
                    password: undefined,
                  }));
                }}
                placeholder="Enter your password"
                type="password"
                value={password}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? "password-error" : undefined
                }
              />
              {fieldErrors.password ? (
                <p
                  className="mt-1.5 text-xs font-medium text-rose-700"
                  id="password-error"
                >
                  {fieldErrors.password}
                </p>
              ) : null}
            </div>

            <AnimatePresence initial={false}>
              {loginError ? (
                <motion.p
                  animate={{ opacity: 1, height: "auto" }}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
                  exit={{ opacity: 0, height: 0 }}
                  initial={{ opacity: 0, height: 0 }}
                  role="alert"
                >
                  {loginError}
                </motion.p>
              ) : null}
            </AnimatePresence>

            {demoStatus ? (
              <p
                aria-live="polite"
                className="rounded-lg border border-blue-100 bg-blue-50 px-3.5 py-2.5 text-xs font-medium text-blue-800"
                role="status"
              >
                {demoStatus}
              </p>
            ) : null}

            <button
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={isSigningIn}
              type="submit"
            >
              {isSigningIn ? (
                <>
                  <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in securely
                  <ArrowRight aria-hidden="true" className="size-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-xs leading-5 text-slate-500">
            Need access? Contact your university administrator.
          </p>
        </motion.section>

        <motion.aside
          className="rounded-3xl border border-slate-200/80 bg-white/65 p-6 shadow-[0_24px_80px_-36px_rgba(15,23,42,0.24)] backdrop-blur-xl sm:p-8"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.12, ease: "easeOut" }}
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.17em] text-blue-700">
            <Sparkles aria-hidden="true" className="size-4" />
            CampusCare access
          </div>
          <h2 className="font-heading mt-3 text-2xl font-bold tracking-tight text-slate-950">
            A better campus starts with you.
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Choose a demo account to fill the sign-in form, or sign in with your
            university credentials.
          </p>

          {demoAccounts.length > 0 ? (
            <div className="mt-7">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800">
                  Quick demo access
                </h3>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  Demo access
                </span>
              </div>
              <div className="space-y-2.5">
                {demoAccounts.map((account) => {
                  const kind =
                    account.role === "Administrator"
                      ? "administrator"
                      : account.role === "Maintenance Staff"
                        ? "staff"
                        : "student";
                  const Icon = demoIcons[kind];

                  return (
                    <button
                      className="group flex min-h-11 w-full items-center gap-3 rounded-2xl border border-slate-200/90 bg-white/85 p-3.5 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md hover:shadow-blue-950/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                      key={account.email}
                      onClick={() => fillDemo(account)}
                      type="button"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition group-hover:bg-blue-50 group-hover:text-blue-700">
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-slate-800">
                          {account.role === "Student / Faculty / Staff"
                            ? account.email.startsWith("faculty")
                              ? "Faculty"
                              : "Student"
                            : account.role}
                        </span>
                        <span className="mt-0.5 block break-all text-xs text-slate-500">
                          {account.email}
                        </span>
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600"
                      />
                    </button>
                  );
                })}
              </div>

              <button
                className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSeeding}
                onClick={handleSeedData}
                type="button"
              >
                {isSeeding ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                ) : (
                  <CheckCircle2 aria-hidden="true" className="size-4" />
                )}
                {isSeeding ? "Preparing demo data…" : "Seed / Reset Demo Data"}
              </button>
              {seedMessage ? (
                <p className="mt-2 text-xs leading-5 text-emerald-700" role="status">
                  {seedMessage}
                </p>
              ) : null}
              {seedError ? (
                <p className="mt-2 text-xs leading-5 text-rose-700" role="alert">
                  {seedError}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="mt-7 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
              <p className="text-sm font-semibold text-blue-950">
                University sign-in
              </p>
              <p className="mt-1 text-sm leading-6 text-blue-900/75">
                Demo access is not configured for this deployment.
              </p>
            </div>
          )}

          <div className="mt-7 flex items-start gap-3 border-t border-slate-200/80 pt-5">
            <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-emerald-600"
            />
            <p className="text-xs leading-5 text-slate-500">
              Your session is protected with an HTTP-only secure cookie. Your
              password is never stored in the browser.
            </p>
          </div>
        </motion.aside>
      </div>
    </main>
  );
}
