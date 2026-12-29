import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/AppShell";
import { PortalLoading } from "@/components/layout/PortalLoading";
import { requireRole } from "@/modules/auth/auth.service";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<PortalLoading label="Preparing administrator portal…" />}>
      <AuthenticatedAdminLayout>{children}</AuthenticatedAdminLayout>
    </Suspense>
  );
}

async function AuthenticatedAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const user = await requireRole("Administrator");
  return <AppShell user={user}>{children}</AppShell>;
}
