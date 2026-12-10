export type TechnicianAccountFields = {
  fullName: string;
  email: string;
  specialty: string;
};

export function readTechnicianAccountFields(
  value: unknown,
): { fields: TechnicianAccountFields; error: null } | { fields: null; error: string } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { fields: null, error: "Enter the technician's name, email, and specialty." };
  }

  const body = value as Record<string, unknown>;
  if (
    typeof body.fullName !== "string" ||
    typeof body.email !== "string" ||
    typeof body.specialty !== "string"
  ) {
    return { fields: null, error: "Enter the technician's name, email, and specialty." };
  }

  const fullName = body.fullName.trim();
  const email = body.email.trim().toLowerCase();
  const specialty = body.specialty.trim();
  if (
    fullName.length === 0 ||
    fullName.length > 120 ||
    /[\u0000-\u001f\u007f]/.test(fullName)
  ) {
    return { fields: null, error: "Enter a name between 1 and 120 characters." };
  }
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return { fields: null, error: "Enter a valid email address." };
  }
  if (
    specialty.length === 0 ||
    specialty.length > 100 ||
    /[\u0000-\u001f\u007f]/.test(specialty)
  ) {
    return { fields: null, error: "Enter a specialty between 1 and 100 characters." };
  }

  return { fields: { fullName, email, specialty }, error: null };
}

export function isValidTechnicianPassword(value: unknown): value is string {
  return (
    typeof value === "string" &&
    Buffer.byteLength(value, "utf8") >= 12 &&
    Buffer.byteLength(value, "utf8") <= 72
  );
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
