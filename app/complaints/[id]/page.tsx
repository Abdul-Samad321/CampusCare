import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ComplaintDetailsView } from "@/components/complaints/ComplaintDetailsView";
import { PortalLoading } from "@/components/layout/PortalLoading";
import { requireAuth } from "@/modules/auth/auth.service";
import { getComplaintByIdForViewer } from "@/modules/complaint/complaint.service";

export default function ComplaintDetailsPage(
  props: PageProps<"/complaints/[id]">,
) {
  return (
    <Suspense fallback={<PortalLoading label="Loading complaint details…" />}>
      <ComplaintDetailsContent params={props.params} />
    </Suspense>
  );
}

async function ComplaintDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuth();
  const complaint = await getComplaintByIdForViewer(id, user);

  if (!complaint) {
    notFound();
  }

  return (
    <ComplaintDetailsView complaint={complaint} viewerRole={user.role} />
  );
}
