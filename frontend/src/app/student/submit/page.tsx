import type { Metadata } from "next";
import { Suspense } from "react";
import { ComplaintForm } from "@/components/complaint-form";
import { requirePageRole, getDatabasePool } from "@/lib/auth";
import { defaultComplaintCategories } from "@/lib/complaint-categories";

export const metadata: Metadata = {
  title: "Submit a Facility Complaint | SpotFix",
  description: "Report a campus facility issue to the SpotFix team.",
};

export default function SubmitComplaintPage() {
  return (
    <Suspense
      fallback={
        <main className="student-dashboard-page complaint-page" aria-busy="true">
          Loading complaint form…
        </main>
      }
    >
      <ProtectedSubmitComplaintPage />
    </Suspense>
  );
}

async function ProtectedSubmitComplaintPage() {
  await requirePageRole("reporter");

  let categories: string[] = [];
  let catalogError: string | undefined;

  try {
    const result = await getDatabasePool().query<{ name: string }>(
      "SELECT name FROM categories ORDER BY name",
    );
    categories =
      result.rows.length > 0
        ? result.rows.map((category) => category.name)
        : [...defaultComplaintCategories];
  } catch (error) {
    console.error("Could not load complaint categories.", error);
    catalogError =
      "Categories could not be loaded. Please refresh the page or try again later.";
  }

  return (
    <ComplaintForm categories={categories} catalogError={catalogError} />
  );
}
