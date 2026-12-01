import type { ReactNode } from "react";
import Link from "next/link";

type AuthShellProps = {
  children: ReactNode;
  labelledBy: string;
};

export function AuthShell({ children, labelledBy }: AuthShellProps) {
  return (
    <main className="page-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="SpotFix home">
          <span className="brand-mark" aria-hidden="true">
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

        <div className="campus-badge">
          <span className="campus-dot" aria-hidden="true" />
          <span>Campus Facilities Unit</span>
          <span className="campus-divider" aria-hidden="true">
            ·
          </span>
          <strong>President University</strong>
        </div>
      </header>

      <div className="login-layout">
        <section className="story-panel" aria-labelledby="story-title">
          <div className="story-copy">
            <p className="eyebrow">Facility complaints, tracked</p>
            <h1 id="story-title">
              Every campus spot,
              <br />
              <em>fixed</em> with clarity.
            </h1>
            <p className="story-description">
              Report a broken light, a leaking AC or a stuck door. Campus
              Facilities triages it, assigns a technician and keeps you posted
              until it is closed.
            </p>
          </div>

          <div className="feature-cards">
            <article
              className="ticket-card"
              aria-label="Example facility report"
            >
              <div className="ticket-topline">
                <span className="ticket-number">CHP-2026-0047</span>
                <span className="ticket-status">
                  <span aria-hidden="true" />
                  In Progress
                </span>
              </div>
              <h2>Two overhead LED panels flickering near row C</h2>
              <p className="ticket-location">
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    d="M13 6.7c0 3.4-5 7.3-5 7.3S3 10.1 3 6.7a5 5 0 1 1 10 0Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <circle cx="8" cy="6.5" r="1.5" fill="currentColor" />
                </svg>
                Computer Lab 202 · Electrical &amp; Lighting
              </p>
              <div className="ticket-progress" aria-hidden="true">
                <span />
              </div>
              <p className="ticket-footnote">
                Step 3 of 5 · Assigned to Pak Hendra
              </p>
            </article>

            <article className="tracking-card">
              <strong>100%</strong>
              <span>Centralized tracking</span>
              <small>Every report in one queue</small>
            </article>
          </div>

          <div className="workflow-strip" aria-label="Report status flow">
            <span className="workflow-step submitted">
              <span aria-hidden="true">✓</span> Submitted
            </span>
            <span className="workflow-arrow" aria-hidden="true">
              →
            </span>
            <span className="workflow-step assigned">
              <span aria-hidden="true">↗</span> Assigned
            </span>
            <span className="workflow-arrow" aria-hidden="true">
              →
            </span>
            <span className="workflow-step resolved">
              <span aria-hidden="true">✓</span> Resolved
            </span>
          </div>
        </section>

        <section className="auth-panel" aria-labelledby={labelledBy}>
          {children}
        </section>
      </div>
    </main>
  );
}
