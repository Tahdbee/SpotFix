import Link from "next/link";
import { LogoutForm } from "@/components/logout-form";
import { SpotfixLogo } from "./spotfix-logo";

type RoleLandingProps = {
  roleLabel: string;
};

export function RoleLanding({ roleLabel }: RoleLandingProps) {
  return (
    <main className="role-home">
      <header className="role-home-header">
        <Link className="brand" href="/" aria-label="SpotFix home">
          <SpotfixLogo />
        </Link>
        <LogoutForm buttonClassName="role-logout-button" />
      </header>

      <section className="role-home-card">
        <h1>Role: {roleLabel}</h1>
      </section>
    </main>
  );
}
