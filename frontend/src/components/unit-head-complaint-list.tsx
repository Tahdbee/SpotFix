"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  complaintStatusClasses,
  complaintStatusLabels,
  type ComplaintStatusCode,
} from "@/lib/complaint-status";
import type {
  ComplaintPriorityCode,
  UnitHeadComplaint,
} from "@/lib/unit-head-complaints";
import { sortComplaintsByPriorityDescending } from "@/lib/unit-head-complaint-priority";
import {
  markComplaintViewed,
  useViewedComplaintIds,
} from "@/lib/unit-head-viewed-complaints";

type UnitHeadComplaintListProps = {
  complaints: UnitHeadComplaint[];
};

const statusOptions: ComplaintStatusCode[] = [
  "submitted",
  "assigned",
  "in_progress",
  "resolved",
  "closed",
];

const priorityOptions: ComplaintPriorityCode[] = [
  "urgent",
  "high",
  "medium",
  "low",
];

function formatPriority(priority: ComplaintPriorityCode) {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

function formatCreatedAt(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function UnitHeadComplaintList({
  complaints,
}: UnitHeadComplaintListProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [priorityOrder, setPriorityOrder] = useState<"default" | "descending">(
    "default",
  );
  const viewedComplaintIds = useViewedComplaintIds();
  const categories = useMemo(
    () => [...new Set(complaints.map((complaint) => complaint.category))].sort(),
    [complaints],
  );

  const filteredComplaints = complaints.filter((complaint) => {
    const searchText = [
      complaint.ticketNo,
      complaint.title,
      complaint.reporterName,
      complaint.technicianName,
      complaint.building,
      complaint.room,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();

    return (
      (!query || searchText.includes(query.trim().toLocaleLowerCase())) &&
      (!statusFilter || complaint.status === statusFilter) &&
      (!categoryFilter || complaint.category === categoryFilter) &&
      (!priorityFilter || complaint.priority === priorityFilter)
    );
  });
  const displayedComplaints =
    priorityOrder === "descending"
      ? sortComplaintsByPriorityDescending(filteredComplaints)
      : filteredComplaints;
  const needsTriageCount = complaints.filter(
    (complaint) =>
      complaint.status === "submitted" || !complaint.technicianName,
  ).length;
  const statusDistribution = statusOptions.map((status) => ({
    status,
    count: complaints.filter((complaint) => complaint.status === status).length,
  }));
  const statusSummary = statusDistribution
    .map(
      ({ status, count }) =>
        `${complaintStatusLabels[status]} ${count}`,
    )
    .join(", ");

  function resetFilters() {
    setQuery("");
    setStatusFilter("");
    setCategoryFilter("");
    setPriorityFilter("");
    setPriorityOrder("default");
  }

  return (
    <>
      <div className="unit-head-alert">
        <span aria-hidden="true">!</span>
        <div>
          <strong>
            {needsTriageCount} Unassigned Report
            {needsTriageCount === 1 ? "" : "s"} Waiting for Triage
          </strong>
          <small>New and unassigned complaints are highlighted below.</small>
        </div>
      </div>

      <section className="unit-head-list-panel" aria-label="All complaints">
        <div className="unit-head-filter-bar">
          <label className="unit-head-search">
            <span className="sr-only">Search complaints</span>
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search by ticket, reporter, technician, or location"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>

          <label className="unit-head-filter">
            <span>Status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="">All</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {complaintStatusLabels[status]}
                </option>
              ))}
            </select>
          </label>

          <label className="unit-head-filter">
            <span>Category</span>
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="">All</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="unit-head-filter">
            <span>Priority</span>
            <select
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.target.value)}
            >
              <option value="">All</option>
              {priorityOptions.map((priority) => (
                <option key={priority} value={priority}>
                  {formatPriority(priority)}
                </option>
              ))}
            </select>
          </label>

          <label className="unit-head-filter">
            <span>Priority order</span>
            <select
              value={priorityOrder}
              onChange={(event) =>
                setPriorityOrder(
                  event.target.value === "descending"
                    ? "descending"
                    : "default",
                )
              }
            >
              <option value="default">Default</option>
              <option value="descending">
                Descending
              </option>
            </select>
          </label>

          <button
            className="unit-head-reset"
            type="button"
            onClick={resetFilters}
          >
            Reset filters
          </button>
        </div>

        <div className="unit-head-table-scroll">
          <table className="unit-head-table">
            <caption className="sr-only">All campus facility complaints</caption>
            <thead>
              <tr>
                <th scope="col">Ticket ID</th>
                <th scope="col">Issue &amp; location</th>
                <th scope="col">Reporter</th>
                <th scope="col">Category</th>
                <th scope="col">Priority</th>
                <th scope="col">Technician</th>
                <th scope="col">Status</th>
                <th scope="col">Created</th>
              </tr>
            </thead>
            <tbody>
              {displayedComplaints.map((complaint) => {
                const isNewOrUnassigned =
                  complaint.status === "submitted" || !complaint.technicianName;
                const status = complaintStatusLabels[complaint.status];
                const isViewed = viewedComplaintIds.has(complaint.id);

                return (
                  <tr
                    className={[
                      isNewOrUnassigned ? "unit-head-row-needs-triage" : "",
                      isViewed ? "unit-head-row-viewed" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    key={complaint.id}
                  >
                    <td>
                      <Link
                        className="unit-head-ticket-link"
                        href={`/unit-head/complaints/${encodeURIComponent(complaint.id)}`}
                        onClick={() => markComplaintViewed(complaint.id)}
                      >
                        {complaint.ticketNo}
                      </Link>
                    </td>
                    <td>
                      <strong className="unit-head-issue">
                        {complaint.title}
                      </strong>
                      <span className="unit-head-location">
                        {complaint.building}
                        {complaint.room ? ` · ${complaint.room}` : ""}
                      </span>
                    </td>
                    <td>{complaint.reporterName}</td>
                    <td>{complaint.category}</td>
                    <td>
                      {complaint.priority ? (
                        <span
                          className={`unit-head-priority unit-priority-${complaint.priority}`}
                        >
                          {formatPriority(complaint.priority)}
                        </span>
                      ) : (
                        <span className="unit-head-priority unit-priority-unset">
                          Not set
                        </span>
                      )}
                    </td>
                    <td>
                      {complaint.technicianName ?? (
                        <span className="unit-head-unassigned">Unassigned</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`student-status-badge ${complaintStatusClasses[status]}`}
                      >
                        {status}
                      </span>
                    </td>
                    <td>
                      <time dateTime={complaint.createdAt.toISOString()}>
                        {formatCreatedAt(complaint.createdAt)}
                      </time>
                    </td>
                  </tr>
                );
              })}
              {filteredComplaints.length === 0 && (
                <tr>
                  <td className="unit-head-empty" colSpan={8}>
                    {complaints.length === 0
                      ? "No complaints have been submitted yet."
                      : "No complaints match these filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="unit-head-table-footer">
          <div
            className="unit-head-status-overview"
            role="group"
            aria-label="Complaint status distribution"
          >
            <div
              className="unit-head-status-bar"
              role="img"
              aria-label={statusSummary}
            >
              {statusDistribution.some(({ count }) => count > 0) ? (
                statusDistribution
                  .filter(({ count }) => count > 0)
                  .map(({ status, count }) => (
                    <span
                      className={`unit-status-segment unit-segment-${status}`}
                      key={status}
                      style={{
                        flexGrow: count,
                        flexBasis: 0,
                      }}
                    />
                  ))
              ) : (
                <span className="unit-status-segment-empty" />
              )}
            </div>
            <ul className="unit-head-status-legend">
              {statusDistribution.map(({ status, count }) => (
                <li key={status}>
                  <span
                    className={`unit-status-legend-dot unit-segment-${status}`}
                    aria-hidden="true"
                  />
                  {complaintStatusLabels[status]} {count}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
