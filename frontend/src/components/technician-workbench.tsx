"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ComplaintPhotoGallery } from "@/components/complaint-photo-gallery";
import { LogoutForm } from "@/components/logout-form";
import {
  complaintStatusClasses,
  complaintStatusLabels,
  type ComplaintStatusCode,
} from "@/lib/complaint-status";
import type {
  TechnicianComplaint,
  TechnicianComplaintEvent,
} from "@/lib/technician-workbench";

type TechnicianWorkbenchProps = {
  fullName: string;
  specialty: string;
  complaints: TechnicianComplaint[];
};

type WorkbenchTab = "assigned" | "completed";
type ActiveFilter = "all" | "in_progress" | "assigned";

type StatusUpdateResult = {
  error?: string;
  complaint?: {
    status: ComplaintStatusCode;
    resolutionNote?: string;
  };
  historyEvent?: {
    eventType: string;
    toStatus: ComplaintStatusCode;
    createdAt: string;
    note: string | null;
  };
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function getStatusTitle(event: TechnicianComplaintEvent) {
  if (event.toStatus) {
    return `Status updated to ${complaintStatusLabels[event.toStatus]}`;
  }
  return event.eventType.replaceAll("_", " ");
}

export function TechnicianWorkbench({
  fullName,
  specialty,
  complaints: initialComplaints,
}: TechnicianWorkbenchProps) {
  const [complaints, setComplaints] = useState(initialComplaints);
  const [tab, setTab] = useState<WorkbenchTab>("assigned");
  const [filter, setFilter] = useState<ActiveFilter>("all");
  const initialSelection =
    initialComplaints.find((complaint) => complaint.status === "in_progress") ??
    initialComplaints[0];
  const [selectedId, setSelectedId] = useState(initialSelection?.id ?? "");
  const [notes, setNotes] = useState(
    initialSelection?.status === "resolved"
      ? initialSelection.resolutionNote ?? ""
      : "",
  );
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const activeComplaints = useMemo(
    () =>
      complaints.filter(
        (complaint) =>
          complaint.status === "assigned" ||
          complaint.status === "in_progress",
      ),
    [complaints],
  );
  const completedComplaints = useMemo(
    () =>
      complaints.filter(
        (complaint) =>
          complaint.status === "resolved" || complaint.status === "closed",
      ),
    [complaints],
  );
  const visibleComplaints = useMemo(() => {
    const source =
      tab === "assigned"
        ? activeComplaints
        : completedComplaints;
    if (tab === "completed" || filter === "all") return source;
    return source.filter((complaint) => complaint.status === filter);
  }, [activeComplaints, completedComplaints, filter, tab]);
  const selectedComplaint =
    complaints.find((complaint) => complaint.id === selectedId) ?? null;

  function selectTab(nextTab: WorkbenchTab) {
    setTab(nextTab);
    setFilter("all");
    const source =
      nextTab === "assigned" ? activeComplaints : completedComplaints;
    const nextSelection = source[0];
    setSelectedId(nextSelection?.id ?? "");
    setNotes(
      nextSelection?.status === "resolved"
        ? nextSelection.resolutionNote ?? ""
        : "",
    );
    setMessage("");
    setMessageIsError(false);
  }

  async function saveStatus() {
    if (!selectedComplaint) return;
    const nextStatus =
      selectedComplaint.status === "assigned" ? "in_progress" : "resolved";
    if (nextStatus === "resolved" && !notes.trim()) {
      setMessage("Add a resolution note before marking this repair as Resolved.");
      setMessageIsError(true);
      return;
    }

    setIsSaving(true);
    setMessage("");
    setMessageIsError(false);
    try {
      const response = await fetch(
        `/api/complaints/${selectedComplaint.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus, notes: notes.trim() }),
        },
      );
      const result = (await response.json()) as StatusUpdateResult;
      if (!response.ok || !result.complaint || !result.historyEvent) {
        setMessage(
          result.error ?? "Could not save this update. Please try again.",
        );
        setMessageIsError(true);
        return;
      }

      const newEvent: TechnicianComplaintEvent = {
        id: `${selectedComplaint.id}-${result.historyEvent.createdAt}`,
        eventType: result.historyEvent.eventType,
        toStatus: result.historyEvent.toStatus,
        createdAt: result.historyEvent.createdAt,
        actorName: fullName,
        note: result.historyEvent.note,
      };
      setComplaints((current) =>
        current.map((complaint) =>
          complaint.id === selectedComplaint.id
            ? {
                ...complaint,
                status: result.complaint!.status,
                resolutionNote:
                  result.complaint!.resolutionNote ??
                  complaint.resolutionNote,
                updatedAt: result.historyEvent!.createdAt,
                history: [newEvent, ...complaint.history].slice(0, 5),
              }
            : complaint,
        ),
      );
      setNotes("");
      setMessage(
        nextStatus === "resolved"
          ? "Repair marked as resolved."
          : "Progress update saved.",
      );
      setMessageIsError(false);
      if (nextStatus === "resolved") {
        setTab("completed");
        setFilter("all");
      }
    } catch (error) {
      console.error("Could not save technician complaint update.", error);
      setMessage("Could not save this update. Check your connection and retry.");
      setMessageIsError(true);
    } finally {
      setIsSaving(false);
    }
  }

  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const currentStatusIndex = selectedComplaint
    ? ["assigned", "in_progress", "resolved"].indexOf(
        selectedComplaint.status,
      )
    : -1;
  const targetStatus =
    selectedComplaint?.status === "assigned"
      ? "in_progress"
      : selectedComplaint?.status === "in_progress"
        ? "resolved"
        : null;

  return (
    <main className="technician-page">
      <header className="technician-topbar">
        <Link className="technician-brand" href="/" aria-label="SpotFix home">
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

        <nav className="technician-navigation" aria-label="Technician tasks">
          <button
            className={tab === "assigned" ? "is-current" : ""}
            type="button"
            aria-current={tab === "assigned" ? "page" : undefined}
            onClick={() => selectTab("assigned")}
          >
            My Assigned Tasks <small>{activeComplaints.length}</small>
          </button>
          <button
            className={tab === "completed" ? "is-current" : ""}
            type="button"
            aria-current={tab === "completed" ? "page" : undefined}
            onClick={() => selectTab("completed")}
          >
            Completed <small>{completedComplaints.length}</small>
          </button>
        </nav>

        <div className="technician-header-actions">
          <div className="student-profile">
            <span className="student-profile-avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="student-profile-details">
              <strong>{fullName}</strong>
              <small>{specialty} Technician</small>
            </span>
          </div>
          <LogoutForm buttonClassName="technician-logout" />
        </div>
      </header>

      <section className="technician-content">
        <div className="technician-heading">
          <div>
            <p className="technician-eyebrow">Technician workbench</p>
            <h1>{tab === "assigned" ? "Assigned repairs" : "Completed repairs"}</h1>
          </div>
          <span className="technician-summary-pill">
            {activeComplaints.filter((item) => item.status === "in_progress")
              .length}{" "}
            In Progress ·{" "}
            {activeComplaints.filter((item) => item.status === "assigned")
              .length}{" "}
            Assigned
          </span>
        </div>

        <div className="technician-workspace">
          <section className="technician-task-list" aria-label="Assigned repairs">
            {tab === "assigned" && (
              <div className="technician-filters" aria-label="Filter tasks">
                {(["all", "in_progress", "assigned"] as const).map((value) => (
                  <button
                    className={filter === value ? "is-selected" : ""}
                    key={value}
                    type="button"
                    onClick={() => setFilter(value)}
                  >
                    {value === "all"
                      ? "All"
                      : complaintStatusLabels[value]}
                    <small>
                      {value === "all"
                        ? activeComplaints.length
                        : activeComplaints.filter(
                            (item) => item.status === value,
                          ).length}
                    </small>
                  </button>
                ))}
              </div>
            )}

            {visibleComplaints.length > 0 ? (
              <ul className="technician-task-items">
                {visibleComplaints.map((complaint) => (
                  <li key={complaint.id}>
                    <button
                      className={`technician-task-card ${
                        complaint.id === selectedId ? "is-selected" : ""
                      }`}
                      type="button"
                      onClick={() => {
                        setSelectedId(complaint.id);
                        setNotes(
                          complaint.status === "resolved"
                            ? complaint.resolutionNote ?? ""
                            : "",
                        );
                        setMessage("");
                        setMessageIsError(false);
                      }}
                    >
                      <span className="technician-task-card-top">
                        <strong>{complaint.ticketNo}</strong>
                        <time dateTime={complaint.updatedAt}>
                          {formatDate(complaint.updatedAt)}
                        </time>
                      </span>
                      <strong className="technician-task-title">
                        {complaint.title}
                      </strong>
                      <span className="technician-task-location">
                        {complaint.building}
                        {complaint.room ? ` · ${complaint.room}` : ""}
                      </span>
                      <span className="technician-task-card-bottom">
                        <span
                          className={`technician-priority priority-${complaint.priority ?? "medium"}`}
                        >
                          {complaint.priority ?? "Medium"}
                        </span>
                        <span
                          className={`technician-status student-status-badge ${complaintStatusClasses[complaintStatusLabels[complaint.status]]}`}
                        >
                          {complaintStatusLabels[complaint.status]}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="technician-empty-list">
                {tab === "assigned"
                  ? "No assigned repairs match this filter."
                  : "No completed repairs yet."}
              </p>
            )}
          </section>

          <section
            className="technician-detail-panel"
            aria-label="Active repair workbench"
          >
            {selectedComplaint ? (
              <>
                <div className="technician-detail-header">
                  <div>
                    <p className="technician-eyebrow">Active repair workbench</p>
                    <h2>{selectedComplaint.building}{selectedComplaint.room ? ` ${selectedComplaint.room}` : ""}</h2>
                    <span>{selectedComplaint.ticketNo} · {selectedComplaint.category}</span>
                  </div>
                  <span className="technician-photo-placeholder" aria-hidden="true">
                    Repair
                  </span>
                </div>

                <div className="technician-detail-body">
                  <h3>{selectedComplaint.title}</h3>
                  <div className="technician-reporter-line">
                    <span className={`technician-priority priority-${selectedComplaint.priority ?? "medium"}`}>
                      {selectedComplaint.priority ?? "Medium"}
                    </span>
                    <span>Reported by {selectedComplaint.reporterName}</span>
                    <time dateTime={selectedComplaint.createdAt}>
                      {formatDate(selectedComplaint.createdAt)}
                    </time>
                  </div>
                  <p className="technician-description">
                    {selectedComplaint.description}
                  </p>

                  <section
                    className="technician-attachments"
                    aria-label="Complaint photos"
                  >
                    <h3>Photos from reporter</h3>
                    {selectedComplaint.attachments.length > 0 ||
                    selectedComplaint.photoUrl ? (
                      <ComplaintPhotoGallery
                        complaintId={selectedComplaint.id}
                        attachments={selectedComplaint.attachments}
                        legacyPhotoUrl={selectedComplaint.photoUrl}
                      />
                    ) : (
                      <p>No photos attached to this complaint.</p>
                    )}
                  </section>

                  <ol
                    className="technician-progress"
                    aria-label={`Repair status: ${complaintStatusLabels[selectedComplaint.status]}`}
                  >
                    {(["assigned", "in_progress", "resolved"] as const).map(
                      (status, index) => (
                        <li
                          className={
                            index <= currentStatusIndex ? "is-active" : ""
                          }
                          aria-current={
                            status === selectedComplaint.status
                              ? "step"
                              : undefined
                          }
                          key={status}
                        >
                          <span>{index + 1}. </span>
                          {complaintStatusLabels[status]}
                        </li>
                      ),
                    )}
                  </ol>

                  {targetStatus && (
                    <div className="technician-update-form">
                      <label htmlFor="technician-notes">
                        Work progress / resolution notes
                        {targetStatus === "resolved" && (
                          <span aria-hidden="true"> *</span>
                        )}
                      </label>
                      <textarea
                        id="technician-notes"
                        maxLength={2000}
                        placeholder={
                          targetStatus === "resolved"
                            ? "Describe the repair completed and its outcome..."
                            : "Add an optional progress update..."
                        }
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        aria-required={targetStatus === "resolved"}
                      />
                      <small>
                        {targetStatus === "resolved"
                          ? "A resolution note is required to mark this repair as Resolved."
                          : "Optional. Let the reporter and Unit Head know what work has started."}
                      </small>
                      {message && (
                        <p
                          className={`technician-feedback ${messageIsError ? "is-error" : "is-success"}`}
                          role="status"
                        >
                          {message}
                        </p>
                      )}
                      <div className="technician-form-actions">
                        <span>{notes.length} / 2000</span>
                        <button
                          type="button"
                          onClick={() => {
                            setNotes("");
                            setMessage("");
                              setMessageIsError(false);
                          }}
                          disabled={isSaving || notes.length === 0}
                        >
                          Reset
                        </button>
                        <button
                          className="technician-save-button"
                          type="button"
                          onClick={saveStatus}
                          disabled={isSaving}
                        >
                          {isSaving
                            ? "Saving…"
                            : `Update Status & Log Note`}
                        </button>
                      </div>
                    </div>
                  )}
                  {!targetStatus && message && (
                    <p className="technician-feedback is-success" role="status">
                      {message}
                    </p>
                  )}

                  <section className="technician-history">
                    <div className="technician-history-heading">
                      <h3>Recent ticket logs</h3>
                      <span>{selectedComplaint.history.length} entries</span>
                    </div>
                    {selectedComplaint.history.length > 0 ? (
                      <ol>
                        {selectedComplaint.history.map((event) => (
                          <li key={event.id}>
                            <time dateTime={event.createdAt}>
                              {formatDate(event.createdAt)}
                            </time>
                            <strong>{getStatusTitle(event)}</strong>
                            <span>by {event.actorName}</span>
                            {event.note && <p>{event.note}</p>}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="technician-empty-history">
                        No updates have been recorded yet.
                      </p>
                    )}
                  </section>
                </div>
              </>
            ) : (
              <div className="technician-no-selection">
                <h2>Select a repair</h2>
                <p>Choose a task from the list to view its details and update progress.</p>
                {message && <p role="status">{message}</p>}
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
