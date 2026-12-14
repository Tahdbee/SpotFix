"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { UnitHeadManagedTechnician } from "@/lib/unit-head-technicians";

type FormMode =
  | { kind: "create" }
  | { kind: "edit"; technicianId: string }
  | { kind: "password"; technicianId: string };

type Feedback = { kind: "success" | "error"; message: string };

const emptyFields = {
  fullName: "",
  email: "",
  specialty: "",
  password: "",
  confirmPassword: "",
};

function isManagedTechnician(
  value: unknown,
): value is UnitHeadManagedTechnician {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const technician = value as Record<string, unknown>;
  return (
    typeof technician.id === "string" &&
    typeof technician.fullName === "string" &&
    typeof technician.email === "string" &&
    typeof technician.specialty === "string" &&
    typeof technician.isActive === "boolean" &&
    typeof technician.totalComplaints === "number" &&
    typeof technician.openComplaints === "number" &&
    typeof technician.completedComplaints === "number" &&
    Array.isArray(technician.categoryCounts) &&
    technician.categoryCounts.every(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        "category" in entry &&
        typeof entry.category === "string" &&
        "count" in entry &&
        typeof entry.count === "number",
    )
  );
}

export function UnitHeadTechnicianManager({
  initialTechnicians,
}: {
  initialTechnicians: UnitHeadManagedTechnician[];
}) {
  const [technicians, setTechnicians] = useState(initialTechnicians);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<FormMode | null>(null);
  const [fields, setFields] = useState(emptyFields);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDeactivation, setPendingDeactivation] = useState<string | null>(
    null,
  );
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  const filteredTechnicians = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return technicians;
    }
    return technicians.filter((technician) =>
      [
        technician.fullName,
        technician.email,
        technician.specialty,
        ...technician.categoryCounts.map((entry) => entry.category),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [search, technicians]);

  const totals = useMemo(
    () =>
      technicians.reduce(
        (result, technician) => ({
          total: result.total + technician.totalComplaints,
          open: result.open + technician.openComplaints,
          completed: result.completed + technician.completedComplaints,
        }),
        { total: 0, open: 0, completed: 0 },
      ),
    [technicians],
  );

  function openForm(nextMode: FormMode) {
    const technician =
      "technicianId" in nextMode
        ? technicians.find((entry) => entry.id === nextMode.technicianId)
        : undefined;
    setMode(nextMode);
    setFields(
      nextMode.kind === "create"
        ? emptyFields
        : {
            fullName: technician?.fullName ?? "",
            email: technician?.email ?? "",
            specialty: technician?.specialty ?? "",
            password: "",
            confirmPassword: "",
          },
    );
    setFeedback(null);
  }

  function closeForm() {
    setMode(null);
    setFields(emptyFields);
    setFeedback(null);
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mode) {
      return;
    }

    setSaving(true);
    setFeedback(null);
    const isPasswordForm = mode.kind === "password";
    const endpoint =
      mode.kind === "create"
        ? "/api/unit-head/technicians"
        : `/api/unit-head/technicians/${mode.technicianId}${isPasswordForm ? "/password" : ""}`;
    const payload =
      mode.kind === "create"
        ? fields
        : mode.kind === "edit"
          ? {
              fullName: fields.fullName,
              email: fields.email,
              specialty: fields.specialty,
            }
          : {
              password: fields.password,
              confirmPassword: fields.confirmPassword,
            };

    try {
      const response = await fetch(endpoint, {
        method: mode.kind === "create" ? "POST" : isPasswordForm ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const errorMessage =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Unable to save these account changes.";
        throw new Error(errorMessage);
      }

      if (mode.kind === "create") {
        const created =
          typeof result === "object" &&
          result !== null &&
          "technician" in result
            ? result.technician
            : null;
        if (isManagedTechnician(created)) {
          setTechnicians((current) =>
            [...current, created].sort((a, b) =>
              a.fullName.localeCompare(b.fullName),
            ),
          );
        }
        closeForm();
        setFeedback({
          kind: "success",
          message: "Technician account created. They must change the temporary password at first sign-in.",
        });
      } else if (mode.kind === "edit") {
        setTechnicians((current) =>
          current.map((technician) =>
            technician.id === mode.technicianId
              ? {
                  ...technician,
                  fullName: fields.fullName.trim(),
                  email: fields.email.trim().toLowerCase(),
                  specialty: fields.specialty.trim(),
                }
              : technician,
          ),
        );
        closeForm();
        setFeedback({ kind: "success", message: "Technician details updated." });
      } else {
        closeForm();
        setFeedback({
          kind: "success",
          message: "Temporary password reset. The technician must change it at next sign-in.",
        });
      }
    } catch (error) {
      setFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to save these account changes.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function updateActiveStatus(technician: UnitHeadManagedTechnician) {
    const nextIsActive = !technician.isActive;
    setUpdatingStatus(technician.id);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/unit-head/technicians/${technician.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: nextIsActive }),
        },
      );
      const result: unknown = await response.json();
      if (!response.ok) {
        const errorMessage =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Unable to update the technician account.";
        throw new Error(errorMessage);
      }
      setTechnicians((current) =>
        current.map((entry) =>
          entry.id === technician.id
            ? { ...entry, isActive: nextIsActive }
            : entry,
        ),
      );
      setPendingDeactivation(null);
      setFeedback({
        kind: "success",
        message: nextIsActive
          ? `${technician.fullName}'s account is active again.`
          : `${technician.fullName}'s account was deactivated.`,
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to update the technician account.",
      });
    } finally {
      setUpdatingStatus(null);
    }
  }

  const formTitle =
    mode?.kind === "create"
      ? "Create technician account"
      : mode?.kind === "edit"
        ? "Edit technician details"
        : mode?.kind === "password"
          ? `Set temporary password for ${
              technicians.find((entry) => entry.id === mode.technicianId)
                ?.fullName ?? "technician"
            }`
          : "";

  return (
    <>
      <div className="unit-head-page-heading unit-head-technicians-heading">
        <div>
          <p className="unit-head-eyebrow">Facilities administration</p>
          <h1>
            Technician <em>directory</em>
          </h1>
          <p>Manage technician accounts, specialties, access, and workload.</p>
        </div>
        <button
          className="unit-head-technician-add"
          type="button"
          onClick={() => openForm({ kind: "create" })}
        >
          <span aria-hidden="true">+</span> Add technician
        </button>
      </div>

      <div className="unit-head-technician-metrics" aria-label="Technician workload totals">
        <article>
          <span>Technicians</span>
          <strong>{technicians.length}</strong>
          <small>{technicians.filter((entry) => entry.isActive).length} active accounts</small>
        </article>
        <article>
          <span>Open assignments</span>
          <strong>{totals.open}</strong>
          <small>Assigned or in progress</small>
        </article>
        <article>
          <span>Completed work</span>
          <strong>{totals.completed}</strong>
          <small>{totals.total} total assignments</small>
        </article>
      </div>

      {feedback && (
        <p
          className={`unit-head-technician-feedback is-${feedback.kind}`}
          role={feedback.kind === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </p>
      )}

      {mode && (
        <section
          className="unit-head-panel unit-head-technician-form-panel"
          aria-labelledby="unit-head-technician-form-title"
        >
          <div className="unit-head-panel-heading">
            <div>
              <h2 id="unit-head-technician-form-title">{formTitle}</h2>
              <p>
                {mode.kind === "password"
                  ? "The technician will be signed out and required to choose a new password."
                  : mode.kind === "create"
                    ? "New accounts can only be created by a Unit Head."
                    : "Update the technician's contact details and specialty."}
              </p>
            </div>
            <button
              className="unit-head-technician-cancel"
              type="button"
              onClick={closeForm}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
          <form
            className="unit-head-technician-form"
            onSubmit={submitForm}
            noValidate
          >
            {mode.kind !== "password" && (
              <>
                <label>
                  Full name
                  <input
                    autoComplete="name"
                    maxLength={120}
                    name="fullName"
                    onChange={(event) =>
                      setFields((current) => ({
                        ...current,
                        fullName: event.target.value,
                      }))
                    }
                    required
                    value={fields.fullName}
                  />
                </label>
                <label>
                  Email address
                  <input
                    autoComplete="email"
                    maxLength={254}
                    name="email"
                    onChange={(event) =>
                      setFields((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                    required
                    type="email"
                    value={fields.email}
                  />
                </label>
                <label>
                  Specialty
                  <input
                    maxLength={100}
                    name="specialty"
                    onChange={(event) =>
                      setFields((current) => ({
                        ...current,
                        specialty: event.target.value,
                      }))
                    }
                    placeholder="e.g. Electrical, Plumbing"
                    required
                    value={fields.specialty}
                  />
                </label>
              </>
            )}
            {(mode.kind === "create" || mode.kind === "password") && (
              <>
              <label>
                {mode.kind === "create" ? "Temporary password" : "New temporary password"}
                <input
                  autoComplete="new-password"
                  maxLength={72}
                  minLength={12}
                  name="password"
                  onChange={(event) =>
                    setFields((current) => ({
                      ...current,
                      password: event.target.value,
                    }))
                  }
                  required
                  type="password"
                  value={fields.password}
                />
                <small>Use 12–72 UTF-8 bytes. The technician must change it after signing in.</small>
              </label>
              <label>
                Confirm temporary password
                <input
                  autoComplete="new-password"
                  maxLength={72}
                  minLength={12}
                  name="confirmPassword"
                  onChange={(event) =>
                    setFields((current) => ({
                      ...current,
                      confirmPassword: event.target.value,
                    }))
                  }
                  required
                  type="password"
                  value={fields.confirmPassword}
                />
              </label>
              </>
            )}
            <div className="unit-head-technician-form-actions">
              <button
                className="unit-head-technician-save"
                disabled={saving}
                type="submit"
              >
                {saving
                  ? "Saving…"
                  : mode.kind === "create"
                    ? "Create account"
                    : mode.kind === "password"
                      ? "Reset password"
                      : "Save changes"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="unit-head-list-panel unit-head-technician-directory">
        <div className="unit-head-technician-directory-heading">
          <div>
            <h2>All technicians</h2>
            <p>Passwords are never shown. Use a temporary password to reset access.</p>
          </div>
          <label className="unit-head-technician-search">
            <span aria-hidden="true">⌕</span>
            <span className="sr-only">Search technicians</span>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, specialty, category…"
              type="search"
              value={search}
            />
          </label>
        </div>
        {filteredTechnicians.length > 0 ? (
          <div className="unit-head-technician-cards">
            {filteredTechnicians.map((technician) => (
              <article
                className={`unit-head-technician-card${technician.isActive ? "" : " is-inactive"}`}
                key={technician.id}
              >
                <div className="unit-head-technician-identity">
                  <span className="student-profile-avatar" aria-hidden="true">
                    {technician.fullName
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div>
                    <h3>{technician.fullName}</h3>
                    <a href={`mailto:${technician.email}`}>{technician.email}</a>
                  </div>
                  <span
                    className={`unit-head-technician-state${technician.isActive ? " is-active" : " is-inactive"}`}
                  >
                    {technician.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="unit-head-technician-facts">
                  <div>
                    <span>Specialty</span>
                    <strong>{technician.specialty}</strong>
                  </div>
                  <div>
                    <span>Workload</span>
                    <strong>
                      {technician.openComplaints} open · {technician.completedComplaints} completed
                    </strong>
                    <small>{technician.totalComplaints} assigned complaints total</small>
                  </div>
                </div>

                <div className="unit-head-technician-categories">
                  <span>Complaint categories</span>
                  {technician.categoryCounts.length > 0 ? (
                    <ul>
                      {technician.categoryCounts.map((entry) => (
                        <li key={entry.category}>
                          {entry.category} <b>{entry.count}</b>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>No assigned complaint history yet.</p>
                  )}
                </div>

                {pendingDeactivation === technician.id && (
                  <div className="unit-head-technician-confirm">
                    <p>
                      Deactivate this account? The technician will be signed out and
                      cannot log in.
                    </p>
                    <button
                      disabled={updatingStatus === technician.id}
                      onClick={() => void updateActiveStatus(technician)}
                      type="button"
                    >
                      Confirm deactivation
                    </button>
                    <button
                      onClick={() => setPendingDeactivation(null)}
                      type="button"
                    >
                      Keep active
                    </button>
                  </div>
                )}

                <div className="unit-head-technician-actions">
                  <button
                    onClick={() =>
                      openForm({ kind: "edit", technicianId: technician.id })
                    }
                    type="button"
                  >
                    Edit details
                  </button>
                  <button
                    onClick={() =>
                      openForm({ kind: "password", technicianId: technician.id })
                    }
                    type="button"
                  >
                    Reset password
                  </button>
                  {technician.isActive ? (
                    <button
                      className="is-danger"
                      onClick={() => setPendingDeactivation(technician.id)}
                      type="button"
                    >
                      Deactivate
                    </button>
                  ) : (
                    <button
                      disabled={updatingStatus === technician.id}
                      onClick={() => void updateActiveStatus(technician)}
                      type="button"
                    >
                      {updatingStatus === technician.id ? "Updating…" : "Reactivate"}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="unit-head-technician-empty">
            <strong>
              {technicians.length === 0
                ? "No technician accounts yet"
                : "No technicians match that search"}
            </strong>
            <p>
              {technicians.length === 0
                ? "Create an account to give a technician access to assigned repairs."
                : "Try searching by a different name, specialty, or category."}
            </p>
          </div>
        )}
      </section>
    </>
  );
}
