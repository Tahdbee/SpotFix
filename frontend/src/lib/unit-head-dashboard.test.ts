import { describe, expect, it } from "vitest";
import type {
  UnitHeadComplaint,
  UnitHeadTechnician,
} from "./unit-head-complaints";
import { getUnitHeadDashboardData } from "./unit-head-dashboard";

const technician: UnitHeadTechnician = {
  id: "tech-1",
  fullName: "Alex Technician",
  specialty: "Electrical",
};

function complaint(
  overrides: Partial<UnitHeadComplaint>,
): UnitHeadComplaint {
  return {
    id: "complaint-1",
    ticketNo: "CMP-2026-0001",
    title: "Broken light",
    status: "submitted",
    priority: "urgent",
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    assignedAt: null,
    slaHours: 24,
    photoUrl: null,
    reporterName: "Reporter",
    category: "Electrical",
    building: "Building A",
    room: "101",
    technicianId: null,
    technicianName: null,
    ...overrides,
  };
}

describe("Unit Head dashboard metrics", () => {
  it("summarizes open, urgent, completed and category status totals", () => {
    const data = getUnitHeadDashboardData(
      [
        complaint({}),
        complaint({
          id: "complaint-2",
          status: "resolved",
          priority: "high",
          technicianId: technician.id,
          technicianName: technician.fullName,
          category: "Plumbing",
        }),
      ],
      [technician],
      new Date("2026-12-02T00:00:00.000Z"),
    );

    expect(data.totalCount).toBe(2);
    expect(data.openCount).toBe(1);
    expect(data.urgentOpenCount).toBe(1);
    expect(data.completedCount).toBe(1);
    expect(data.completionRate).toBe(50);
    expect(data.categories).toHaveLength(2);
  });

  it("flags unassigned and SLA-overdue open complaints", () => {
    const assigned = complaint({
      id: "complaint-assigned",
      status: "in_progress",
      technicianId: technician.id,
      technicianName: technician.fullName,
      createdAt: new Date("2026-12-04T00:00:00.000Z"),
      assignedAt: new Date("2026-12-04T00:00:00.000Z"),
    });
    const data = getUnitHeadDashboardData(
      [
        complaint({}),
        assigned,
        complaint({
          id: "complaint-completed",
          status: "closed",
          slaHours: 1,
        }),
      ],
      [technician],
      new Date("2026-12-05T00:01:00.000Z"),
    );

    expect(data.attention.map((item) => item.id)).toEqual([
      "complaint-1",
      "complaint-assigned",
    ]);
    expect(data.workload[0].activeCount).toBe(1);
    expect(data.priorityCounts.urgent).toBe(2);
  });
});
