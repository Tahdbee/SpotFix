import type { QueryResultRow } from "pg";
import { getDatabasePool } from "@/lib/auth";
import type { ComplaintStatusCode } from "@/lib/complaint-status";

export type ComplaintPriorityCode = "low" | "medium" | "high" | "urgent";

export type UnitHeadComplaint = {
  id: string;
  ticketNo: string;
  title: string;
  status: ComplaintStatusCode;
  priority: ComplaintPriorityCode | null;
  createdAt: Date;
  assignedAt: Date | null;
  slaHours: number | null;
  photoUrl: string | null;
  reporterName: string;
  category: string;
  building: string;
  room: string | null;
  technicianId: string | null;
  technicianName: string | null;
};

export type UnitHeadComplaintDetail = UnitHeadComplaint & {
  description: string;
  reporterEmail: string;
  assignedAt: Date | null;
  startedAt: Date | null;
  resolvedAt: Date | null;
  closedAt: Date | null;
  resolutionNote: string | null;
  verificationNote: string | null;
};

export type UnitHeadComplaintEvent = {
  id: string;
  eventType: string;
  fromStatus: ComplaintStatusCode | null;
  toStatus: ComplaintStatusCode | null;
  createdAt: Date;
  actorName: string;
  note: string | null;
};

export type UnitHeadComplaintAttachment = {
  id: string;
  fileName: string;
};

export type UnitHeadProfile = {
  fullName: string;
};

export type UnitHeadTechnician = {
  id: string;
  fullName: string;
  specialty: string;
};

type UnitHeadComplaintRow = QueryResultRow & UnitHeadComplaint;
type UnitHeadComplaintDetailRow = QueryResultRow & UnitHeadComplaintDetail;
type UnitHeadComplaintEventRow = QueryResultRow & UnitHeadComplaintEvent;
type UnitHeadComplaintAttachmentRow = QueryResultRow &
  UnitHeadComplaintAttachment;
type UnitHeadProfileRow = QueryResultRow & UnitHeadProfile;
type UnitHeadTechnicianRow = QueryResultRow & UnitHeadTechnician;

const complaintJoins = `FROM complaints AS c
JOIN users AS reporter ON reporter.id = c.reporter_id
JOIN categories ON categories.id = c.category_id
JOIN buildings ON buildings.id = c.building_id
LEFT JOIN rooms ON rooms.id = c.room_id
LEFT JOIN users AS technician ON technician.id = c.assigned_to`;

export async function getUnitHeadProfile(userId: string) {
  const result = await getDatabasePool().query<UnitHeadProfileRow>(
    `SELECT full_name AS "fullName"
     FROM users
     WHERE id = $1 AND role = 'unit_head' AND is_active = TRUE`,
    [userId],
  );
  const profile = result.rows[0];
  if (!profile) {
    throw new Error("The signed-in Unit Head account could not be found.");
  }
  return profile;
}

export async function listUnitHeadTechnicians() {
  const result = await getDatabasePool().query<UnitHeadTechnicianRow>(
    `SELECT
       users.id,
       users.full_name AS "fullName",
       COALESCE(technician_profiles.specialty, 'General') AS specialty
     FROM users
     LEFT JOIN technician_profiles ON technician_profiles.user_id = users.id
     WHERE users.role = 'technician' AND users.is_active = TRUE
     ORDER BY users.full_name`,
  );
  return result.rows;
}

export async function listUnitHeadComplaints() {
  const result = await getDatabasePool().query<UnitHeadComplaintRow>(
    `SELECT
       c.id,
       c.ticket_no AS "ticketNo",
       c.title,
       c.status,
       c.priority,
       c.created_at AS "createdAt",
       c.assigned_at AS "assignedAt",
       c.photo_url AS "photoUrl",
       categories.sla_hours AS "slaHours",
       reporter.full_name AS "reporterName",
       categories.name AS category,
       buildings.name AS building,
       COALESCE(rooms.name, c.room_label) AS room,
       c.assigned_to AS "technicianId",
       technician.full_name AS "technicianName"
     ${complaintJoins}
     ORDER BY c.created_at DESC`,
  );
  return result.rows;
}

export async function getUnitHeadComplaint(id: string) {
  const result = await getDatabasePool().query<UnitHeadComplaintDetailRow>(
    `SELECT
       c.id,
       c.ticket_no AS "ticketNo",
       c.title,
       c.description,
       c.status,
       c.priority,
       c.created_at AS "createdAt",
       c.photo_url AS "photoUrl",
       c.assigned_at AS "assignedAt",
       c.started_at AS "startedAt",
       c.resolved_at AS "resolvedAt",
       c.closed_at AS "closedAt",
       c.resolution_note AS "resolutionNote",
       c.verification_note AS "verificationNote",
       reporter.full_name AS "reporterName",
       reporter.email AS "reporterEmail",
       categories.sla_hours AS "slaHours",
       categories.name AS category,
       buildings.name AS building,
       COALESCE(rooms.name, c.room_label) AS room,
       c.assigned_to AS "technicianId",
       technician.full_name AS "technicianName"
     ${complaintJoins}
     WHERE c.id = $1
     LIMIT 1`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function listUnitHeadComplaintEvents(complaintId: string) {
  const result = await getDatabasePool().query<UnitHeadComplaintEventRow>(
    `SELECT
       events.id,
       events.event_type AS "eventType",
       events.from_status AS "fromStatus",
       events.to_status AS "toStatus",
       events.created_at AS "createdAt",
       users.full_name AS "actorName",
       events.notes AS note
     FROM status_history AS events
     JOIN users ON users.id = events.actor_id
     WHERE events.complaint_id = $1
     ORDER BY events.created_at ASC`,
    [complaintId],
  );
  return result.rows;
}

export async function listUnitHeadComplaintAttachments(complaintId: string) {
  const result =
    await getDatabasePool().query<UnitHeadComplaintAttachmentRow>(
      `SELECT id, file_name AS "fileName"
       FROM complaint_attachments
       WHERE complaint_id = $1
       ORDER BY uploaded_at ASC, id ASC`,
      [complaintId],
    );
  return result.rows;
}
