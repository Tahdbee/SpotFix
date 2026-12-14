export function getTechnicianStatusUpdateError(
  status: unknown,
  notes: unknown,
) {
  if (status !== "in_progress" && status !== "resolved") {
    return "Choose In Progress or Resolved as the next status.";
  }
  if (notes !== undefined && typeof notes !== "string") {
    return "Progress notes must be text.";
  }
  if (typeof notes === "string" && notes.length > 2000) {
    return "Progress notes must be 2000 characters or fewer.";
  }
  if (status === "resolved" && !(typeof notes === "string" && notes.trim())) {
    return "Add a resolution note before marking this repair as Resolved.";
  }
  return null;
}
