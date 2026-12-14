import {
  complaintStatusSteps,
  type ComplaintStatusCode,
} from "./complaint-status";
import type {
  ComplaintPriorityCode,
  UnitHeadComplaint,
  UnitHeadTechnician,
} from "./unit-head-complaints";

const priorityOrder: readonly ComplaintPriorityCode[] = [
  "urgent",
  "high",
  "medium",
  "low",
];

function isOpenComplaint(complaint: UnitHeadComplaint) {
  return complaint.status !== "resolved" && complaint.status !== "closed";
}

export function getUnitHeadDashboardData(
  complaints: UnitHeadComplaint[],
  technicians: UnitHeadTechnician[],
  now = new Date(),
) {
  const statusCounts = Object.fromEntries(
    complaintStatusSteps.map((status) => [
      status,
      complaints.filter((complaint) => complaint.status === status).length,
    ]),
  ) as Record<ComplaintStatusCode, number>;
  const openComplaints = complaints.filter(isOpenComplaint);
  const completedCount = statusCounts.resolved + statusCounts.closed;
  const categoryMap = new Map<
    string,
    Record<ComplaintStatusCode, number>
  >();

  for (const complaint of complaints) {
    const counts =
      categoryMap.get(complaint.category) ??
      (Object.fromEntries(
        complaintStatusSteps.map((status) => [status, 0]),
      ) as Record<ComplaintStatusCode, number>);
    counts[complaint.status] += 1;
    categoryMap.set(complaint.category, counts);
  }

  const categories = [...categoryMap.entries()]
    .map(([name, counts]) => ({
      name,
      counts,
      total: Object.values(counts).reduce((sum, count) => sum + count, 0),
    }))
    .sort(
      (left, right) =>
        right.total - left.total || left.name.localeCompare(right.name),
    );

  const workload = technicians
    .map((technician) => ({
      ...technician,
      activeCount: openComplaints.filter(
        (complaint) => complaint.technicianId === technician.id,
      ).length,
    }))
    .sort(
      (left, right) =>
        right.activeCount - left.activeCount ||
        left.fullName.localeCompare(right.fullName),
    );

  const priorityCounts = Object.fromEntries(
    priorityOrder.map((priority) => [
      priority,
      openComplaints.filter((complaint) => complaint.priority === priority)
        .length,
    ]),
  ) as Record<ComplaintPriorityCode, number>;

  const attention = openComplaints
    .map((complaint) => {
      const ageStart = complaint.assignedAt ?? complaint.createdAt;
      const elapsedMilliseconds = Math.max(
        0,
        now.getTime() - ageStart.getTime(),
      );
      const isUnassigned = !complaint.technicianId;
      const isOverdue =
        complaint.slaHours !== null &&
        elapsedMilliseconds > complaint.slaHours * 60 * 60 * 1000;
      return {
        ...complaint,
        elapsedMilliseconds,
        isUnassigned,
        isOverdue,
      };
    })
    .filter((complaint) => complaint.isUnassigned || complaint.isOverdue)
    .sort(
      (left, right) =>
        Number(right.isOverdue) - Number(left.isOverdue) ||
        Number(right.isUnassigned) - Number(left.isUnassigned) ||
        (right.priority ? priorityOrder.indexOf(right.priority) : 99) -
          (left.priority ? priorityOrder.indexOf(left.priority) : 99) ||
        right.elapsedMilliseconds - left.elapsedMilliseconds,
    );

  return {
    totalCount: complaints.length,
    openCount: openComplaints.length,
    urgentOpenCount: openComplaints.filter(
      (complaint) => complaint.priority === "urgent",
    ).length,
    completedCount,
    completionRate:
      complaints.length === 0
        ? 0
        : Math.round((completedCount / complaints.length) * 1000) / 10,
    statusCounts,
    categories,
    workload,
    priorityCounts,
    attention,
  };
}
