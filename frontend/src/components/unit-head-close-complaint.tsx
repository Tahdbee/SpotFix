"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type UnitHeadCloseComplaintProps = {
  complaintId: string;
};

type CloseComplaintResult = {
  error?: string;
};

export function UnitHeadCloseComplaint({
  complaintId,
}: UnitHeadCloseComplaintProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function closeComplaint() {
    setIsClosing(true);
    setMessage("");
    try {
      const response = await fetch(
        `/api/complaints/${encodeURIComponent(complaintId)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "closed" }),
        },
      );
      const result = (await response.json()) as CloseComplaintResult;
      if (!response.ok) {
        setMessage(result.error ?? "Could not close this complaint.");
        return;
      }

      setMessage("Complaint closed.");
      setIsConfirming(false);
      router.refresh();
    } catch (error) {
      console.error("Could not close complaint.", error);
      setMessage("Could not reach SpotFix. Check your connection and retry.");
    } finally {
      setIsClosing(false);
    }
  }

  return (
    <section className="unit-head-panel unit-head-close-panel">
      <div>
        <h2>Resolution review</h2>
        <p>
          Review the technician&apos;s resolution, then close this complaint.
        </p>
      </div>
      {isConfirming ? (
        <div className="unit-head-close-confirmation">
          <p>Confirm that this complaint is ready to be closed?</p>
          <div>
            <button
              className="unit-head-cancel-close"
              type="button"
              disabled={isClosing}
              onClick={() => setIsConfirming(false)}
            >
              Cancel
            </button>
            <button
              className="unit-head-confirm-close"
              type="button"
              disabled={isClosing}
              onClick={closeComplaint}
            >
              {isClosing ? "Closing…" : "Confirm close"}
            </button>
          </div>
        </div>
      ) : (
        <button
          className="unit-head-confirm-close"
          type="button"
          onClick={() => setIsConfirming(true)}
        >
          Close complaint
        </button>
      )}
      {message && (
        <p
          className={`unit-head-close-message ${
            message === "Complaint closed." ? "is-success" : "is-error"
          }`}
          role={message === "Complaint closed." ? "status" : "alert"}
        >
          {message}
        </p>
      )}
    </section>
  );
}
