export const maxComplaintPhotoCount = 3;
export const maxComplaintPhotoSizeBytes = 5 * 1024 * 1024;
export const complaintPhotoMimeTypes = ["image/jpeg", "image/png"] as const;

export type ComplaintPhotoReference = {
  pathname: string;
  fileName: string;
};

type ComplaintPhotoFile = {
  size: number;
  type: string;
};

export function getComplaintPhotoSelectionError(
  files: readonly ComplaintPhotoFile[],
) {
  if (files.length > maxComplaintPhotoCount) {
    return "Choose no more than 3 photos.";
  }
  if (
    files.some(
      (file) =>
        file.size <= 0 ||
        file.size > maxComplaintPhotoSizeBytes,
    )
  ) {
    return "Each photo must be larger than 0 bytes and no more than 5 MB.";
  }
  if (
    files.some(
      (file) =>
        !complaintPhotoMimeTypes.some((mimeType) => mimeType === file.type),
    )
  ) {
    return "Photos must be JPG or PNG files.";
  }
  return null;
}

export function isOwnedComplaintPhotoPathname(
  pathname: string,
  userId: string,
) {
  const prefix = `complaint-photos/${userId}/`;
  const fileName = pathname.startsWith(prefix)
    ? pathname.slice(prefix.length)
    : "";
  return (
    pathname.length <= 512 &&
    fileName.length > 0 &&
    !fileName.includes("/") &&
    !fileName.includes("\\") &&
    !fileName.includes("..") &&
    /^[a-zA-Z0-9._-]+$/.test(fileName)
  );
}

export function sanitizeComplaintPhotoFileName(fileName: string) {
  return (
    fileName
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/^\.+/, "")
      .slice(0, 100) || "photo"
  );
}

export function getComplaintPhotoMimeTypeFromHeader(
  header: Uint8Array,
): (typeof complaintPhotoMimeTypes)[number] | null {
  const isPng =
    header.length >= 8 &&
    header[0] === 0x89 &&
    header[1] === 0x50 &&
    header[2] === 0x4e &&
    header[3] === 0x47 &&
    header[4] === 0x0d &&
    header[5] === 0x0a &&
    header[6] === 0x1a &&
    header[7] === 0x0a;
  if (isPng) return "image/png";

  if (
    header.length >= 3 &&
    header[0] === 0xff &&
    header[1] === 0xd8 &&
    header[2] === 0xff
  ) {
    return "image/jpeg";
  }
  return null;
}
