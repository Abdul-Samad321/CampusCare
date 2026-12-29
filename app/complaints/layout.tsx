import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/AppShell";
import { requireAuth } from "@/modules/auth/auth.service";

export default function ComplaintsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<ComplaintsLoading />}>
      <AuthenticatedComplaintsLayout>{children}</AuthenticatedComplaintsLayout>
    </Suspense>
  );
}

async function AuthenticatedComplaintsLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const user = await requireAuth();

  return <AppShell user={user}>{children}</AppShell>;
}

function ComplaintsLoading() {
  return (
    <main
      aria-busy="true"
      className="flex min-h-screen items-center justify-center bg-slate-50 px-6"
    >
      <p className="font-heading text-sm font-semibold text-slate-500">
        Preparing your campus workspace…
      </p>
    </main>
  );
}
