import type { Metadata } from "next";
import { Suspense } from "react";
import { UnitHeadComplaintList } from "@/components/unit-head-complaint-list";
import { UnitHeadHeader } from "@/components/unit-head-header";
import { requirePageRole } from "@/lib/auth";
import {
  getUnitHeadProfile,
  listUnitHeadComplaints,
} from "@/lib/unit-head-complaints";

export const metadata: Metadata = {
  title: "All Complaints | SpotFix",
  description: "Review facility complaints from across campus.",
};

export default function UnitHeadComplaintsPage() {
  return (
    <Suspense
      fallback={
        <main className="unit-head-page" aria-busy="true">
          Loading campus complaints…
        </main>
      }
    >
      <ProtectedUnitHeadComplaintsPage />
    </Suspense>
  );
}

async function ProtectedUnitHeadComplaintsPage() {
  const session = await requirePageRole("unit_head");
  const [complaints, profile] = await Promise.all([
    listUnitHeadComplaints(),
    getUnitHeadProfile(session.userId),
  ]);

  return (
    <main className="unit-head-page">
      <UnitHeadHeader
        activePage="complaints"
        complaintCount={complaints.length}
        fullName={profile.fullName}
      />

      <section className="unit-head-content">
        <div className="unit-head-page-heading">
          <div>
            <p className="unit-head-eyebrow">Facilities administration</p>
            <h1>
              Facility complaints <em>queue</em>
            </h1>
            <p>Every report from every building, tracked in one place.</p>
          </div>
        </div>
        <UnitHeadComplaintList complaints={complaints} />
      </section>
    </main>
  );
}
