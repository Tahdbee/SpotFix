"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function TechnicianPasswordChange() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    if (
      new TextEncoder().encode(newPassword).length < 12 ||
      new TextEncoder().encode(newPassword).length > 72
    ) {
      setError("Choose a password between 12 and 72 UTF-8 bytes.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword, confirmPassword }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Unable to change your password.";
        throw new Error(message);
      }
      router.replace("/technician");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to change your password.",
      );
      setSaving(false);
    }
  }

  return (
    <section className="technician-password-panel">
      <div>
        <p className="technician-eyebrow">Account security</p>
        <h1>Choose a new password</h1>
        <p>
          Your Unit Head provided a temporary password. Replace it now to
          continue to your assigned repairs.
        </p>
      </div>
      <form onSubmit={submit} noValidate>
        <label>
          New password
          <input
            autoComplete="new-password"
            maxLength={72}
            minLength={12}
            onChange={(event) => setNewPassword(event.target.value)}
            required
            type="password"
            value={newPassword}
          />
        </label>
        <label>
          Confirm new password
          <input
            autoComplete="new-password"
            maxLength={72}
            minLength={12}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            type="password"
            value={confirmPassword}
          />
        </label>
        <small>Use 12–72 UTF-8 bytes. Do not share your password with anyone.</small>
        {error && <p className="technician-password-error" role="alert">{error}</p>}
        <button disabled={saving} type="submit">
          {saving ? "Updating password…" : "Change password"}
        </button>
      </form>
    </section>
  );
}
