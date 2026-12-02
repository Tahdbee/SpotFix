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

export const complaintStatusClasses: Record<ComplaintStatus, string> = {
  Submitted: "student-submitted",
  Assigned: "student-assigned",
  "In Progress": "student-in-progress",
  Resolved: "student-resolved",
  Closed: "student-closed",
};
