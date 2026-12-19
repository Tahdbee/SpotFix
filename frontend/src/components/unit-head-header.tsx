import Link from "next/link";
import { LogoutForm } from "@/components/logout-form";
import { SpotfixLogo } from "./spotfix-logo";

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
        <SpotfixLogo />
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
