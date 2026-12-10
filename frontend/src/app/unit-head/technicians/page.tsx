import type { Metadata } from "next";
import { Suspense } from "react";
import { UnitHeadHeader } from "@/components/unit-head-header";
import { UnitHeadTechnicianManager } from "@/components/unit-head-technician-manager";
import { requirePageRole } from "@/lib/auth";
import { getUnitHeadProfile } from "@/lib/unit-head-complaints";
import { listManagedTechnicians } from "@/lib/unit-head-technicians";

export const metadata: Metadata = {
  title: "Technicians | SpotFix",
  description: "Manage technician accounts, specialties, and workloads.",
};

export default function UnitHeadTechniciansPage() {
  return (
    <Suspense
      fallback={
        <main className="unit-head-page" aria-busy="true">
          Loading technician accounts…
        </main>
      }
    >
      <ProtectedUnitHeadTechniciansPage />
    </Suspense>
  );
}

async function ProtectedUnitHeadTechniciansPage() {
  const session = await requirePageRole("unit_head");
  const [profile, technicians] = await Promise.all([
    getUnitHeadProfile(session.userId),
    listManagedTechnicians(),
  ]);

  return (
    <main className="unit-head-page">
      <UnitHeadHeader activePage="technicians" fullName={profile.fullName} />
      <section className="unit-head-content unit-head-technicians-content">
        <UnitHeadTechnicianManager initialTechnicians={technicians} />
      </section>
    </main>
  );
}
