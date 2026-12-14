import type { Metadata } from "next";
import { Suspense } from "react";
import { ComplaintForm } from "@/components/complaint-form";
import { requirePageRole, getDatabasePool } from "@/lib/auth";
import { defaultComplaintCategories } from "@/lib/complaint-categories";
import type { QueryResultRow } from "pg";

export const metadata: Metadata = {
  title: "Submit a Facility Complaint | SpotFix",
  description: "Report a campus facility issue to the SpotFix team.",
};

type ReporterProfileRow = QueryResultRow & {
  fullName: string;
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
  const session = await requirePageRole("reporter");
  const pool = getDatabasePool();
  const profileResult = await pool.query<ReporterProfileRow>(
    `SELECT full_name AS "fullName"
     FROM users
     WHERE id = $1 AND role = 'reporter' AND is_active = TRUE`,
    [session.userId],
  );
  const reporter = profileResult.rows[0];
  if (!reporter) {
    throw new Error("The signed-in reporter account could not be found.");
  }

  let categories: string[] = [];
  let catalogError: string | undefined;

  try {
    const result = await pool.query<{ name: string }>(
      "SELECT name FROM categories ORDER BY name",
    );
    categories = Array.from(
      new Set([
        ...defaultComplaintCategories,
        ...result.rows.map((category) => category.name),
      ]),
    ).sort((left, right) => left.localeCompare(right));
  } catch (error) {
    console.error("Could not load complaint categories.", error);
    catalogError =
      "Categories could not be loaded. Please refresh the page or try again later.";
  }

  return (
    <ComplaintForm
      categories={categories}
      catalogError={catalogError}
      reporterId={session.userId}
      reporterName={reporter.fullName}
    />
  );
}
