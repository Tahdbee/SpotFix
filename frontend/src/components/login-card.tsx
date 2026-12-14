"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

const roles = ["Reporter", "Technician", "Unit Head"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function LoginCard() {
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      const result: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setError(
          isRecord(result) && typeof result.error === "string"
            ? result.error
            : "Unable to sign in right now. Please try again.",
        );
        return;
      }

      if (!isRecord(result) || typeof result.redirectTo !== "string") {
        setError("Unable to sign in right now. Please try again.");
        return;
      }

      window.location.assign(result.redirectTo);
    } catch {
      setError("Could not reach SpotFix. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-card">
      <h2 id="signin-title">
        Welcome <em>back</em>
      </h2>
      <p className="auth-intro">
        Sign in with your campus email to report, triage or track facility
        issues.
      </p>

      <form method="post" onSubmit={handleSubmit}>
        <div className="auth-fields">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            required
            placeholder="name@student.president.ac.id"
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={1024}
            required
            placeholder="Password"
          />
        </div>

        <div className="auth-secondary-actions">
          <Link className="auth-secondary-link" href="/register">
            Register?
          </Link>
        </div>
        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="signin-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Sign in to SpotFix"}
        </button>
      </form>

      {/* <div className="role-preview">
        <p>Quick role preview (UAT)</p>
        <div className="role-list" aria-label="Example user roles">
          {roles.map((role) => (
            <span
              className={`role-chip${role === "Reporter" ? " active" : ""}`}
              key={role}
            >
              {role}
            </span>
          ))}
        </div>
      </div> */}
    </div>
  );
}
