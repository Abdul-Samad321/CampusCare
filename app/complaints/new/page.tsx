import { Suspense } from "react";
import { NewComplaintForm } from "@/components/complaints/NewComplaintForm";
import { PortalLoading } from "@/components/layout/PortalLoading";
import { requireRole } from "@/modules/auth/auth.service";

export default function NewComplaintPage() {
  return (
    <Suspense fallback={<PortalLoading label="Preparing your complaint form…" />}>
      <AuthenticatedNewComplaintPage />
    </Suspense>
  );
}

async function AuthenticatedNewComplaintPage() {
  await requireRole("Student / Faculty / Staff");
  return <NewComplaintForm />;
}
