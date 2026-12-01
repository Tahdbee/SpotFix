import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = {
  title: "Register | SpotFix",
  description: "Create a SpotFix campus facilities account.",
};

export default function RegisterPage() {
  return (
    <AuthShell labelledBy="register-title">
      <div className="auth-card register-card">
        <h2 id="register-title">
          Register <em>Now</em>
        </h2>
        <p className="auth-intro register-intro">
          Report campus damage, follow repairs and manage tickets with your
          assigned role.
        </p>

        <div className="auth-fields register-fields">
          <label htmlFor="full-name">Full Name</label>
          <input
            id="full-name"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
          />

          <label htmlFor="student-id">Student ID (NIM)</label>
          <input
            id="student-id"
            name="studentId"
            type="text"
            placeholder="Your student ID"
          />

          <label htmlFor="university-email">President University Email</label>
          <input
            className="recognized-email"
            id="university-email"
            name="email"
            type="email"
            autoComplete="email"
            aria-describedby="register-email-note"
            placeholder="name@student.president.ac.id"
          />
          <p className="register-email-note" id="register-email-note">
            <span aria-hidden="true">✓</span>
            Campus email accounts are assigned the Reporter role.
          </p>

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
            placeholder="••••••••••"
          />
        </div>

        <div className="register-role-note">
          <span className="role-chip active">Reporter</span>
          <p>
            New accounts are Reporters. Staff, technicians and unit head
            accounts are created by the Facilities admin.
          </p>
        </div>

        <button className="signin-button register-button" type="button">
          Register <span aria-hidden="true">→</span>
        </button>
        <p className="register-footer">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </AuthShell>
  );
}
