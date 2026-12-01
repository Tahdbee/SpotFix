import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePageRole } from "@/lib/auth";
import { RoleLanding } from "@/components/role-landing";

export const metadata: Metadata = {
  title: "Technician | SpotFix",
};

export default function TechnicianPage() {
  return (
    <Suspense
      fallback={
        <main className="role-home" aria-busy="true">
          Checking your session…
        </main>
      }
    >
      <ProtectedTechnicianPage />
    </Suspense>
  );
}

async function ProtectedTechnicianPage() {
  await requirePageRole("technician");

  return <RoleLanding roleLabel="Technicians" />;
}
