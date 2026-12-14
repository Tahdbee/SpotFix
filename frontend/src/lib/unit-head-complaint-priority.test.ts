import { describe, expect, it } from "vitest";
import { sortComplaintsByPriorityDescending } from "./unit-head-complaint-priority";

describe("sortComplaintsByPriorityDescending", () => {
  it("orders complaints urgent to low and keeps unset priorities last", () => {
    const complaints = [
      { id: "low", priority: "low" as const },
      { id: "unset", priority: null },
      { id: "medium", priority: "medium" as const },
      { id: "urgent", priority: "urgent" as const },
      { id: "high", priority: "high" as const },
    ];

    expect(
      sortComplaintsByPriorityDescending(complaints).map(
        (complaint) => complaint.id,
      ),
    ).toEqual(["urgent", "high", "medium", "low", "unset"]);
  });

  it("keeps the existing order between complaints with the same priority", () => {
    const complaints = [
      { id: "first", priority: "high" as const },
      { id: "second", priority: "high" as const },
    ];

    expect(
      sortComplaintsByPriorityDescending(complaints).map(
        (complaint) => complaint.id,
      ),
    ).toEqual(["first", "second"]);
  });
});
