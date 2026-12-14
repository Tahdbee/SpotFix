import type { UserRole } from "@/lib/auth";

export function canViewComplaintPhoto(
  role: UserRole,
  userId: string,
  reporterId: string,
  assignedTechnicianId: string | null,
) {
  if (role === "unit_head") {
    return true;
  }
  if (role === "reporter") {
    return reporterId === userId;
  }
  return role === "technician" && assignedTechnicianId === userId;
}
