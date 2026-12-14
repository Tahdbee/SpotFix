import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { UnitHeadHeader } from "@/components/unit-head-header";
import { UnitHeadTriagePanel } from "@/components/unit-head-triage-panel";
import { UnitHeadCloseComplaint } from "@/components/unit-head-close-complaint";
import { ComplaintPhotoGallery } from "@/components/complaint-photo-gallery";
import { requirePageRole } from "@/lib/auth";
import {
  complaintStatusClasses,
  complaintStatusLabels,
  complaintStatusSteps,
} from "@/lib/complaint-status";
import {
  getUnitHeadComplaint,
  listUnitHeadComplaintAttachments,
  getUnitHeadProfile,
  listUnitHeadComplaintEvents,
  listUnitHeadTechnicians,
  type UnitHeadComplaintEvent,
} from "@/lib/unit-head-complaints";

type ComplaintDetailPageProps = {
  params: Promise<{ id: string }>;
};

const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export const metadata: Metadata = {
  title: "Complaint Details | SpotFix",
  description: "Review the full details and lifecycle of a campus complaint.",
};

function formatDate(date: Date | null) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getEventTitle(event: UnitHeadComplaintEvent) {
  if (event.eventType === "submitted") return "Complaint submitted";
  if (event.toStatus) {
    return `Status updated to ${complaintStatusLabels[event.toStatus]}`;
  }
  if (event.eventType === "note_added") return "Update added";
  return event.eventType.replaceAll("_", " ");
}

export default function UnitHeadComplaintDetailPage({
  params,
}: ComplaintDetailPageProps) {
  return (
    <Suspense
      fallback={
        <main className="unit-head-page" aria-busy="true">
          Loading complaint details…
        </main>
      }
    >
      <ProtectedComplaintDetail params={params} />
    </Suspense>
  );
}

async function ProtectedComplaintDetail({ params }: ComplaintDetailPageProps) {
  const session = await requirePageRole("unit_head");
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const [complaint, profile, technicians] = await Promise.all([
    getUnitHeadComplaint(id),
    getUnitHeadProfile(session.userId),
    listUnitHeadTechnicians(),
  ]);
  if (!complaint) notFound();
  const history = await listUnitHeadComplaintEvents(complaint.id);
  const attachments = await listUnitHeadComplaintAttachments(complaint.id);
  const currentStatusIndex = complaintStatusSteps.indexOf(complaint.status);
  const currentStatus = complaintStatusLabels[complaint.status];

  return (
    <main className="unit-head-page">
      <UnitHeadHeader fullName={profile.fullName} activePage="complaints" />

      <section className="unit-head-detail-content">
        <Link className="unit-head-back-link" href="/unit-head/complaints">
          ← All Complaints
        </Link>

        <div className="unit-head-detail-heading">
          <div>
            <p className="unit-head-eyebrow">{complaint.ticketNo}</p>
            <h1>{complaint.title}</h1>
          </div>
          <div className="unit-head-detail-badges">
            <span
              className={`student-status-badge ${complaintStatusClasses[currentStatus]}`}
            >
              {currentStatus}
            </span>
            <span
              className={`unit-head-priority ${
                complaint.priority
                  ? `unit-priority-${complaint.priority}`
                  : "unit-priority-unset"
              }`}
            >
              {complaint.priority
                ? complaint.priority.toUpperCase()
                : "Priority not set"}
            </span>
          </div>
        </div>

        {complaint.status === "resolved" && (
          <UnitHeadCloseComplaint complaintId={complaint.id} />
        )}

        <div className="unit-head-detail-grid">
          <section className="unit-head-panel unit-head-description">
            <h2>Issue details</h2>
            <p>{complaint.description}</p>
            <ComplaintPhotoGallery
              complaintId={complaint.id}
              attachments={attachments}
              legacyPhotoUrl={complaint.photoUrl}
            />
            {complaint.resolutionNote && (
              <div className="unit-head-detail-note">
                <strong>Resolution note</strong>
                <p>{complaint.resolutionNote}</p>
              </div>
            )}
            {complaint.verificationNote && (
              <div className="unit-head-detail-note">
                <strong>Verification note</strong>
                <p>{complaint.verificationNote}</p>
              </div>
            )}
          </section>

          <UnitHeadTriagePanel
            complaintId={complaint.id}
            complaintStatus={complaint.status}
            currentPriority={complaint.priority}
            currentTechnicianId={complaint.technicianId}
            currentTechnicianName={complaint.technicianName}
            technicians={technicians}
          />
        </div>

        <section className="unit-head-panel unit-head-report-info">
          <h2>Report information</h2>
          <dl className="unit-head-facts unit-head-report-facts">
            <div>
              <dt>Reporter</dt>
              <dd>{complaint.reporterName}</dd>
            </div>
            <div>
              <dt>Contact</dt>
              <dd>
                <a href={`mailto:${complaint.reporterEmail}`}>
                  {complaint.reporterEmail}
                </a>
              </dd>
            </div>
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
              <dt>Assigned technician</dt>
              <dd>{complaint.technicianName ?? "Unassigned"}</dd>
            </div>
            <div>
              <dt>Submitted</dt>
              <dd>{formatDate(complaint.createdAt)}</dd>
            </div>
            <div>
              <dt>Assigned</dt>
              <dd>{formatDate(complaint.assignedAt)}</dd>
            </div>
            <div>
              <dt>Started</dt>
              <dd>{formatDate(complaint.startedAt)}</dd>
            </div>
            <div>
              <dt>Resolved</dt>
              <dd>{formatDate(complaint.resolvedAt)}</dd>
            </div>
            <div>
              <dt>Closed</dt>
              <dd>{formatDate(complaint.closedAt)}</dd>
            </div>
          </dl>
        </section>

        <section className="unit-head-panel unit-head-history">
          <div className="unit-head-panel-heading">
            <h2>Chronological audit timeline</h2>
            <span>{history.length} events</span>
          </div>
          {history.length ? (
            <ol className="unit-head-history-list">
              {history.map((event) => (
                <li key={event.id}>
                  <div>
                    <strong>{getEventTitle(event)}</strong>
                    <span>By {event.actorName}</span>
                    {event.note && <p>{event.note}</p>}
                  </div>
                  <time dateTime={event.createdAt.toISOString()}>
                    {formatDate(event.createdAt)}
                  </time>
                </li>
              ))}
            </ol>
          ) : (
            <p className="unit-head-empty-history">
              No lifecycle events have been recorded.
            </p>
          )}
        </section>

        <section
          className="unit-head-panel complaint-progress-panel"
          aria-label={`Current lifecycle stage: ${currentStatus}`}
        >
          <h2>Current lifecycle stage</h2>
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
