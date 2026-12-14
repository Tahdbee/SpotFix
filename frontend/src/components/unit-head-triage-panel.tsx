"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  isComplaintAssignmentLocked,
  type ComplaintStatusCode,
} from "@/lib/complaint-status";
import type {
  ComplaintPriorityCode,
  UnitHeadTechnician,
} from "@/lib/unit-head-complaints";

type UnitHeadTriagePanelProps = {
  complaintId: string;
  complaintStatus: ComplaintStatusCode;
  currentPriority: ComplaintPriorityCode | null;
  currentTechnicianId: string | null;
  currentTechnicianName: string | null;
  technicians: UnitHeadTechnician[];
};

const priorityOptions: {
  value: ComplaintPriorityCode;
  label: string;
}[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

type UpdateResult = {
  error?: string;
};

export function UnitHeadTriagePanel({
  complaintId,
  complaintStatus,
  currentPriority,
  currentTechnicianId,
  currentTechnicianName,
  technicians,
}: UnitHeadTriagePanelProps) {
  const assignmentLocked = isComplaintAssignmentLocked(complaintStatus);
  const [priority, setPriority] = useState(currentPriority ?? "");
  const [technicianId, setTechnicianId] = useState(currentTechnicianId ?? "");
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [hasAssignment, setHasAssignment] = useState(
    Boolean(currentPriority && currentTechnicianId),
  );
  const [isEditing, setIsEditing] = useState(
    !assignmentLocked && !(currentPriority && currentTechnicianId),
  );
  const router = useRouter();

  async function saveAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!priority || !technicianId) {
      setMessage("Choose a priority and an active technician.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(
        `/api/complaints/${encodeURIComponent(complaintId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ priority, assignedTo: technicianId }),
        },
      );
      const result = (await response.json()) as UpdateResult;
      if (!response.ok) {
        setMessage(
          result.error ?? "Could not save this assignment. Please try again.",
        );
        return;
      }

      setMessage("Priority and technician assignment saved.");
      setHasAssignment(true);
      setIsEditing(false);
      router.refresh();
    } catch {
      setMessage("Could not reach SpotFix. Check your connection and retry.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="unit-head-panel unit-head-triage-panel">
      <div className="unit-head-panel-heading">
        <h2>
          {hasAssignment
            ? "Current Assignment"
            : assignmentLocked
              ? "Assignment Locked"
              : "Triage &amp; Assignment"}
        </h2>
        <span>
          {assignmentLocked
            ? "Assignment is locked after work starts"
            : hasAssignment
              ? "Review the assigned technician and priority"
              : "Set priority and assign a technician"}
        </span>
      </div>
      {(hasAssignment && !isEditing) || assignmentLocked ? (
        <div className="unit-head-assignment-summary">
          {hasAssignment ? (
            <>
              <div className="unit-head-assignment-fact">
                <span>Assigned technician</span>
                <strong>
                  {technicians.find(
                    (technician) => technician.id === technicianId,
                  )?.fullName ??
                    currentTechnicianName ??
                    "Assigned technician"}
                </strong>
              </div>
              <div className="unit-head-assignment-fact">
                <span>Priority</span>
                <strong>
                  <span className={`unit-head-priority unit-priority-${priority}`}>
                    {priorityOptions.find((option) => option.value === priority)
                      ?.label ?? priority}
                  </span>
                </strong>
              </div>
            </>
          ) : (
            <p>No assignment is recorded for this complaint.</p>
          )}
          {assignmentLocked && (
            <p className="unit-head-assignment-locked" role="note">
              This complaint has progressed beyond the assignment stage.
              Assignment and priority can no longer be changed.
            </p>
          )}
          {message && (
            <p className="unit-head-triage-message is-success" role="status">
              {message}
            </p>
          )}
          {!assignmentLocked && (
            <button
              className="unit-head-change-assignment"
              type="button"
              onClick={() => {
                setMessage("");
                setIsEditing(true);
              }}
            >
              Change assignment
            </button>
          )}
        </div>
      ) : (
        <form
          className="unit-head-triage-form"
          id="unit-head-triage-form"
          onSubmit={saveAssignment}
        >
          <fieldset className="unit-head-priority-choices">
            <legend>Priority</legend>
            <div>
              {priorityOptions.map((option) => (
                <label
                  className={[
                    "unit-head-priority-choice",
                    `unit-priority-${option.value}`,
                    priority === option.value ? "is-selected" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  key={option.value}
                >
                  <input
                    type="radio"
                    name="priority"
                    value={option.value}
                    checked={priority === option.value}
                    onChange={() => setPriority(option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="unit-head-technician-field">
            <label htmlFor="assigned-technician">Assign technician</label>
            <select
              id="assigned-technician"
              value={technicianId}
              onChange={(event) => setTechnicianId(event.target.value)}
              disabled={technicians.length === 0}
            >
              <option value="">Select a technician</option>
              {technicians.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.fullName} · {technician.specialty}
                </option>
              ))}
            </select>
            {technicians.length === 0 && (
              <small>No active technicians are available to assign.</small>
            )}
          </div>

          {message && (
            <p
              className={`unit-head-triage-message ${
                message.includes("saved") ? "is-success" : "is-error"
              }`}
              role={message.includes("saved") ? "status" : "alert"}
            >
              {message}
            </p>
          )}

          <div className="unit-head-assignment-actions">
            {hasAssignment && (
              <button
                className="unit-head-cancel-assignment"
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setPriority(currentPriority ?? "");
                  setTechnicianId(currentTechnicianId ?? "");
                  setMessage("");
                  setIsEditing(false);
                }}
              >
                Cancel
              </button>
            )}
            <button
              className="unit-head-save-assignment"
              type="submit"
              disabled={isSaving || technicians.length === 0}
            >
              {isSaving
                ? "Saving…"
                : hasAssignment
                  ? "Save Changes"
                  : "Save Priority & Assign"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
