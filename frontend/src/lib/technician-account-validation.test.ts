import { describe, expect, it } from "vitest";
import {
  isValidTechnicianPassword,
  isUuid,
  readTechnicianAccountFields,
} from "./technician-account-validation";

describe("technician account validation", () => {
  it("normalizes valid technician details", () => {
    expect(
      readTechnicianAccountFields({
        fullName: "  Alex Tech ",
        email: "  ALEX@example.edu ",
        specialty: " Electrical ",
      }),
    ).toEqual({
      fields: {
        fullName: "Alex Tech",
        email: "alex@example.edu",
        specialty: "Electrical",
      },
      error: null,
    });
  });

  it("rejects malformed or unsafe account details", () => {
    expect(readTechnicianAccountFields(null).fields).toBeNull();
    expect(
      readTechnicianAccountFields({
        fullName: "Alex\nTech",
        email: "alex@example.edu",
        specialty: "Electrical",
      }).error,
    ).toMatch(/name/i);
    expect(
      readTechnicianAccountFields({
        fullName: "Alex Tech",
        email: "not-an-email",
        specialty: "Electrical",
      }).error,
    ).toMatch(/email/i);
  });

  it("enforces bcrypt-compatible UTF-8 password byte limits", () => {
    expect(isValidTechnicianPassword("a".repeat(11))).toBe(false);
    expect(isValidTechnicianPassword("a".repeat(12))).toBe(true);
    expect(isValidTechnicianPassword("a".repeat(72))).toBe(true);
    expect(isValidTechnicianPassword("a".repeat(73))).toBe(false);
    expect(isValidTechnicianPassword("é".repeat(6))).toBe(true);
    expect(isValidTechnicianPassword("é".repeat(37))).toBe(false);
  });

  it("accepts only canonical UUID-shaped technician IDs", () => {
    expect(isUuid("67abfa65-e4da-4a2a-ae92-fcc930075776")).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
  });
});
