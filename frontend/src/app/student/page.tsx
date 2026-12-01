import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoutForm } from "@/components/logout-form";
import { requirePageRole } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Student Reports | SpotFix",
  description: "Review and track your campus facility reports.",
};

const activeReports = [
  { number: "CHP-2026-0048", status: "Submitted", progress: 18 },
  { number: "CHP-2026-0047", status: "In Progress", progress: 64 },
];

const statusStyles = {
  Submitted: "student-submitted",
  "In Progress": "student-in-progress",
  Resolved: "student-resolved",
  Closed: "student-closed",
};

const complaints: {
  number: string;
  title: string;
  location: string;
  category: string;
  status: keyof typeof statusStyles;
  dateTime: string;
  dateLabel: string;
}[] = [
  {
    number: "CHP-2026-0048",
    title: "AC unit leaking heavily above front projector desk",
    location: "Building A, Room A-304",
    category: "AC & HVAC",
    status: "Submitted",
    dateTime: "2026-11-25T08:15",
    dateLabel: "Nov 25, 08:15",
  },
  {
    number: "CHP-2026-0047",
    title: "Two overhead LED panels flickering near row C",
    location: "Computer Lab 202",
    category: "Electrical & Lighting",
    status: "In Progress",
    dateTime: "2026-11-25T09:48",
    dateLabel: "Nov 25, 09:48",
  },
  {
    number: "CHP-2026-0045",
    title: "HDMI wall port fails to detect laptop display signal",
    location: "Building B, Room B-108",
    category: "IT & AV Equipment",
    status: "Resolved",
    dateTime: "2026-11-23T11:15",
    dateLabel: "Nov 23, 11:15",
  },
  {
    number: "CHP-2026-0041",
    title: "Broken hinge on lecture podium cabinet door",
    location: "Auditorium Annex 102",
    category: "Classroom & Furniture",
    status: "Closed",
    dateTime: "2026-11-21T14:58",
    dateLabel: "Nov 21, 14:58",
  },
];

export default function StudentDashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="student-dashboard-page" aria-busy="true">
          Loading your dashboard…
        </main>
      }
    >
      <ProtectedStudentDashboard />
    </Suspense>
  );
}

async function ProtectedStudentDashboard() {
  await requirePageRole("reporter");

  return (
    <main className="student-dashboard-page">
      <header className="student-topbar">
        <Link className="student-brand" href="/" aria-label="SpotFix home">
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

        <nav className="student-navigation" aria-label="Student navigation">
          <span className="student-current-nav" aria-current="page">
            My Complaints
          </span>
        </nav>

        <div className="student-header-actions">
          <button className="student-report-button" type="button">
            <span aria-hidden="true">+</span> Report Issue
          </button>
          <div className="student-profile">
            <span className="student-profile-avatar" aria-hidden="true">
              AM
            </span>
            <span className="student-profile-details">
              <strong>Alex Morgan</strong>
              <small>Reporter</small>
            </span>
          </div>
          <LogoutForm buttonClassName="student-logout-button" />
        </div>
      </header>

      <section className="student-dashboard-content" aria-labelledby="dashboard-title">
        <p className="student-portal-label">Reporter portal</p>
        <h1 className="student-dashboard-title" id="dashboard-title">
          Your campus reports, <em>live</em> in one place
        </h1>

        <section className="student-summary-grid" aria-label="Complaint summary">
          <article className="student-summary-card student-active-card">
            <div className="student-active-count">
              <strong>2</strong>
              <span>Active Complaints</span>
              <small>Tracked live until closed.</small>
            </div>
            <div className="student-active-reports">
              {activeReports.map((report) => (
                <div className="student-active-report" key={report.number}>
                  <div className="student-report-topline">
                    <span>{report.number}</span>
                    <small>{report.status}</small>
                  </div>
                  <div
                    className="student-report-progress"
                    role="img"
                    aria-label={`${report.progress}% complete`}
                  >
                    {Array.from({ length: 6 }, (_, index) => (
                      <span
                        className={
                          index < Math.round(report.progress / 17)
                            ? "student-progress-done"
                            : ""
                        }
                        key={index}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="student-summary-card student-semester-card">
            <p className="student-card-eyebrow">Resolved this semester</p>
            <strong className="student-resolved-count">6</strong>
            <div className="student-semester-progress" aria-hidden="true">
              <span />
            </div>
            <small>75% resolved · 6 of 8 reports closed</small>
          </article>

          <article className="student-summary-card student-update-card">
            <p className="student-card-eyebrow">Latest update</p>
            <strong className="student-update-time">14 mins ago</strong>
            <p className="student-update-message">
              CHP-2026-0047 moved to In Progress.
            </p>
            <span className="student-assignee">
              <span aria-hidden="true">PH</span>
              Pak Hendra
            </span>
          </article>
        </section>

        <div className="student-filter-bar">
          <div className="student-filter-group" aria-label="Complaint filters">
            <button className="student-active-filter" type="button">
              All 8
            </button>
            <button type="button">Active 2</button>
            <button type="button">Resolved &amp; Closed 6</button>
          </div>
          <div className="student-result-controls">
            <span>Showing 4 of 8 complaints</span>
            <button className="student-sort-button" type="button">
              Newest first <span aria-hidden="true">⌄</span>
            </button>
          </div>
        </div>

        <section className="student-complaint-list" aria-label="Your complaints">
          {complaints.map((complaint) => (
            <article className="student-complaint-row" key={complaint.number}>
              <div className="student-complaint-main">
                <span className="student-complaint-number">
                  {complaint.number}
                </span>
                <div className="student-complaint-details">
                  <h2>{complaint.title}</h2>
                  <p>
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path
                        d="M13 6.7c0 3.4-5 7.3-5 7.3S3 10.1 3 6.7a5 5 0 1 1 10 0Z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                      />
                      <circle cx="8" cy="6.5" r="1.5" fill="currentColor" />
                    </svg>
                    {complaint.location}
                  </p>
                </div>
              </div>
              <span className="student-category">{complaint.category}</span>
              <span
                className={`student-status-badge ${statusStyles[complaint.status]}`}
              >
                {complaint.status}
              </span>
              <time
                className="student-complaint-date"
                dateTime={complaint.dateTime}
              >
                {complaint.dateLabel}
              </time>
              <span className="student-row-arrow" aria-hidden="true">
                ›
              </span>
            </article>
          ))}
        </section>
      </section>
    </main>
  );
}
