import Link from "next/link";
import { LogoutForm } from "@/components/logout-form";

type RoleLandingProps = {
  roleLabel: string;
};

export function RoleLanding({ roleLabel }: RoleLandingProps) {
  return (
    <main className="role-home">
      <header className="role-home-header">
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
        <LogoutForm buttonClassName="role-logout-button" />
      </header>

      <section className="role-home-card">
        <h1>Role: {roleLabel}</h1>
      </section>
    </main>
  );
}
