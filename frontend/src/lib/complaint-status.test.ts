import { describe, expect, it } from "vitest";
import {
  isComplaintAssignmentLocked,
  isValidComplaintStatusTransition,
  type ComplaintStatusCode,
} from "./complaint-status";

const validTransitions: readonly [
  ComplaintStatusCode,
  ComplaintStatusCode,
][] = [
  ["submitted", "assigned"],
  ["assigned", "in_progress"],
  ["in_progress", "resolved"],
  ["resolved", "closed"],
];

const invalidTransitions: readonly [
  ComplaintStatusCode,
  ComplaintStatusCode,
][] = [
  ["submitted", "resolved"],
  ["submitted", "closed"],
  ["assigned", "closed"],
  ["resolved", "in_progress"],
  ["closed", "closed"],
];

describe("complaint status transitions", () => {
  it.each(validTransitions)("allows %s -> %s", (from, to) => {
    expect(isValidComplaintStatusTransition(from, to)).toBe(true);
  });

  it.each(invalidTransitions)("rejects %s -> %s", (from, to) => {
    expect(isValidComplaintStatusTransition(from, to)).toBe(false);
  });
});

describe("complaint assignment lock", () => {
  it("allows assignment changes before work starts", () => {
    expect(isComplaintAssignmentLocked("submitted")).toBe(false);
    expect(isComplaintAssignmentLocked("assigned")).toBe(false);
  });

  it("locks assignment changes once work starts", () => {
    expect(isComplaintAssignmentLocked("in_progress")).toBe(true);
    expect(isComplaintAssignmentLocked("resolved")).toBe(true);
    expect(isComplaintAssignmentLocked("closed")).toBe(true);
  });
});
