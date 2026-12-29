import { Suspense } from "react";
import { ComplaintDashboard } from "@/components/complaints/ComplaintDashboard";
import { PortalLoading } from "@/components/layout/PortalLoading";
import { requireRole } from "@/modules/auth/auth.service";
import { getComplaintsForUser } from "@/modules/complaint/complaint.service";

export default function MyComplaintsPage() {
  return (
    <Suspense fallback={<PortalLoading label="Loading your complaints…" />}>
      <MyComplaintsContent />
    </Suspense>
  );
}

async function MyComplaintsContent() {
  const user = await requireRole("Student / Faculty / Staff");
  const complaints = await getComplaintsForUser(user.userId);

  return <ComplaintDashboard complaints={complaints} />;
}
