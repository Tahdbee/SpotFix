import type { QueryResultRow } from "pg";
import { getDatabasePool } from "@/lib/auth";
import type { ComplaintStatusCode } from "@/lib/complaint-status";
import type { ComplaintPriorityCode } from "@/lib/unit-head-complaints";

export { getTechnicianStatusUpdateError } from "@/lib/technician-status-validation";

export type TechnicianComplaintEvent = {
  id: string;
  eventType: string;
  toStatus: ComplaintStatusCode | null;
  createdAt: string;
  actorName: string;
  note: string | null;
};

export type TechnicianComplaint = {
  id: string;
  ticketNo: string;
  title: string;
  description: string;
  status: ComplaintStatusCode;
  priority: ComplaintPriorityCode | null;
  createdAt: string;
  updatedAt: string;
  category: string;
  building: string;
  room: string | null;
  reporterName: string;
  resolutionNote: string | null;
  photoUrl: string | null;
  attachments: { id: string; fileName: string }[];
  history: TechnicianComplaintEvent[];
};

export type TechnicianProfile = {
  fullName: string;
  specialty: string;
};

type TechnicianProfileRow = QueryResultRow & TechnicianProfile;
type TechnicianComplaintRow = QueryResultRow &
  Omit<
    TechnicianComplaint,
    "history" | "attachments" | "createdAt" | "updatedAt"
  > & {
    createdAt: Date;
    updatedAt: Date;
  };
type TechnicianComplaintEventRow = QueryResultRow &
  Omit<TechnicianComplaintEvent, "createdAt"> & {
    complaintId: string;
    createdAt: Date;
  };
type TechnicianComplaintAttachmentRow = QueryResultRow & {
  id: string;
  complaintId: string;
  fileName: string;
};

export async function getTechnicianWorkbenchData(userId: string) {
  const pool = getDatabasePool();
  const [profileResult, complaintsResult] = await Promise.all([
    pool.query<TechnicianProfileRow>(
      `SELECT
         users.full_name AS "fullName",
         COALESCE(technician_profiles.specialty, 'General') AS specialty
       FROM users
       LEFT JOIN technician_profiles ON technician_profiles.user_id = users.id
       WHERE users.id = $1 AND users.role = 'technician' AND users.is_active = TRUE`,
      [userId],
    ),
    pool.query<TechnicianComplaintRow>(
      `SELECT
         c.id,
         c.ticket_no AS "ticketNo",
         c.title,
         c.description,
         c.status,
         c.priority,
         c.created_at AS "createdAt",
         c.updated_at AS "updatedAt",
         categories.name AS category,
         buildings.name AS building,
         COALESCE(rooms.name, c.room_label) AS room,
         reporter.full_name AS "reporterName",
         c.resolution_note AS "resolutionNote",
         c.photo_url AS "photoUrl"
       FROM complaints AS c
       JOIN categories ON categories.id = c.category_id
       JOIN buildings ON buildings.id = c.building_id
       JOIN users AS reporter ON reporter.id = c.reporter_id
       LEFT JOIN rooms ON rooms.id = c.room_id
       WHERE c.assigned_to = $1
         AND c.status IN ('assigned', 'in_progress', 'resolved', 'closed')
       ORDER BY c.updated_at DESC, c.created_at DESC`,
      [userId],
    ),
  ]);
  const profile = profileResult.rows[0];
  if (!profile) {
    throw new Error("The signed-in technician account could not be found.");
  }

  const complaints = complaintsResult.rows;
  const [historyResult, attachmentsResult] =
    complaints.length > 0
      ? await Promise.all([
          pool.query<TechnicianComplaintEventRow>(
            `SELECT status_history.id,
                    status_history.complaint_id AS "complaintId",
                    status_history.event_type AS "eventType",
                    status_history.to_status AS "toStatus",
                    status_history.created_at AS "createdAt",
                    users.full_name AS "actorName",
                    status_history.notes AS note
             FROM (
               SELECT status_history.*,
                      ROW_NUMBER() OVER (
                        PARTITION BY complaint_id
                        ORDER BY created_at DESC, id DESC
                      ) AS event_rank
               FROM status_history
               WHERE complaint_id = ANY($1::uuid[])
             ) AS status_history
             JOIN users ON users.id = status_history.actor_id
             WHERE status_history.event_rank <= 5
             ORDER BY status_history.created_at DESC`,
            [complaints.map((complaint) => complaint.id)],
          ),
          pool.query<TechnicianComplaintAttachmentRow>(
            `SELECT
               id,
               complaint_id AS "complaintId",
               file_name AS "fileName"
             FROM complaint_attachments
             WHERE complaint_id = ANY($1::uuid[])
             ORDER BY uploaded_at ASC, id ASC`,
            [complaints.map((complaint) => complaint.id)],
          ),
        ])
      : [
          { rows: [] as TechnicianComplaintEventRow[] },
          { rows: [] as TechnicianComplaintAttachmentRow[] },
        ] as const;

  const eventsByComplaint = new Map<string, TechnicianComplaintEvent[]>();
  for (const event of historyResult.rows) {
    const events = eventsByComplaint.get(event.complaintId) ?? [];
    events.push({
      id: event.id,
      eventType: event.eventType,
      toStatus: event.toStatus,
      createdAt: event.createdAt.toISOString(),
      actorName: event.actorName,
      note: event.note,
    });
    eventsByComplaint.set(event.complaintId, events);
  }

  const attachmentsByComplaint = new Map<
    string,
    { id: string; fileName: string }[]
  >();
  for (const attachment of attachmentsResult.rows) {
    const attachments =
      attachmentsByComplaint.get(attachment.complaintId) ?? [];
    attachments.push({
      id: attachment.id,
      fileName: attachment.fileName,
    });
    attachmentsByComplaint.set(attachment.complaintId, attachments);
  }

  return {
    profile,
    complaints: complaints.map((complaint) => ({
      ...complaint,
      createdAt: complaint.createdAt.toISOString(),
      updatedAt: complaint.updatedAt.toISOString(),
      attachments: attachmentsByComplaint.get(complaint.id) ?? [],
      history: eventsByComplaint.get(complaint.id) ?? [],
    })),
  };
}

