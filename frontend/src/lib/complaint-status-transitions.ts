import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import {
  complaintStatusLabels,
  isValidComplaintStatusTransition,
  nextComplaintStatus,
  type ComplaintStatusCode,
} from "@/lib/complaint-status";

type TransitionComplaintStatusOptions = {
  complaintId: string;
  from: ComplaintStatusCode;
  to: ComplaintStatusCode;
  actorId: string;
  notes: string;
};

export class InvalidComplaintStatusTransitionError extends Error {
  readonly expectedStatus: ComplaintStatusCode | null;

  constructor(from: ComplaintStatusCode, to: ComplaintStatusCode) {
    const expectedStatus = nextComplaintStatus[from];
    const message = expectedStatus
      ? `Cannot change status from ${complaintStatusLabels[from]} to ${complaintStatusLabels[to]}. The next allowed status is ${complaintStatusLabels[expectedStatus]}.`
      : `Cannot change status from ${complaintStatusLabels[from]} because the complaint is already closed.`;
    super(message);
    this.name = "InvalidComplaintStatusTransitionError";
    this.expectedStatus = expectedStatus;
  }
}

export class ComplaintStatusConflictError extends Error {
  constructor() {
    super("The complaint status changed before this update could be saved.");
    this.name = "ComplaintStatusConflictError";
  }
}

export async function transitionComplaintStatus(
  client: PoolClient,
  options: TransitionComplaintStatusOptions,
) {
  const { complaintId, from, to, actorId, notes } = options;
  if (!isValidComplaintStatusTransition(from, to)) {
    throw new InvalidComplaintStatusTransitionError(from, to);
  }

  const updateResult = await client.query(
    `UPDATE complaints
     SET status = $3,
         assigned_at = CASE
           WHEN $3 = 'assigned' THEN COALESCE(assigned_at, NOW())
           ELSE assigned_at
         END,
         started_at = CASE
           WHEN $3 = 'in_progress' THEN COALESCE(started_at, NOW())
           ELSE started_at
         END,
         resolved_at = CASE
           WHEN $3 = 'resolved' THEN COALESCE(resolved_at, NOW())
           ELSE resolved_at
         END,
         closed_at = CASE
           WHEN $3 = 'closed' THEN COALESCE(closed_at, NOW())
           ELSE closed_at
         END,
         closed_by_id = CASE
           WHEN $3 = 'closed' THEN $4
           ELSE closed_by_id
         END,
         updated_at = NOW()
     WHERE id = $1 AND status = $2
     RETURNING id`,
    [complaintId, from, to, actorId],
  );
  if (updateResult.rowCount !== 1) {
    throw new ComplaintStatusConflictError();
  }

  const eventType =
    to === "assigned" ? "assigned" : to === "closed" ? "closed" : "status_changed";
  const historyResult = await client.query<{ createdAt: Date }>(
    `INSERT INTO status_history (
       id, complaint_id, event_type, from_status, to_status, actor_id, notes, created_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
     RETURNING created_at AS "createdAt"`,
    [randomUUID(), complaintId, eventType, from, to, actorId, notes],
  );
  return historyResult.rows[0];
}
