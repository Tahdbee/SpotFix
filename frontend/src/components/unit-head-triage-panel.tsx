"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type {
  ComplaintPriorityCode,
  UnitHeadTechnician,
} from "@/lib/unit-head-complaints";

type UnitHeadTriagePanelProps = {
  complaintId: string;
  currentPriority: ComplaintPriorityCode | null;
  currentTechnicianId: string | null;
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
  currentPriority,
  currentTechnicianId,
  technicians,
}: UnitHeadTriagePanelProps) {
  const [priority, setPriority] = useState(currentPriority ?? "");
  const [technicianId, setTechnicianId] = useState(currentTechnicianId ?? "");
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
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
          body: JSON.stringify({ priority, assignedTechnicianId: technicianId }),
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
        <h2>Triage &amp; Assignment</h2>
        <span>Update priority and owner</span>
      </div>
      <form className="unit-head-triage-form" onSubmit={saveAssignment}>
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

        <button
          className="unit-head-save-assignment"
          type="submit"
          disabled={isSaving || technicians.length === 0}
        >
          {isSaving ? "Saving…" : "Save Priority & Assign"}
        </button>
      </form>
    </section>
  );
}
