"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function RegisterForm() {
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.get("fullName"),
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      const result: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setError(
          isRecord(result) && typeof result.error === "string"
            ? result.error
            : "Unable to create your account right now. Please try again.",
        );
        return;
      }

      if (!isRecord(result) || typeof result.redirectTo !== "string") {
        setError("Unable to create your account right now. Please try again.");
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
    <div className="auth-card register-card">
      <h2 id="register-title">
        Register <em>Now</em>
      </h2>
      <p className="auth-intro register-intro">
        Report campus damage, follow repairs and manage tickets with your
        assigned role.
      </p>

      <form method="post" onSubmit={handleSubmit}>
        <div className="auth-fields register-fields">
          <label htmlFor="full-name">Full Name</label>
          <input
            id="full-name"
            name="fullName"
            type="text"
            autoComplete="name"
            maxLength={120}
            required
            placeholder="Your full name"
          />

          <label htmlFor="university-email">President University Email</label>
          <input
            id="university-email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            required
            placeholder="name@student.president.ac.id"
          />

          <div className="password-label-row">
            <label htmlFor="register-password">Password</label>
            <span id="password-hint">Min. 8 characters</span>
          </div>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-describedby="password-hint"
            minLength={8}
            maxLength={1024}
            required
            placeholder="••••••••••"
          />
        </div>

        <div className="register-role-note">
          <span className="role-chip active">Reporter</span>
          <p>
            New accounts are given the Reporters role.
          </p>
        </div>

        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}
        <button
          className="signin-button register-button"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Creating account..." : "Register"}
          <span aria-hidden="true">→</span>
        </button>
      </form>

      <p className="register-footer">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </div>
  );
}
