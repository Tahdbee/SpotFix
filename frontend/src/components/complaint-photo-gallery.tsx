import Image from "next/image";

type ComplaintPhotoAttachment = {
  id: string;
  fileName: string;
};

type ComplaintPhotoGalleryProps = {
  complaintId: string;
  attachments: ComplaintPhotoAttachment[];
  legacyPhotoUrl: string | null;
};

function isHttpPhotoUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function ComplaintPhotoGallery({
  complaintId,
  attachments,
  legacyPhotoUrl,
}: ComplaintPhotoGalleryProps) {
  if (attachments.length === 0) {
    if (!legacyPhotoUrl || !isHttpPhotoUrl(legacyPhotoUrl)) return null;
    return (
      <div className="complaint-photo-gallery">
        <a href={legacyPhotoUrl} rel="noreferrer" target="_blank">
          View attached photo
        </a>
      </div>
    );
  }

  return (
    <div className="complaint-photo-gallery" aria-label="Complaint photos">
      {attachments.map((attachment) => {
        const src = `/api/complaints/${complaintId}/attachments/${attachment.id}`;
        return (
          <figure className="complaint-photo-item" key={attachment.id}>
            <a href={src} rel="noreferrer" target="_blank">
              <Image
                alt={attachment.fileName}
                className="complaint-photo-image"
                height={360}
                src={src}
                unoptimized
                width={480}
              />
            </a>
            <figcaption>{attachment.fileName}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}
