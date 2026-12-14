import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoutForm } from "@/components/logout-form";
import { getDatabasePool, requirePageRole } from "@/lib/auth";
import {
  complaintStatusClasses,
  complaintStatusLabels,
  type ComplaintStatus,
  type ComplaintStatusCode,
} from "@/lib/complaint-status";
import type { QueryResultRow } from "pg";

export const metadata: Metadata = {
  title: "Student Reports | SpotFix",
  description: "Review and track your campus facility reports.",
};

type ReporterComplaintRow = QueryResultRow & {
  ticketNo: string;
  title: string;
  status: ComplaintStatusCode;
  createdAt: Date;
  category: string;
  building: string;
  room: string | null;
};

type ReporterComplaint = {
  ticketNo: string;
  title: string;
  location: string;
  category: string;
  status: ComplaintStatus;
  dateTime: string;
  dateLabel: string;
};

type ReporterProfileRow = QueryResultRow & {
  fullName: string;
};

type ReporterUpdateRow = QueryResultRow & {
  ticketNo: string;
  status: ComplaintStatusCode;
  createdAt: Date;
};

function formatTimeAgo(date: Date) {
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min${minutes === 1 ? "" : "s"} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

type StudentDashboardPageProps = {
  searchParams: Promise<{ submitted?: string | string[] }>;
};

export default function StudentDashboardPage({
  searchParams,
}: StudentDashboardPageProps) {
  return (
    <Suspense
      fallback={
        <main className="student-dashboard-page" aria-busy="true">
          Loading your dashboard…
        </main>
      }
    >
      <ProtectedStudentDashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function ProtectedStudentDashboard({
  searchParams,
}: StudentDashboardPageProps) {
  const { submitted } = await searchParams;
  const submittedTicketNo =
    typeof submitted === "string" && /^CMP-\d{4}-\d{4,}$/.test(submitted)
      ? submitted
      : undefined;
  const session = await requirePageRole("reporter");
  const pool = getDatabasePool();
  const [profileResult, complaintsResult, latestUpdateResult] =
    await Promise.all([
      pool.query<ReporterProfileRow>(
        `SELECT full_name AS "fullName"
         FROM users
         WHERE id = $1 AND role = 'reporter' AND is_active = TRUE`,
        [session.userId],
      ),
      pool.query<ReporterComplaintRow>(
        `SELECT
           c.ticket_no AS "ticketNo",
           c.title,
           c.status,
           c.created_at AS "createdAt",
           categories.name AS category,
           buildings.name AS building,
           COALESCE(rooms.name, c.room_label) AS room
         FROM complaints AS c
         JOIN categories ON categories.id = c.category_id
         JOIN buildings ON buildings.id = c.building_id
         LEFT JOIN rooms ON rooms.id = c.room_id
         WHERE c.reporter_id = $1
         ORDER BY c.created_at DESC`,
        [session.userId],
      ),
      pool.query<ReporterUpdateRow>(
        `SELECT
           c.ticket_no AS "ticketNo",
           events.to_status AS status,
           events.created_at AS "createdAt"
         FROM status_history AS events
         JOIN complaints AS c ON c.id = events.complaint_id
         WHERE c.reporter_id = $1
           AND events.event_type <> 'submitted'
           AND events.to_status IS NOT NULL
         ORDER BY events.created_at DESC
         LIMIT 1`,
        [session.userId],
      ),
    ]);

  const reporter = profileResult.rows[0];
  if (!reporter) {
    throw new Error("The signed-in reporter account could not be found.");
  }
  const initials = reporter.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const complaints: ReporterComplaint[] = complaintsResult.rows.map(
    (complaint) => ({
      ticketNo: complaint.ticketNo,
      title: complaint.title,
      location: [complaint.building, complaint.room].filter(Boolean).join(", "),
      category: complaint.category,
      status: complaintStatusLabels[complaint.status],
      dateTime: complaint.createdAt.toISOString(),
      dateLabel: complaint.createdAt.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
    }),
  );
  const activeCount = complaints.filter(
    (complaint) =>
      complaint.status === "Submitted" ||
      complaint.status === "Assigned" ||
      complaint.status === "In Progress",
  ).length;
  const resolvedCount = complaints.filter(
    (complaint) =>
      complaint.status === "Resolved" || complaint.status === "Closed",
  ).length;
  const latestUpdate = latestUpdateResult.rows[0];

  return (
    <main className="student-dashboard-page">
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

        <nav className="student-navigation" aria-label="Student navigation">
          <span className="student-current-nav" aria-current="page">
            My Complaints
          </span>
          <Link className="student-report-button" href="/student/submit">
            <span aria-hidden="true">+</span> Report Issue
          </Link>
        </nav>

        <div className="student-header-actions">
          <div className="student-profile">
            <span className="student-profile-avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="student-profile-details">
              <strong>{reporter.fullName}</strong>
              <small>Reporter</small>
            </span>
          </div>
          <LogoutForm buttonClassName="student-logout-button" />
        </div>
      </header>

      <section className="student-dashboard-content" aria-labelledby="dashboard-title">
        <p className="student-portal-label">Reporter portal</p>
        <h1 className="student-dashboard-title" id="dashboard-title">
          Your campus reports, <em>live</em> in one place
        </h1>
        {submittedTicketNo && (
          <p className="student-submission-confirmation" role="status">
            <span aria-hidden="true">✓</span>
            Complaint <strong>{submittedTicketNo}</strong> submitted
            successfully.
          </p>
        )}

        <section className="student-summary-grid" aria-label="Complaint summary">
          <article className="student-summary-card student-active-card">
            <div className="student-active-count">
              <strong>{activeCount}</strong>
              <span>Active Complaints</span>
              <small>
                {activeCount === 0
                  ? "Nothing is being worked on yet."
                  : "Reports awaiting or receiving attention."}
              </small>
            </div>
            {/* <div className="student-active-note">
              {activeCount === 0
                ? "You’re all caught up. New reports will show here when they need attention."
                : "Your active reports are being tracked here."}
            </div> */}
          </article>

          <article className="student-summary-card student-semester-card">
            <p className="student-card-eyebrow">Resolved &amp; closed</p>
            <strong className="student-resolved-count">{resolvedCount}</strong>
            <p className="student-semester-description">Completed complaints</p>
          </article>

          <article className="student-summary-card student-update-card">
            <p className="student-card-eyebrow">Latest update</p>
            <strong className="student-update-time">
              {latestUpdate ? formatTimeAgo(latestUpdate.createdAt) : "None yet"}
            </strong>
            <p className="student-update-message">
              {latestUpdate
                ? `${latestUpdate.ticketNo} moved to ${complaintStatusLabels[latestUpdate.status]}.`
                : "No complaints are being worked on yet."}
            </p>
          </article>
        </section>

        <div className="student-filter-bar">
          <h2 className="student-list-title">Your complaints</h2>
          <div className="student-result-controls">
            <span>
              {complaints.length === 0
                ? "No reports submitted"
                : `${complaints.length} complaint${complaints.length === 1 ? "" : "s"}`}
            </span>
            <span className="student-sort-label">Newest first</span>
          </div>
        </div>

        <section className="student-complaint-list" aria-label="Your complaints">
          {complaints.length > 0 ? (
            complaints.map((complaint) => (
              <Link
                className="student-complaint-row"
                href={`/student/complaints/${encodeURIComponent(complaint.ticketNo)}`}
                key={complaint.ticketNo}
                aria-label={`View complaint ${complaint.ticketNo}: ${complaint.title}`}
              >
                <div className="student-complaint-main">
                  <span className="student-complaint-number">
                    {complaint.ticketNo}
                  </span>
                  <div className="student-complaint-details">
                    <h2>{complaint.title}</h2>
                    <p>
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path
                          d="M13 6.7c0 3.4-5 7.3-5 7.3S3 10.1 3 6.7a5 5 0 1 1 10 0Z"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.4"
                        />
                        <circle cx="8" cy="6.5" r="1.5" fill="currentColor" />
                      </svg>
                      {complaint.location}
                    </p>
                  </div>
                </div>
                <span className="student-category">{complaint.category}</span>
                <span
                  className={`student-status-badge ${complaintStatusClasses[complaint.status]}`}
                >
                  {complaint.status}
                </span>
                <time
                  className="student-complaint-date"
                  dateTime={complaint.dateTime}
                >
                  {complaint.dateLabel}
                </time>
                <span className="student-row-arrow" aria-hidden="true">
                  ›
                </span>
              </Link>
            ))
          ) : (
            <div className="student-empty-state">
              <h3>No complaints yet</h3>
              <p>
                Once you submit a facility report, its details and status will
                appear here.
              </p>
              <Link className="student-empty-report-link" href="/student/submit">
                Report an issue <span aria-hidden="true">→</span>
              </Link>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
