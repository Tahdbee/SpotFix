export type ComplaintStatus =
  | "Submitted"
  | "Assigned"
  | "In Progress"
  | "Resolved"
  | "Closed";

export type ComplaintStatusCode =
  | "submitted"
  | "assigned"
  | "in_progress"
  | "resolved"
  | "closed";

export const complaintStatusSteps: readonly ComplaintStatusCode[] = [
  "submitted",
  "assigned",
  "in_progress",
  "resolved",
  "closed",
];

export const complaintStatusLabels: Record<
  ComplaintStatusCode,
  ComplaintStatus
> = {
  submitted: "Submitted",
  assigned: "Assigned",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

export const nextComplaintStatus: Record<
  ComplaintStatusCode,
  ComplaintStatusCode | null
> = {
  submitted: "assigned",
  assigned: "in_progress",
  in_progress: "resolved",
  resolved: "closed",
  closed: null,
};

export function isValidComplaintStatusTransition(
  from: ComplaintStatusCode,
  to: ComplaintStatusCode,
) {
  return nextComplaintStatus[from] === to;
}

export function isComplaintAssignmentLocked(status: ComplaintStatusCode) {
  return (
    status === "in_progress" || status === "resolved" || status === "closed"
  );
}

export const complaintStatusClasses: Record<ComplaintStatus, string> = {
  Submitted: "student-submitted",
  Assigned: "student-assigned",
  "In Progress": "student-in-progress",
  Resolved: "student-resolved",
  Closed: "student-closed",
};
