import type { Metadata } from "next";
import { Suspense } from "react";
import { UnitHeadHeader } from "@/components/unit-head-header";
import { UnitHeadOverview } from "@/components/unit-head-overview";
import { requirePageRole } from "@/lib/auth";
import {
  getUnitHeadProfile,
  listUnitHeadComplaints,
  listUnitHeadTechnicians,
} from "@/lib/unit-head-complaints";

export const metadata: Metadata = {
  title: "Facilities Overview | SpotFix",
  description: "Campus complaint status, technician workload, and follow-up overview.",
};

export default function UnitHeadPage() {
  return (
    <Suspense
      fallback={
        <main className="unit-head-page" aria-busy="true">
          Loading facilities overview…
        </main>
      }
    >
      <ProtectedUnitHeadPage />
    </Suspense>
  );
}

async function ProtectedUnitHeadPage() {
  const session = await requirePageRole("unit_head");
  const [complaints, profile, technicians] = await Promise.all([
    listUnitHeadComplaints(),
    getUnitHeadProfile(session.userId),
    listUnitHeadTechnicians(),
  ]);

  return (
    <main className="unit-head-page">
      <UnitHeadHeader
        activePage="overview"
        complaintCount={complaints.length}
        fullName={profile.fullName}
      />
      <UnitHeadOverview complaints={complaints} technicians={technicians} />
    </main>
  );
}
