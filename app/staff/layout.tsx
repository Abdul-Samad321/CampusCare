import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/AppShell";
import { PortalLoading } from "@/components/layout/PortalLoading";
import { requireRole } from "@/modules/auth/auth.service";

export default function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<PortalLoading label="Preparing maintenance workspace…" />}>
      <AuthenticatedStaffLayout>{children}</AuthenticatedStaffLayout>
    </Suspense>
  );
}

async function AuthenticatedStaffLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const user = await requireRole("Maintenance Staff");
  return <AppShell user={user}>{children}</AppShell>;
}
