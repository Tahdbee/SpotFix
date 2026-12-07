import { describe, expect, it } from "vitest";
import { getTechnicianStatusUpdateError } from "./technician-status-validation";

describe("technician status update validation", () => {
  it("allows an In Progress update without a note", () => {
    expect(getTechnicianStatusUpdateError("in_progress", undefined)).toBeNull();
  });

  it("requires a non-empty resolution note", () => {
    expect(getTechnicianStatusUpdateError("resolved", undefined)).toContain(
      "resolution note",
    );
    expect(getTechnicianStatusUpdateError("resolved", "   ")).toContain(
      "resolution note",
    );
  });

  it("rejects unsupported statuses and oversized notes", () => {
    expect(getTechnicianStatusUpdateError("closed", undefined)).toContain(
      "Choose In Progress or Resolved",
    );
    expect(
      getTechnicianStatusUpdateError("in_progress", "x".repeat(2001)),
    ).toContain("2000 characters");
  });
});
