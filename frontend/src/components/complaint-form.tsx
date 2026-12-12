"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { LogoutForm } from "@/components/logout-form";
import {
  getComplaintPhotoSelectionError,
  maxComplaintPhotoCount,
  sanitizeComplaintPhotoFileName,
  type ComplaintPhotoReference,
} from "@/lib/complaint-photos";

type ComplaintFormProps = {
  categories: string[];
  catalogError?: string;
  reporterId: string;
  reporterName: string;
};

type FormFields =
  | "category"
  | "building"
  | "room"
  | "description"
  | "photos";
type FieldErrors = Partial<Record<FormFields, string>>;

type SubmissionResult = {
  complaint?: {
    ticketNo: string;
    status: string;
  };
  error?: string;
  fieldErrors?: FieldErrors;
};

export function ComplaintForm({
  categories,
  catalogError,
  reporterId,
  reporterName,
}: ComplaintFormProps) {
  const [category, setCategory] = useState("");
  const [building, setBuilding] = useState("");
  const [room, setRoom] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoUploadStatus, setPhotoUploadStatus] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const initials = reporterName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  function updateField(field: FormFields, value: string) {
    if (field === "category") setCategory(value);
    if (field === "building") setBuilding(value);
    if (field === "room") setRoom(value);
    if (field === "description") setDescription(value);
    setErrors((current) => ({ ...current, [field]: undefined }));
    setMessage("");
  }

  function updatePhotos(event: ChangeEvent<HTMLInputElement>) {
    const selectedPhotos = Array.from(event.currentTarget.files ?? []);
    const error = getComplaintPhotoSelectionError(selectedPhotos);
    if (error) {
      setErrors((current) => ({ ...current, photos: error }));
      event.currentTarget.value = "";
      return;
    }

    setPhotos(selectedPhotos);
    setErrors((current) => ({ ...current, photos: undefined }));
    setMessage("");
    event.currentTarget.value = "";
  }

  function removePhoto(index: number) {
    setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index));
    setErrors((current) => ({ ...current, photos: undefined }));
    if (photoInputRef.current) photoInputRef.current.value = "";
  }

  async function cleanupUploadedPhotos(pathnames: string[]) {
    const response = await fetch("/api/complaints/photos/upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pathnames }),
    });
    if (!response.ok) {
      throw new Error("Temporary photos could not be removed.");
    }
  }

  async function submitComplaint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: FieldErrors = {};
    if (!category) nextErrors.category = "Choose a complaint category.";
    if (!building.trim()) nextErrors.building = "Enter the building.";
    if (!room.trim()) nextErrors.room = "Enter the room or area.";
    if (description.trim().length < 10) {
      nextErrors.description = "Describe the issue in at least 10 characters.";
    }
    if (photos.length === 0) {
      nextErrors.photos = "At least one photo is required.";
    }
    const photoError = getComplaintPhotoSelectionError(photos);
    if (photoError) nextErrors.photos = photoError;

    setErrors(nextErrors);
    setMessage("");
    if (Object.keys(nextErrors).length > 0) return;

    const uploadedPhotos: ComplaintPhotoReference[] = [];
    let complaintRequestStarted = false;
    setIsSubmitting(true);
    try {
      for (const [index, photo] of photos.entries()) {
        setPhotoUploadStatus(`Uploading photo ${index + 1} of ${photos.length}…`);
        const pathname = `complaint-photos/${reporterId}/${crypto.randomUUID()}-${sanitizeComplaintPhotoFileName(photo.name)}`;
        const blob = await upload(pathname, photo, {
          access: "private",
          handleUploadUrl: "/api/complaints/photos/upload",
        });
        uploadedPhotos.push({ pathname: blob.pathname, fileName: photo.name });
      }

      const formData = new FormData();
      formData.set("category", category);
      formData.set("building", building.trim());
      formData.set("room", room.trim());
      formData.set("description", description.trim());
      formData.set("photos", JSON.stringify(uploadedPhotos));
      setPhotoUploadStatus("");

      complaintRequestStarted = true;
      const response = await fetch("/api/complaints", {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as SubmissionResult;

      if (!response.ok) {
        if (uploadedPhotos.length > 0) {
          try {
            await cleanupUploadedPhotos(
              uploadedPhotos.map((photo) => photo.pathname),
            );
          } catch (cleanupError) {
            console.error("Could not remove temporary complaint photos.", cleanupError);
          }
        }
        setErrors(result.fieldErrors ?? {});
        setMessage(
          result.error ?? "Your complaint could not be submitted. Please try again.",
        );
        return;
      }

      if (!result.complaint?.ticketNo) {
        setMessage(
          "The server did not confirm your ticket. Please check My Complaints before trying again.",
        );
        return;
      }

      router.replace(
        `/student?submitted=${encodeURIComponent(result.complaint.ticketNo)}`,
      );
    } catch (error) {
      if (uploadedPhotos.length > 0 && !complaintRequestStarted) {
        try {
          await cleanupUploadedPhotos(
            uploadedPhotos.map((photo) => photo.pathname),
          );
        } catch (cleanupError) {
          console.error("Could not remove temporary complaint photos.", cleanupError);
        }
      }
      console.error("Could not submit facility complaint.", error);
      setMessage("We could not submit your complaint or upload its photos. Check your connection and try again.");
    } finally {
      setPhotoUploadStatus("");
      setIsSubmitting(false);
    }
  }

  return (
    <main className="student-dashboard-page complaint-page">
      <header className="student-topbar">
        <Link className="student-brand" href="/" aria-label="SpotFix home">
          <span className="student-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2.8 19 5v5.6c0 4.7-2.8 8.3-7 10.6-4.2-2.3-7-5.9-7-10.6V5l7-2.2Z"
                fill="currentColor"
              />
              <path
                d="m8.8 11.6 2.1 2.1 4.5-4.6"
                stroke="#17385C"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
          </span>
          <span>SpotFix</span>
        </Link>

        <nav className="student-navigation" aria-label="Reporter navigation">
          <Link className="student-current-nav" href="/student">
            My Complaints
          </Link>
          <span className="student-report-button" aria-current="page">
            Submit Report
          </span>
        </nav>

        <div className="student-header-actions">
          <div className="student-profile">
            <span className="student-profile-avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="student-profile-details">
              <strong>{reporterName}</strong>
              <small>Reporter</small>
            </span>
          </div>
          <LogoutForm buttonClassName="student-logout-button" />
        </div>
      </header>

      <div className="complaint-page-content">
        <div className="complaint-heading">
          <p className="student-portal-label">Reporter portal</p>
          <h1 className="student-dashboard-title">
            Report a facility <em>issue</em>
          </h1>
          <p>
            Tell us what needs attention. Your report goes directly to the
            campus facilities team.
          </p>
        </div>

        <div className="complaint-layout">
          <section className="complaint-panel" aria-labelledby="form-title">
            <div className="complaint-panel-heading">
              <div>
                <h2 id="form-title">Complaint details</h2>
                <p>Fields marked required help us route your report.</p>
              </div>
              <span className="complaint-required-note">* Required</span>
            </div>

            {catalogError && (
              <p className="complaint-alert complaint-error" role="alert">
                {catalogError}
              </p>
            )}

            <form className="complaint-form" noValidate onSubmit={submitComplaint}>
              <div className="complaint-field">
                <label htmlFor="complaint-category">
                  Category <span aria-hidden="true">*</span>
                </label>
                <select
                  id="complaint-category"
                  name="category"
                  value={category}
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={
                    errors.category ? "category-error" : undefined
                  }
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                >
                  <option value="">Select a category</option>
                  {categories.map((categoryName) => (
                    <option key={categoryName} value={categoryName}>
                      {categoryName}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <small className="complaint-field-error" id="category-error">
                    {errors.category}
                  </small>
                )}
              </div>

              <fieldset className="complaint-location-fields">
                <legend>
                  Location <span aria-hidden="true">*</span>
                </legend>
                <div className="complaint-location-grid">
                  <div className="complaint-field">
                    <label htmlFor="complaint-building">Building</label>
                    <input
                      autoComplete="off"
                      id="complaint-building"
                      name="building"
                      maxLength={120}
                      placeholder="e.g. Building A"
                      value={building}
                      aria-invalid={Boolean(errors.building)}
                      aria-describedby={
                        errors.building ? "building-error" : undefined
                      }
                      onChange={(event) =>
                        updateField("building", event.target.value)
                      }
                    />
                    {errors.building && (
                      <small
                        className="complaint-field-error"
                        id="building-error"
                      >
                        {errors.building}
                      </small>
                    )}
                  </div>
                  <div className="complaint-field">
                    <label htmlFor="complaint-room">Room or area</label>
                    <input
                      id="complaint-room"
                      name="room"
                      maxLength={120}
                      placeholder="e.g. Room A-304"
                      value={room}
                      aria-invalid={Boolean(errors.room)}
                      aria-describedby={errors.room ? "room-error" : undefined}
                      onChange={(event) =>
                        updateField("room", event.target.value)
                      }
                    />
                    {errors.room && (
                      <small className="complaint-field-error" id="room-error">
                        {errors.room}
                      </small>
                    )}
                  </div>
                </div>
              </fieldset>

              <div className="complaint-field">
                <label
                  className="complaint-photo-label"
                  htmlFor="complaint-photos"
                >
                  Photos (required)
                </label>
                <input
                  ref={photoInputRef}
                  id="complaint-photos"
                  name="photos"
                  type="file"
                  accept="image/jpeg,image/png"
                  multiple
                  aria-invalid={Boolean(errors.photos)}
                  aria-describedby= {errors.photos ? "photo-help photo-error" : "photo-help"}
                  onChange={updatePhotos}
                />
                <small className="complaint-photo-help" id="photo-help">
                  JPG or PNG, up to 5 MB each. Required at least one photo. Choose up to{" "}
                  {maxComplaintPhotoCount} photos.
                </small>
                {errors.photos && (
                  <small className="complaint-field-error" id="photo-error" role="alert">
                    {errors.photos}
                  </small>
                )}
                {photos.length > 0 && (
                  <ul className="complaint-photo-selection">
                    {photos.map((photo, index) => (
                      <li key={`${photo.name}-${photo.lastModified}-${index}`}>
                        <span>
                          {photo.name} ·{" "}
                          {(photo.size / (1024 * 1024)).toFixed(1)} MB
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${photo.name}`}
                          onClick={() => removePhoto(index)}
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {photoUploadStatus && (
                  <small role="status">{photoUploadStatus}</small>
                )}
              </div>

              <div className="complaint-field">
                <div className="complaint-description-label">
                  <label htmlFor="complaint-description">
                    Describe the issue <span aria-hidden="true">*</span>
                  </label>
                  <small>At least 10 characters</small>
                </div>
                <textarea
                  id="complaint-description"
                  name="description"
                  minLength={10}
                  maxLength={2000}
                  placeholder="What is happening, and where should the team look?"
                  rows={6}
                  value={description}
                  aria-invalid={Boolean(errors.description)}
                  aria-describedby={
                    errors.description
                      ? "description-error description-count"
                      : "description-count"
                  }
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                />
                <div className="complaint-description-foot">
                  {errors.description ? (
                    <small
                      className="complaint-field-error"
                      id="description-error"
                    >
                      {errors.description}
                    </small>
                  ) : (
                    <span />
                  )}
                  <small id="description-count">
                    {description.trim().length} / 2000 characters
                  </small>
                </div>
              </div>

              {message && (
                <p className="complaint-alert complaint-error" role="alert">
                  {message}
                </p>
              )}

              <div className="complaint-form-footer">
                <Link className="complaint-cancel-link" href="/student">
                  Cancel
                </Link>
                <button
                  className="complaint-submit-button"
                  type="submit"
                  disabled={isSubmitting || categories.length === 0}
                >
                  {isSubmitting ? "Submitting…" : "Submit complaint"}
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </form>
          </section>

          <aside className="complaint-aside">
            <section className="complaint-preview-card" aria-live="polite">
              <div className="complaint-preview-topline">
                <span>Live ticket preview</span>
                <span className="student-status-badge student-submitted">
                  Submitted
                </span>
              </div>
              <p className="complaint-preview-ticket">
                CMP-YYYY-0000
              </p>
              <h2>
                {description.trim()
                  ? description.trim().split(/\r?\n/)[0].slice(0, 100)
                  : "Your issue summary will appear here"}
              </h2>
              <p className="complaint-preview-location">
                <span aria-hidden="true">⌖</span>
                {building.trim() || "Building"}
                {room.trim() ? ` · ${room.trim()}` : ""}
              </p>
              <p className="complaint-preview-category">
                {category || "Category"}
              </p>
            </section>

            <section className="complaint-tips-card">
              <h2>Quick reporting tips</h2>
              <ul>
                <li>
                  <strong>Be specific about the location</strong>
                  <span>Include a building and room or nearby landmark.</span>
                </li>
                <li>
                  <strong>Add one clear description</strong>
                  <span>Say what is happening and when you first noticed it.</span>
                </li>
                <li>
                  <strong>Flag urgent safety concerns</strong>
                  <span>For emergencies, contact campus security directly.</span>
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
