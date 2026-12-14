import { describe, expect, it } from "vitest";
import {
  getComplaintPhotoMimeTypeFromHeader,
  getComplaintPhotoSelectionError,
  isOwnedComplaintPhotoPathname,
  maxComplaintPhotoSizeBytes,
} from "./complaint-photos";

describe("complaint photo validation", () => {
  it("allows up to three JPG or PNG photos up to 5 MB each", () => {
    expect(
      getComplaintPhotoSelectionError([
        { type: "image/jpeg", size: maxComplaintPhotoSizeBytes },
        { type: "image/png", size: 1024 },
        { type: "image/jpeg", size: 1 },
      ]),
    ).toBeNull();
  });

  it("rejects more than three photos", () => {
    expect(
      getComplaintPhotoSelectionError(
        Array.from({ length: 4 }, () => ({
          type: "image/png",
          size: 1,
        })),
      ),
    ).toBe("Choose no more than 3 photos.");
  });

  it("rejects files that are empty or exceed 5 MB", () => {
    expect(
      getComplaintPhotoSelectionError([
        { type: "image/jpeg", size: maxComplaintPhotoSizeBytes + 1 },
      ]),
    ).toContain("5 MB");
  });

  it("rejects unsupported image types", () => {
    expect(
      getComplaintPhotoSelectionError([{ type: "image/gif", size: 1024 }]),
    ).toBe("Photos must be JPG or PNG files.");
  });

  it("only accepts upload paths belonging to the signed-in reporter", () => {
    expect(
      isOwnedComplaintPhotoPathname(
        "complaint-photos/reporter-id/photo.png",
        "reporter-id",
      ),
    ).toBe(true);
    expect(
      isOwnedComplaintPhotoPathname(
        "complaint-photos/another-reporter/photo.png",
        "reporter-id",
      ),
    ).toBe(false);
    expect(
      isOwnedComplaintPhotoPathname(
        "complaint-photos/reporter-id/../private.png",
        "reporter-id",
      ),
    ).toBe(false);
  });

  it("detects JPEG and PNG signatures", () => {
    expect(
      getComplaintPhotoMimeTypeFromHeader(
        new Uint8Array([0xff, 0xd8, 0xff, 0xe0]),
      ),
    ).toBe("image/jpeg");
    expect(
      getComplaintPhotoMimeTypeFromHeader(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    ).toBe("image/png");
    expect(getComplaintPhotoMimeTypeFromHeader(new Uint8Array([0, 1, 2]))).toBe(
      null,
    );
  });
});
