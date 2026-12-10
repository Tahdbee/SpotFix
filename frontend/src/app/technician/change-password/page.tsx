import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LogoutForm } from "@/components/logout-form";
import { TechnicianPasswordChange } from "@/components/technician-password-change";
import { getSession, roleDestinations } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Change Password | SpotFix",
};

export default function TechnicianChangePasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="technician-page" aria-busy="true">
          Checking your account…
        </main>
      }
    >
      <ProtectedTechnicianChangePasswordPage />
    </Suspense>
  );
}

async function ProtectedTechnicianChangePasswordPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "technician") {
    redirect(roleDestinations[session.role]);
  }
  if (!session.passwordChangeRequired) {
    redirect("/technician");
  }

  return (
    <main className="technician-page technician-password-page">
      <header className="technician-topbar">
        <Link className="technician-brand" href="/" aria-label="SpotFix home">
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
        <p>Technician account setup</p>
        <LogoutForm buttonClassName="technician-logout" />
      </header>
      <TechnicianPasswordChange />
    </main>
  );
}
