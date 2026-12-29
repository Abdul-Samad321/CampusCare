import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  ClipboardList,
  GraduationCap,
  LifeBuoy,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  AnimatedCounter,
  FadeInCard,
  StatusBadge,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui";

const portals = [
  {
    title: "Student & faculty",
    description: "Report an issue and follow every update in one place.",
    icon: GraduationCap,
    href: "/login?role=student",
    accent: "bg-blue-50 text-blue-700",
  },
  {
    title: "Maintenance staff",
    description: "See assigned work, add updates, and close the loop.",
    icon: Wrench,
    href: "/login?role=staff",
    accent: "bg-violet-50 text-violet-700",
  },
  {
    title: "Administrator",
    description: "Coordinate teams and keep campus operations on track.",
    icon: ShieldCheck,
    href: "/login?role=admin",
    accent: "bg-emerald-50 text-emerald-700",
  },
];

const recentRequests = [
  {
    title: "Lecture hall projector not working",
    location: "Science building · Room 204",
    status: "In Progress" as const,
    initials: "JD",
    color: "bg-blue-100 text-blue-700",
  },
  {
    title: "Water leak near the west entrance",
    location: "Student center · Ground floor",
    status: "Assigned" as const,
    initials: "MK",
    color: "bg-violet-100 text-violet-700",
  },
  {
    title: "Library study area lighting",
    location: "Main library · Level 2",
    status: "Resolved" as const,
    initials: "AL",
    color: "bg-emerald-100 text-emerald-700",
  },
];

export default function Home() {
  return (
    <main className="overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[680px] bg-[radial-gradient(ellipse_at_top,_#dbeafe_0%,_#f8fafc_54%,_transparent_78%)]" />

      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-10">
        <Link className="flex items-center gap-2.5" href="/" aria-label="CampusCare home">
          <span className="flex size-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
            <Building2 aria-hidden="true" className="size-5" />
          </span>
          <span className="font-heading text-lg font-bold tracking-tight text-slate-900">
            Campus<span className="text-blue-600">Care</span>
          </span>
        </Link>
        <nav className="flex items-center gap-3">
          <a
            className="hidden text-sm font-medium text-slate-600 transition hover:text-slate-950 sm:inline-flex"
            href="#portals"
          >
            Explore portals
          </a>
          <Link
            className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            href="/login"
          >
            Sign in
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:px-10 lg:pb-28 lg:pt-20">
        <FadeInCard className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/75 px-3.5 py-2 text-xs font-semibold text-blue-800 shadow-sm">
            <Sparkles aria-hidden="true" className="size-3.5" />
            A brighter way to care for campus
          </div>
          <h1 className="font-heading max-w-2xl break-words text-4xl font-bold leading-[1.08] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-[4.25rem]">
            Better spaces
            <br />
            start with being{" "}
            <span className="relative inline-block text-blue-600">
              heard.
              <span className="absolute -bottom-1 left-0 -z-10 h-3 w-full rounded-full bg-blue-100" />
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
            One simple place to report campus issues, coordinate the right
            teams, and keep everyone in the loop—from first report to final
            fix.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
              href="/login"
            >
              Sign in to portal
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <a
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/70 px-5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-white sm:w-auto"
              href="#how-it-works"
            >
              <LifeBuoy aria-hidden="true" className="size-4 text-slate-500" />
              How CampusCare works
            </a>
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-2">
              <Check aria-hidden="true" className="size-4 text-emerald-600" />
              Clear status updates
            </span>
            <span className="inline-flex items-center gap-2">
              <Check aria-hidden="true" className="size-4 text-emerald-600" />
              One connected campus
            </span>
          </div>
        </FadeInCard>

        <FadeInCard className="relative mx-auto w-full max-w-xl" delay={0.12}>
          <div className="absolute -left-8 top-16 size-28 rounded-full bg-sky-200/50 blur-3xl" />
          <div className="absolute -right-5 bottom-4 size-36 rounded-full bg-indigo-200/60 blur-3xl" />
          <div className="glass-panel relative rounded-[1.75rem] p-3 sm:p-5">
            <div className="rounded-[1.25rem] border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <span className="size-2 rounded-full bg-emerald-500" />
                    CAMPUS OVERVIEW
                  </div>
                  <h2 className="font-heading mt-2 text-lg font-bold tracking-tight text-slate-900">
                    Requests at a glance
                  </h2>
                </div>
                <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-500">
                  This week
                </span>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-blue-50/80 p-3">
                  <p className="text-xs font-medium text-slate-500">Open</p>
                  <AnimatedCounter
                    className="font-heading mt-1 block text-2xl font-bold text-slate-900"
                    value={24}
                  />
                </div>
                <div className="rounded-xl bg-amber-50/80 p-3">
                  <p className="text-xs font-medium text-slate-500">In progress</p>
                  <AnimatedCounter
                    className="font-heading mt-1 block text-2xl font-bold text-slate-900"
                    value={12}
                  />
                </div>
                <div className="rounded-xl bg-emerald-50/80 p-3">
                  <p className="text-xs font-medium text-slate-500">Resolved</p>
                  <AnimatedCounter
                    className="font-heading mt-1 block text-2xl font-bold text-slate-900"
                    value={86}
                    suffix="%"
                  />
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {recentRequests.map((request) => (
                  <div
                    className="flex items-center gap-3"
                    key={request.title}
                  >
                    <span
                      className={`flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${request.color}`}
                    >
                      {request.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">
                        {request.title}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-slate-500">
                        {request.location}
                      </p>
                    </div>
                    <StatusBadge value={request.status} />
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">
                <ClipboardList aria-hidden="true" className="size-4" />
                Every request has a team, a timeline, and a next step.
              </div>
            </div>
          </div>
          <div className="glass-card absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-2xl px-4 py-3 sm:flex">
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Check aria-hidden="true" className="size-5" />
            </span>
            <span>
              <span className="block text-xs font-bold text-slate-900">
                Issue resolved
              </span>
              <span className="mt-0.5 block text-[11px] text-slate-500">
                Feedback loop complete
              </span>
            </span>
          </div>
        </FadeInCard>
      </section>

      <section
        className="border-y border-slate-200/70 bg-white/55"
        id="portals"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
              One campus, working together
            </p>
            <h2 className="font-heading mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              The right portal for every role
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
              A shared view of campus care, with the tools each community
              member needs.
            </p>
          </div>

          <StaggerContainer className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {portals.map(({ title, description, icon: Icon, href, accent }) => (
              <StaggerItem key={title}>
                <Link
                  className="group block h-full rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.3)] transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  href={href}
                >
                  <span
                    className={`flex size-11 items-center justify-center rounded-xl ${accent}`}
                  >
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="mt-5 flex items-center justify-between gap-3">
                    <h3 className="font-heading text-base font-bold text-slate-900">
                      {title}
                    </h3>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-4 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-600"
                    />
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {description}
                  </p>
                </Link>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      <section
        className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-10 lg:py-20"
        id="how-it-works"
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
            Less chasing. More care.
          </p>
          <h2 className="font-heading mt-3 max-w-md text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Campus issues, handled with clarity.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-7 text-slate-600">
            From a flickering light to a facilities request, CampusCare gives
            every report a clear path forward and every person a voice in the
            process.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              number: "01",
              title: "Report",
              body: "Share the issue and where it needs attention.",
            },
            {
              number: "02",
              title: "Coordinate",
              body: "The right team receives the details and takes ownership.",
            },
            {
              number: "03",
              title: "Resolve",
              body: "Follow progress through to a thoughtful close.",
            },
          ].map((step) => (
            <div
              className="rounded-2xl border border-slate-200/80 bg-white/70 p-5"
              key={step.number}
            >
              <span className="font-heading text-xs font-bold tracking-wider text-blue-600">
                {step.number}
              </span>
              <h3 className="font-heading mt-6 text-base font-bold text-slate-900">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200/70 bg-white/60">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <span className="font-heading font-bold text-slate-700">
            CampusCare
          </span>
          <span>Built for a campus that works better, together.</span>
          <Link
            className="font-semibold text-blue-700 transition hover:text-blue-800"
            href="/login"
          >
            Sign in to portal <span aria-hidden="true">→</span>
          </Link>
        </div>
      </footer>
    </main>
  );
}
