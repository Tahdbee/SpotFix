import Link from "next/link";
import { LogoutForm } from "@/components/logout-form";

type UnitHeadHeaderProps = {
  fullName: string;
  complaintCount?: number;
  activePage?: "overview" | "complaints" | "technicians";
};

export function UnitHeadHeader({
  fullName,
  complaintCount,
  activePage = "overview",
}: UnitHeadHeaderProps) {
  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <header className="unit-head-topbar">
      <Link className="unit-head-brand" href="/" aria-label="SpotFix home">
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

      <nav className="unit-head-navigation" aria-label="Unit Head navigation">
        <Link
          className={
            activePage === "overview"
              ? "unit-head-nav-current"
              : "unit-head-nav-link"
          }
          href="/unit-head"
          aria-current={activePage === "overview" ? "page" : undefined}
        >
          Overview
        </Link>
        <Link
          className={
            activePage === "complaints"
              ? "unit-head-nav-current"
              : "unit-head-nav-link"
          }
          href="/unit-head/complaints"
          aria-current={activePage === "complaints" ? "page" : undefined}
        >
          All Complaints
          {complaintCount !== undefined && <small>{complaintCount}</small>}
        </Link>
        <Link
          className={
            activePage === "technicians"
              ? "unit-head-nav-current"
              : "unit-head-nav-link"
          }
          href="/unit-head/technicians"
          aria-current={activePage === "technicians" ? "page" : undefined}
        >
          Technicians
        </Link>
      </nav>

      <div className="unit-head-header-actions">
        <div className="student-profile">
          <span className="student-profile-avatar" aria-hidden="true">
            {initials}
          </span>
          <span className="student-profile-details">
            <strong>{fullName}</strong>
            <small>Unit Head</small>
          </span>
        </div>
        <LogoutForm buttonClassName="unit-head-logout" />
      </div>
    </header>
  );
}
