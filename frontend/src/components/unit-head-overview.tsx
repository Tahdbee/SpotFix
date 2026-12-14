import Link from "next/link";
import {
  complaintStatusLabels,
  complaintStatusSteps,
} from "@/lib/complaint-status";
import { getUnitHeadDashboardData } from "@/lib/unit-head-dashboard";
import type {
  ComplaintPriorityCode,
  UnitHeadComplaint,
  UnitHeadTechnician,
} from "@/lib/unit-head-complaints";

type UnitHeadOverviewProps = {
  complaints: UnitHeadComplaint[];
  technicians: UnitHeadTechnician[];
};

const priorityOrder: readonly ComplaintPriorityCode[] = [
  "urgent",
  "high",
  "medium",
  "low",
];

function formatDuration(milliseconds: number) {
  const minutes = Math.floor(milliseconds / 60_000);
  const days = Math.floor(minutes / (60 * 24));
  if (days > 0) return `${days}d ${Math.floor((minutes % 1440) / 60)}h`;
  const hours = Math.floor(minutes / 60);
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
}

export function UnitHeadOverview({
  complaints,
  technicians,
}: UnitHeadOverviewProps) {
  const data = getUnitHeadDashboardData(complaints, technicians);
  const maximumCategoryCount = Math.max(
    1,
    ...data.categories.map((category) => category.total),
  );
  const maximumWorkload = Math.max(
    1,
    ...data.workload.map((technician) => technician.activeCount),
  );

  return (
    <section className="unit-head-content unit-head-overview-content">
      <div className="unit-head-overview-heading">
        <div>
          <p className="unit-head-eyebrow">Executive dashboard</p>
          <h1>
            Campus facilities <em>overview</em>
          </h1>
        </div>
        <span className="unit-head-overview-period">
          All campus complaints
        </span>
      </div>

      <section className="unit-head-overview-stats" aria-label="Complaint summary">
        <article className="unit-head-stat-card unit-head-stat-open">
          <span>Open &amp; unresolved complaints</span>
          <strong>{data.openCount}</strong>
          <div className="unit-head-stat-chips">
            {complaintStatusSteps.slice(0, 3).map((status) => (
              <span className={`unit-head-stat-${status}`} key={status}>
                {data.statusCounts[status]} {complaintStatusLabels[status]}
              </span>
            ))}
          </div>
        </article>
        <article className="unit-head-stat-card unit-head-stat-urgent">
          <span>Urgent open</span>
          <strong>{data.urgentOpenCount}</strong>
          <small>Needs immediate triage</small>
        </article>
        <article className="unit-head-stat-card unit-head-stat-total">
          <span>Total received</span>
          <strong>{data.totalCount}</strong>
          <small>Across all categories</small>
        </article>
        <article className="unit-head-stat-card unit-head-stat-completed">
          <span>Resolved &amp; closed</span>
          <strong>{data.completedCount}</strong>
          <small>{data.completionRate}% of all received</small>
          <span
            className="unit-head-completion-bar"
            role="img"
            aria-label={`${data.completionRate}% resolved or closed`}
          >
            <span style={{ width: `${data.completionRate}%` }} />
          </span>
        </article>
      </section>

      <div className="unit-head-overview-analytics">
        <section className="unit-head-panel unit-head-overview-panel">
          <div className="unit-head-overview-panel-heading">
            <h2>Complaints by category &amp; status</h2>
            <div className="unit-head-chart-legend">
              {complaintStatusSteps.map((status) => (
                <span key={status}>
                  <i className={`unit-head-chart-dot unit-head-chart-${status}`} />
                  {complaintStatusLabels[status]}
                </span>
              ))}
            </div>
          </div>
          {data.categories.length ? (
            <ul className="unit-head-category-chart">
              {data.categories.map((category) => (
                <li key={category.name}>
                  <span className="unit-head-category-name">
                    {category.name}
                  </span>
                  <span
                    className="unit-head-category-track"
                    role="img"
                    aria-label={`${category.name}: ${complaintStatusSteps
                      .map(
                        (status) =>
                          `${complaintStatusLabels[status]} ${category.counts[status]}`,
                      )
                      .join(", ")}`}
                  >
                    {complaintStatusSteps.map((status) =>
                      category.counts[status] > 0 ? (
                        <i
                          className={`unit-head-chart-${status}`}
                          key={status}
                          style={{
                            width: `${(category.counts[status] / maximumCategoryCount) * 100}%`,
                          }}
                        />
                      ) : null,
                    )}
                  </span>
                  <strong>{category.total}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="unit-head-overview-empty">
              Category activity will appear when complaints are submitted.
            </p>
          )}
        </section>

        <section
          className="unit-head-panel unit-head-overview-panel"
          id="technician-workload"
        >
          <div className="unit-head-overview-panel-heading">
            <h2>Technician workload &amp; priority mix</h2>
          </div>
          {data.workload.length ? (
            <ul className="unit-head-workload-chart">
              {data.workload.slice(0, 5).map((technician) => (
                <li key={technician.id}>
                  <span>{technician.fullName}</span>
                  <span className="unit-head-workload-track">
                    <i
                      style={{
                        width: `${(technician.activeCount / maximumWorkload) * 100}%`,
                      }}
                    />
                  </span>
                  <strong>{technician.activeCount}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="unit-head-overview-empty">
              No active technicians are available.
            </p>
          )}
          <div className="unit-head-priority-mix">
            <h3>Open priority mix ({data.openCount})</h3>
            <div
              className="unit-head-priority-mix-bar"
              role="img"
              aria-label={priorityOrder
                .map(
                  (priority) =>
                    `${priority} ${data.priorityCounts[priority]}`,
                )
                .join(", ")}
            >
              {priorityOrder.map((priority) =>
                data.priorityCounts[priority] > 0 ? (
                  <i
                    className={`unit-head-priority-mix-${priority}`}
                    key={priority}
                    style={{
                      flexGrow: data.priorityCounts[priority],
                      flexBasis: 0,
                    }}
                  />
                ) : null,
              )}
            </div>
            <ul>
              {priorityOrder.map((priority) => (
                <li key={priority}>
                  <i className={`unit-head-priority-mix-${priority}`} />
                  <span>{priority}</span>
                  <strong>{data.priorityCounts[priority]}</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <section className="unit-head-panel unit-head-attention-panel">
        <div className="unit-head-overview-panel-heading">
          <div>
            <h2>Attention required: overdue &amp; unassigned</h2>
            <p>Open items needing follow-up based on assignment or category SLA.</p>
          </div>
          <Link href="/unit-head/complaints">View all →</Link>
        </div>
        {data.attention.length ? (
          <ul className="unit-head-attention-list">
            {data.attention.slice(0, 5).map((complaint) => (
              <li key={complaint.id}>
                <Link
                  className="unit-head-attention-ticket"
                  href={`/unit-head/complaints/${encodeURIComponent(complaint.id)}`}
                >
                  {complaint.ticketNo}
                </Link>
                <span className="unit-head-attention-issue">
                  <strong>{complaint.title}</strong>
                  <small>
                    {complaint.category} · {complaint.building}
                    {complaint.room ? ` · ${complaint.room}` : ""}
                  </small>
                </span>
                <span
                  className={`unit-head-attention-age ${
                    complaint.isOverdue ? "is-overdue" : ""
                  }`}
                >
                  {complaint.isOverdue ? "Overdue" : "Unassigned"}{" "}
                  {formatDuration(complaint.elapsedMilliseconds)}
                </span>
                <span
                  className={`unit-head-priority ${
                    complaint.priority
                      ? `unit-priority-${complaint.priority}`
                      : "unit-priority-unset"
                  }`}
                >
                  {complaint.priority ?? "Not set"}
                </span>
                <Link
                  className="unit-head-attention-action"
                  href={`/unit-head/complaints/${encodeURIComponent(complaint.id)}`}
                >
                  Triage now
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="unit-head-overview-empty">
            No overdue or unassigned open complaints need attention.
          </p>
        )}
      </section>
    </section>
  );
}
