import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePageRole } from "@/lib/auth";
import { RoleLanding } from "@/components/role-landing";

export const metadata: Metadata = {
  title: "Unit Head | SpotFix",
};

export default function UnitHeadPage() {
  return (
    <Suspense
      fallback={
        <main className="role-home" aria-busy="true">
          Checking your session…
        </main>
      }
    >
      <ProtectedUnitHeadPage />
    </Suspense>
  );
}

async function ProtectedUnitHeadPage() {
  await requirePageRole("unit_head");

  return <RoleLanding roleLabel="Head" />;
}
