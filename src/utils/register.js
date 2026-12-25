const LIMIT = { Critical: 1, High: 3, Medium: 7, Low: 14 };
export const urgencyOf = (i) => i.aiAnalysis?.recommendedUrgency || i.urgency || "";
export const daysOpen = (i) => {
  const t = Date.parse(i.createdAt);
  return Number.isNaN(t) ? null : Math.max(0, Math.floor((Date.now() - t) / 86400000));
};
export const isOverdue = (i) =>
  i.status !== "Resolved" && daysOpen(i) !== null && daysOpen(i) > (LIMIT[urgencyOf(i)] ?? 7);
export function summaryText(list) {
  const count = (status) => list.filter((i) => i.status === status).length;
  const open = list.filter((i) => i.status !== "Resolved").sort((x, y) => (daysOpen(y) ?? 0) - (daysOpen(x) ?? 0));
  return [`FixMyCity Summary - ${new Date().toLocaleDateString("en-IN")}`,
    `Total: ${list.length} | Pending: ${count("Pending")} | In Progress: ${count("In Progress")} | Resolved: ${count("Resolved")}`,
    `Overdue: ${list.filter(isOverdue).length}`,
    ...open.slice(0, 3).map((i) => `- ${i.trackingId}: ${i.title} (${daysOpen(i) ?? "?"} days)`)].join("\n");
}
export function downloadCsv(list) {
  const cell = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formulas
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = [["Tracking ID", "Title", "Category", "Location", "Status", "Urgency", "Officer", "Created", "Days open", "Overdue"],
    ...list.map((i) => [i.trackingId, i.title, i.category, i.location, i.status, urgencyOf(i), i.assignedOfficer, i.createdAt, daysOpen(i), isOverdue(i) ? "Yes" : "No"])];
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: "fixmycity-complaints.csv" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
