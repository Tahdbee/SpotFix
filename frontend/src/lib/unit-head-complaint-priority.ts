import type { ComplaintPriorityCode } from "@/lib/unit-head-complaints";

const priorityRank: Record<ComplaintPriorityCode, number> = {
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
};

export function sortComplaintsByPriorityDescending<
  T extends { priority: ComplaintPriorityCode | null },
>(complaints: readonly T[]): T[] {
  return complaints
    .map((complaint, index) => ({ complaint, index }))
    .sort(
      (left, right) =>
        (right.complaint.priority
          ? priorityRank[right.complaint.priority]
          : 0) -
          (left.complaint.priority
            ? priorityRank[left.complaint.priority]
            : 0) ||
        left.index - right.index,
    )
    .map(({ complaint }) => complaint);
}
