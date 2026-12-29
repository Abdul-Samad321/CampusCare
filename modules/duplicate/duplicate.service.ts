import Complaint from "@/models/Complaint";

export interface DuplicateCheckInput {
  category: string;
  location: string;
}

export interface DuplicateCheckResult {
  isPossibleDuplicate: boolean;
  duplicateOf?: string;
}

export async function checkPossibleDuplicate({
  category,
  location,
}: DuplicateCheckInput): Promise<DuplicateCheckResult> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - 72 * 60 * 60 * 1000);
  const existing = await Complaint.findOne({
    category,
    location,
    status: { $ne: "Closed" },
    createdAt: { $gte: cutoff, $lte: now },
  })
    .sort({ createdAt: 1 })
    .select("complaintId")
    .lean()
    .exec();

  if (!existing) {
    return { isPossibleDuplicate: false };
  }

  return { isPossibleDuplicate: true, duplicateOf: existing.complaintId };
}
