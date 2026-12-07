import { describe, expect, it } from "vitest";
import { canViewComplaintPhoto } from "./complaint-photo-access";

describe("complaint photo access", () => {
  const reporterId = "reporter-1";
  const technicianId = "technician-1";

  it("allows reporters to view only their own complaint photos", () => {
    expect(
      canViewComplaintPhoto("reporter", reporterId, reporterId, technicianId),
    ).toBe(true);
    expect(
      canViewComplaintPhoto("reporter", "reporter-2", reporterId, technicianId),
    ).toBe(false);
  });

  it("allows only the assigned technician to view a complaint photo", () => {
    expect(
      canViewComplaintPhoto(
        "technician",
        technicianId,
        reporterId,
        technicianId,
      ),
    ).toBe(true);
    expect(
      canViewComplaintPhoto(
        "technician",
        "technician-2",
        reporterId,
        technicianId,
      ),
    ).toBe(false);
    expect(
      canViewComplaintPhoto("technician", technicianId, reporterId, null),
    ).toBe(false);
  });

  it("continues to allow Unit Heads to review complaint photos", () => {
    expect(
      canViewComplaintPhoto("unit_head", "unit-head-1", reporterId, technicianId),
    ).toBe(true);
  });
});
