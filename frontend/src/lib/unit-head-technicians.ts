import type { QueryResultRow } from "pg";
import { getDatabasePool } from "@/lib/auth";

export type UnitHeadManagedTechnician = {
  id: string;
  fullName: string;
  email: string;
  specialty: string;
  isActive: boolean;
  totalComplaints: number;
  openComplaints: number;
  completedComplaints: number;
  categoryCounts: { category: string; count: number }[];
};

type TechnicianRow = QueryResultRow & Omit<
  UnitHeadManagedTechnician,
  "categoryCounts"
>;

type TechnicianCategoryRow = QueryResultRow & {
  technicianId: string;
  category: string;
  count: number;
};

export async function listManagedTechnicians(): Promise<
  UnitHeadManagedTechnician[]
> {
  const pool = getDatabasePool();
  const technicians = await pool.query<TechnicianRow>(
    `SELECT
       users.id,
       users.full_name AS "fullName",
       users.email,
       COALESCE(technician_profiles.specialty, 'General') AS specialty,
       users.is_active AS "isActive",
       COUNT(complaints.id)::int AS "totalComplaints",
       COUNT(complaints.id) FILTER (
         WHERE complaints.status IN ('assigned', 'in_progress')
       )::int AS "openComplaints",
       COUNT(complaints.id) FILTER (
         WHERE complaints.status IN ('resolved', 'closed')
       )::int AS "completedComplaints"
     FROM users
     LEFT JOIN technician_profiles
       ON technician_profiles.user_id = users.id
     LEFT JOIN complaints
       ON complaints.assigned_to = users.id
     WHERE users.role = 'technician'
     GROUP BY users.id, technician_profiles.specialty
     ORDER BY users.is_active DESC, users.full_name ASC`,
  );
  if (technicians.rows.length === 0) {
    return [];
  }

  const categories = await pool.query<TechnicianCategoryRow>(
    `SELECT
       complaints.assigned_to AS "technicianId",
       categories.name AS category,
       COUNT(*)::int AS count
     FROM complaints
     JOIN categories ON categories.id = complaints.category_id
     JOIN users ON users.id = complaints.assigned_to
     WHERE users.role = 'technician'
     GROUP BY complaints.assigned_to, categories.name
     ORDER BY categories.name`,
  );
  const categoryCounts = new Map<
    string,
    { category: string; count: number }[]
  >();
  for (const row of categories.rows) {
    const counts = categoryCounts.get(row.technicianId) ?? [];
    counts.push({ category: row.category, count: row.count });
    categoryCounts.set(row.technicianId, counts);
  }

  return technicians.rows.map((technician) => ({
    ...technician,
    categoryCounts: categoryCounts.get(technician.id) ?? [],
  }));
}
