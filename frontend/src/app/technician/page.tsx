import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePageRole } from "@/lib/auth";
import { TechnicianWorkbench } from "@/components/technician-workbench";
import { getTechnicianWorkbenchData } from "@/lib/technician-workbench";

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
  const session = await requirePageRole("technician");
  const { profile, complaints } = await getTechnicianWorkbenchData(
    session.userId,
  );
  return (
    <TechnicianWorkbench
      fullName={profile.fullName}
      specialty={profile.specialty}
      complaints={complaints}
    />
  );
}
