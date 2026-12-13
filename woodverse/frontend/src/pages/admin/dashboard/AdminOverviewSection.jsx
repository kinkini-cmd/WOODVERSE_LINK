import { Boxes, ChevronRight, RefreshCw } from "lucide-react";
import { ActivityItem, AdminMetricCard, AdminPanel, HealthLine } from "../dashboardParts";
import { metricCards, provinceSales } from "../seed.js";

export function PendingApprovalsPanel({ approvals, onViewAll, onApprove, onReview }) {
  return (
    <AdminPanel title="Pending Approvals" detail="New entities awaiting verification" action="View All" onAction={onViewAll}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-line/50 text-xs font-medium uppercase text-muted">
            <tr>
              <th className="px-6 py-4">Entity Name</th>
              <th className="px-4 py-4">Type</th>
              <th className="px-4 py-4">Requested On</th>
              <th className="px-4 py-4">Status</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/30">
            {approvals.map((item) => (
              <tr key={item.id}>
                <td className="px-6 py-4">
                  <span className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-100 font-bold text-ink dark:bg-amber-950/40 dark:text-amber-200">
                      {item.initials}
                    </span>
                    <span>
                      <strong className="block">{item.name}</strong>
                      <span className="text-xs font-medium text-muted">{item.email}</span>
                    </span>
                  </span>
                </td>
                <td className="px-4 py-4">
                  <span className="rounded px-2 py-1 text-xs font-medium uppercase text-forest dark:text-brand-300 bg-brand-400/10 dark:bg-brand-400/20 dark:text-brand-300">
                    {item.type}
                  </span>
                </td>
                <td className="px-4 py-4 text-muted">{item.requested}</td>
                <td className="px-4 py-4">
                  <span className="font-bold text-amber-600 dark:text-amber-400">• {item.status}</span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <button
                      onClick={() => onApprove(item)}
                      disabled={item.status === "Approved"}
                      className="min-h-9 rounded-md bg-brand-400 px-3 text-xs font-medium text-slate-900 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted hover:bg-brand-300 transition-colors"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => onReview(item)}
                      className="min-h-9 rounded-md border border-line bg-paper px-3 text-xs font-medium text-muted hover:bg-line/50 transition-colors dark:bg-slate-900/50 dark:border-line/20 dark:text-brand-300"
                    >
                      Review
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {approvals.length === 0 && (
          <p className="p-3 text-sm font-medium text-muted">No approvals match your search.</p>
        )}
      </div>
    </AdminPanel>
  );
}

export function AdminOverviewSection({
  visibleApprovals,
  visibleActivities,
  showAllActivities,
  liveMetrics = null,
  systemHealth = null,
  onOpenApprovalManager,
  onApprove,
  onReview,
  onRefreshActivity,
  onToggleShowAllActivities,
  onOpenSupport,
}) {
  const cards = liveMetrics
    ? [
        { ...metricCards[0], value: `LKR ${new Intl.NumberFormat("en-LK").format(liveMetrics.totalRevenue)}` },
        { ...metricCards[1], value: String(liveMetrics.totalOrders) },
        { ...metricCards[2], value: String(liveMetrics.activeVendors) },
        { ...metricCards[3], value: String(liveMetrics.pendingApprovals) },
        { ...metricCards[4], value: String(liveMetrics.customers) },
        { ...metricCards[5], value: String(liveMetrics.totalProducts) },
      ]
    : metricCards;

  const healthLines = systemHealth
    ? [
        { ...systemHealth.api, tone: "bg-white" },
        { ...systemHealth.database, tone: systemHealth.database?.value >= 80 ? "bg-green-300" : "bg-amber-300" },
        { ...systemHealth.aiService, tone: systemHealth.aiService?.value >= 80 ? "bg-green-300" : "bg-amber-300" },
      ]
    : [
        { label: "Inventory Sync", status: "Optimal", value: 94, tone: "bg-green-300" },
        { label: "Payment Gateway", status: "Active", value: 100, tone: "bg-white" },
        { label: "Logistics API", status: "Delay", value: 66, tone: "bg-amber-300" },
      ];

  return (
    <>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {cards.map((card) => (
          <AdminMetricCard key={card.label} {...card} />
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_290px]">
        <div className="grid content-start gap-4">
          <PendingApprovalsPanel
            approvals={visibleApprovals}
            onViewAll={onOpenApprovalManager}
            onApprove={onApprove}
            onReview={onReview}
          />

          <AdminPanel title="Regional Sales Performance" detail="Volume comparison across Sri Lankan provinces">
            <div className="grid h-56 grid-cols-5 items-end gap-4 px-6 pt-8">
              {provinceSales.map(([province, value]) => (
                <div key={province} className="grid h-full content-end gap-2">
                  <div className="flex h-40 items-end rounded-t-lg bg-line/50">
                    <div className="w-full rounded-t-lg bg-brand-400" style={{ height: `${value}%` }} />
                  </div>
                  <span className="text-center text-xs font-medium text-muted">{province}</span>
                </div>
              ))}
            </div>
          </AdminPanel>
        </div>

        <aside className="grid content-start gap-4">
          <section className="rounded-xl bg-brand-600 p-4 text-white shadow-xl shadow-brand-600/20">
            <div className="mb-6 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-lg bg-white/15">
                <Boxes className="h-5 w-5" />
              </span>
              <h3 className="text-xl font-bold">System Health</h3>
            </div>
            {healthLines.map((line) => (
              <HealthLine
                key={line.label}
                label={line.label}
                status={line.latencyMs != null ? `${line.status} (${line.latencyMs}ms)` : line.status}
                value={line.value}
                tone={line.tone}
              />
            ))}
            <p className="mt-3 rounded-lg border border-white/15 bg-white/10 p-4 text-sm font-medium italic leading-relaxed text-white/80">
              {systemHealth ? "Live dependency probes from Express API, PostgreSQL, and AI NLU service." : "Next scheduled maintenance in 14 hours. No downtime expected."}
            </p>
          </section>

          <section className="rounded-xl border border-line/30 bg-paper p-4 shadow-sm dark:border-line/20 dark:bg-slate-900/50">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-ink dark:text-brand-50">Recent Activity</h3>
              <button
                onClick={onRefreshActivity}
                className="grid h-9 w-9 place-items-center rounded-full hover:bg-line/50 transition-colors"
                aria-label="Refresh activity"
              >
                <RefreshCw className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-3">
              {visibleActivities.map((item, index) => (
                <ActivityItem key={`${item.title}-${index}`} item={item} />
              ))}
            </div>
            <button
              onClick={onToggleShowAllActivities}
              className="mt-7 min-h-11 w-full rounded-md border border-line bg-paper text-sm font-medium text-muted hover:bg-line/50 transition-colors dark:border-line/20 dark:bg-slate-900/50 dark:text-brand-300"
            >
              {showAllActivities ? "Show Latest Activity" : "View All Activity"}
            </button>
          </section>

          <section className="rounded-xl border border-line/30 bg-line/50 p-4 dark:border-line/20 dark:bg-slate-900/50">
            <h3 className="text-xl font-bold text-amber-600 dark:text-amber-300">Need Assistance?</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Our dedicated ERP support team is available for enterprise-level troubleshooting.
            </p>
            <button
              onClick={onOpenSupport}
              className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-forest dark:text-brand-300 hover:text-brand-300 transition-colors"
            >
              Open Support Ticket <ChevronRight className="h-4 w-4" />
            </button>
          </section>
        </aside>
      </section>
    </>
  );
}
