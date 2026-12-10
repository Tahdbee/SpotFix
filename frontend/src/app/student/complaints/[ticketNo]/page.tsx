import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { QueryResultRow } from "pg";
import { LogoutForm } from "@/components/logout-form";
import { ComplaintPhotoGallery } from "@/components/complaint-photo-gallery";
import { getDatabasePool, requirePageRole } from "@/lib/auth";
import {
  complaintStatusSteps,
  complaintStatusClasses,
  complaintStatusLabels,
  type ComplaintStatusCode,
} from "@/lib/complaint-status";

export const metadata: Metadata = {
  title: "Complaint Details | SpotFix",
  description: "View your facility complaint details and status history.",
};

type ComplaintDetailRow = QueryResultRow & {
  id: string;
  ticketNo: string;
  title: string;
  description: string;
  status: ComplaintStatusCode;
  createdAt: Date;
  photoUrl: string | null;
  priority: string | null;
  category: string;
  building: string;
  room: string | null;
};

type ComplaintEventRow = QueryResultRow & {
  id: string;
  eventType: string;
  toStatus: ComplaintStatusCode | null;
  createdAt: Date;
  actor: string;
  note: string | null;
};

type ComplaintPhotoRow = QueryResultRow & {
  id: string;
  fileName: string;
};

function formatDate(date: Date) {
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getEventTitle(event: ComplaintEventRow) {
  if (event.eventType === "submitted") return "Complaint submitted";
  if (event.toStatus) {
    return `Status updated to ${complaintStatusLabels[event.toStatus]}`;
  }
  if (event.eventType === "note_added") return "Update added";
  return event.eventType.replaceAll("_", " ");
}

export default function ComplaintDetailPage({
  params,
}: {
  params: Promise<{ ticketNo: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="student-dashboard-page" aria-busy="true">
          Loading complaint details…
        </main>
      }
    >
      <ProtectedComplaintDetail params={params} />
    </Suspense>
  );
}

async function ProtectedComplaintDetail({
  params,
}: {
  params: Promise<{ ticketNo: string }>;
}) {
  const session = await requirePageRole("reporter");
  const { ticketNo } = await params;
  const pool = getDatabasePool();
  const complaintResult = await pool.query<ComplaintDetailRow>(
    `SELECT
       c.id,
       c.ticket_no AS "ticketNo",
       c.title,
       c.description,
       c.status,
       c.priority,
       c.created_at AS "createdAt",
       c.photo_url AS "photoUrl",
       categories.name AS category,
       buildings.name AS building,
       COALESCE(rooms.name, c.room_label) AS room
     FROM complaints AS c
     JOIN categories ON categories.id = c.category_id
     JOIN buildings ON buildings.id = c.building_id
     LEFT JOIN rooms ON rooms.id = c.room_id
     WHERE c.ticket_no = $1 AND c.reporter_id = $2
     LIMIT 1`,
    [ticketNo, session.userId],
  );
  const complaint = complaintResult.rows[0];
  if (!complaint) notFound();
  const currentStatusIndex = complaintStatusSteps.indexOf(complaint.status);

  const [eventsResult, photosResult] = await Promise.all([
    pool.query<ComplaintEventRow>(
    `SELECT
       events.id,
       events.event_type AS "eventType",
       events.to_status AS "toStatus",
       events.created_at AS "createdAt",
       users.full_name AS actor,
       events.notes AS note
     FROM status_history AS events
     JOIN users ON users.id = events.actor_id
     WHERE events.complaint_id = $1
     ORDER BY events.created_at ASC`,
      [complaint.id],
    ),
    pool.query<ComplaintPhotoRow>(
      `SELECT id, file_name AS "fileName"
       FROM complaint_attachments
       WHERE complaint_id = $1
       ORDER BY uploaded_at ASC, id ASC`,
      [complaint.id],
    ),
  ]);

  return (
    <main className="student-dashboard-page complaint-detail-page">
      <header className="student-topbar">
        <Link className="student-brand" href="/" aria-label="SpotFix home">
          <span className="student-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2.8 19 5v5.6c0 4.7-2.8 8.3-7 10.6-4.2-2.3-7-5.9-7-10.6V5l7-2.2Z"
                fill="currentColor"
              />
              <path
                d="m8.8 11.6 2.1 2.1 4.5-4.6"
                stroke="#17385C"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
          </span>
          <span>SpotFix</span>
        </Link>

        <nav className="student-navigation" aria-label="Reporter navigation">
          <Link className="student-current-nav" href="/student">
            My Complaints
          </Link>
          <Link className="student-report-button" href="/student/submit">
            <span aria-hidden="true">+</span> Report Issue
          </Link>
        </nav>

        <div className="student-header-actions">
          <LogoutForm buttonClassName="student-logout-button" />
        </div>
      </header>

      <section className="complaint-detail-content">
        <Link className="complaint-detail-back" href="/student">
          <span aria-hidden="true">←</span> Back to My Complaints
        </Link>

        <div className="complaint-detail-heading">
          <div>
            <p className="student-portal-label">Complaint details</p>
            <p className="complaint-detail-ticket">{complaint.ticketNo}</p>
            <h1>{complaint.title}</h1>
          </div>
          <span
            className={`student-status-badge ${complaintStatusClasses[complaintStatusLabels[complaint.status]]}`}
          >
            {complaintStatusLabels[complaint.status]}
          </span>
        </div>

        <div className="complaint-detail-grid">
          <section
            className="complaint-detail-panel complaint-description-panel"
            aria-labelledby="complaint-description-title"
          >
            <h2 id="complaint-description-title">Description</h2>
            <p>{complaint.description}</p>
            <ComplaintPhotoGallery
              complaintId={complaint.id}
              attachments={photosResult.rows}
              legacyPhotoUrl={complaint.photoUrl}
            />
          </section>

          <aside
            className="complaint-detail-panel complaint-facts-panel"
            aria-label="Complaint information"
          >
            <h2>Report information</h2>
            <dl>
              <div>
                <dt>Category</dt>
                <dd>{complaint.category}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>
                  {complaint.building}
                  {complaint.room ? ` · ${complaint.room}` : ""}
                </dd>
              </div>
              <div>
                <dt>Submitted</dt>
                <dd>
                  <time dateTime={complaint.createdAt.toISOString()}>
                    {formatDate(complaint.createdAt)}
                  </time>
                </dd>
              </div>
              {complaint.priority && (
                <div>
                  <dt>Priority</dt>
                  <dd>{complaint.priority}</dd>
                </div>
              )}
            </dl>
          </aside>
        </div>

        <section
          className="complaint-detail-panel complaint-history-panel"
          aria-labelledby="complaint-history-title"
        >
          <div className="complaint-history-heading">
            <h2 id="complaint-history-title">Status history</h2>
            <span>{eventsResult.rows.length} updates</span>
          </div>
          {eventsResult.rows.length > 0 ? (
            <ol className="complaint-history-list">
              {eventsResult.rows.map((event) => (
                <li key={event.id}>
                  <div className="complaint-history-entry">
                    <strong>{getEventTitle(event)}</strong>
                    <span>By {event.actor}</span>
                    {event.note && <p>{event.note}</p>}
                  </div>
                  <time dateTime={event.createdAt.toISOString()}>
                    {formatDate(event.createdAt)}
                  </time>
                </li>
              ))}
            </ol>
          ) : (
            <p className="complaint-history-empty">
              No status updates have been recorded yet.
            </p>
          )}
        </section>

        <section
          className="complaint-detail-panel complaint-progress-panel"
          aria-label={`Complaint progress: ${complaintStatusLabels[complaint.status]}`}
        >
          <h2>Progress</h2>
          <ol className="complaint-progress-list">
            {complaintStatusSteps.map((status, index) => {
              const isComplete = index < currentStatusIndex;
              const isCurrent = index === currentStatusIndex;

              return (
                <li
                  className={[
                    "complaint-progress-step",
                    isComplete ? "is-complete" : "",
                    isCurrent ? "is-current" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  aria-current={isCurrent ? "step" : undefined}
                  key={status}
                >
                  <span className="complaint-progress-dot" aria-hidden="true" />
                  <span>{complaintStatusLabels[status]}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </section>
    </main>
  );
}
