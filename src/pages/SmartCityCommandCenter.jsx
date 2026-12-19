import React, { useMemo, useState } from "react";

const CATEGORIES = [
  "Road Damage", "Sanitation", "Water Supply",
  "Streetlight", "Drainage", "Other",
];

const COLORS = {
  green: "#245c45",
  ink: "#1c2b24",
  muted: "#78867e",
  line: "#e8ece9",
  red: "#dc2626",
  orange: "#ea580c",
  amber: "#b7791f",
  blue: "#2563a5",
};

const cardStyle = {
  background: "#fff",
  border: `1px solid ${COLORS.line}`,
  borderRadius: 16,
  padding: 20,
  boxShadow: "0 3px 12px rgba(20,40,30,0.035)",
};

const getUrgency = (issue) =>
  issue.aiAnalysis?.recommendedUrgency ||
  issue.aiAnalysis?.urgency ||
  issue.urgency ||
  "Unspecified";

const getAddress = (issue) => {
  const raw = typeof issue.location === "string" ? issue.location : "";
  return raw.split(/[|｜]/)[0].replace(/\s+/g, " ").trim() || "Location unavailable";
};

const formatDate = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

function Metric({ label, value, note, tone = "green" }) {
  const colors = {
    green: ["#e8f1ed", "#245c45"],
    amber: ["#fff5df", "#b7791f"],
    blue: ["#eaf2fc", "#2563a5"],
    red: ["#fff0ef", "#dc2626"],
    purple: ["#f1edfa", "#7356a6"],
  };
  const [bg, fg] = colors[tone] || colors.green;
  return (
    <div style={cardStyle}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <span style={{ color: COLORS.muted, fontSize: 13 }}>{label}</span>
        <span style={{ width: 10, height: 10, borderRadius: 20, background: fg, boxShadow: `0 0 0 5px ${bg}` }} />
      </div>
      <div style={{ color: fg, fontSize: 32, fontWeight: 800, marginTop: 16 }}>{value}</div>
      <div style={{ color: COLORS.muted, fontSize: 11, marginTop: 5 }}>{note}</div>
    </div>
  );
}

function SmartCityCommandCenter({ issues = [] }) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [search, setSearch] = useState("");

  const stats = useMemo(() => {
    const count = (status) => issues.filter((i) => i.status === status).length;
    const awaiting = count("Awaiting Citizen Confirmation");
    const reopened = count("Reopened");
    const resolved = count("Resolved");
    const pending = count("Pending");
    const inProgress = issues.filter((i) => ["In Progress", "In-Progress"].includes(i.status)).length;
    const active = issues.length - resolved;
    const resolutionRate = issues.length ? Math.round((resolved / issues.length) * 100) : 0;
    const critical = issues.filter((i) => getUrgency(i) === "Critical");
    const high = issues.filter((i) => getUrgency(i) === "High");
    return { total: issues.length, pending, inProgress, resolved, awaiting, reopened, active, resolutionRate, critical, high };
  }, [issues]);

  const categoryData = useMemo(() => CATEGORIES.map((name) => ({
    name,
    count: issues.filter((i) => (i.category || "Other") === name).length,
  })), [issues]);

  const areaData = useMemo(() => {
    const grouped = new Map();
    issues.forEach((issue) => {
      const name = getAddress(issue);
      const key = name.toLocaleLowerCase();
      const row = grouped.get(key) || { name, total: 0, critical: 0, high: 0, open: 0 };
      row.total += 1;
      if (getUrgency(issue) === "Critical") row.critical += 1;
      if (getUrgency(issue) === "High") row.high += 1;
      if (issue.status !== "Resolved") row.open += 1;
      grouped.set(key, row);
    });
    return [...grouped.values()].sort((a, b) => b.total - a.total).slice(0, 6);
  }, [issues]);

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...issues]
      .filter((issue) => statusFilter === "All" || issue.status === statusFilter)
      .filter((issue) => categoryFilter === "All" || issue.category === categoryFilter)
      .filter((issue) => !q || [issue.title, issue.trackingId, issue.location, issue.description]
        .some((value) => String(value || "").toLowerCase().includes(q)))
      .sort((a, b) => {
        const rank = (issue) => ({ Critical: 0, High: 1, Medium: 2, Low: 3 }[getUrgency(issue)] ?? 4);
        return rank(a) - rank(b);
      })
      .slice(0, 12);
  }, [issues, statusFilter, categoryFilter, search]);

  const statusOptions = [
    "All", "Pending", "In Progress", "Awaiting Citizen Confirmation", "Reopened", "Resolved",
  ];

  return (
    <div style={{ padding: "clamp(16px, 3vw, 30px)", background: "#f5f7f5", minHeight: "100vh", color: COLORS.ink }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
        <div>
          <div style={{ color: "#668174", fontSize: 11, fontWeight: 800, letterSpacing: 2, marginBottom: 8 }}>
            FIXMYCITY / CITY INTELLIGENCE
          </div>
          <h1 style={{ margin: 0, fontSize: "clamp(24px, 3vw, 32px)" }}>Smart City Command Center</h1>
          <p style={{ color: COLORS.muted, margin: "8px 0 0" }}>
            City-wide complaint monitoring, service performance and priority signals.
          </p>
        </div>
        <div style={{ background: "#e8f3ec", color: "#187346", padding: "9px 14px", borderRadius: 30, fontSize: 12, fontWeight: 700 }}>
          ● COMPLAINT DATA CONNECTED
        </div>
      </header>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 14, marginBottom: 20 }}>
        <Metric label="Total complaints" value={stats.total} note="All submitted records" />
        <Metric label="Pending action" value={stats.pending} note="Awaiting authority action" tone="amber" />
        <Metric label="In progress" value={stats.inProgress} note="Currently being handled" tone="blue" />
        <Metric label="Awaiting citizen" value={stats.awaiting} note="Work marked complete; confirmation due" tone="purple" />
        <Metric label="Reopened" value={stats.reopened} note="Citizen says issue remains" tone="red" />
        <Metric label="Resolved" value={stats.resolved} note={`${stats.resolutionRate}% of all complaints`} tone="green" />
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.15fr) minmax(280px, .85fr)", gap: 18, marginBottom: 20 }}>
        <div style={cardStyle}>
          <h3 style={{ margin: "0 0 5px" }}>Priority watchlist</h3>
          <p style={{ color: COLORS.muted, fontSize: 13, margin: "0 0 16px" }}>Critical and high-urgency reports requiring attention.</p>
          {[...stats.critical, ...stats.high].slice(0, 6).length === 0 ? (
            <p style={{ color: COLORS.muted, fontSize: 14 }}>No critical or high-urgency complaints currently recorded.</p>
          ) : (
            <div style={{ display: "grid", gap: 9 }}>
              {[...stats.critical, ...stats.high].slice(0, 6).map((issue) => {
                const urgency = getUrgency(issue);
                const tone = urgency === "Critical" ? COLORS.red : COLORS.orange;
                return (
                  <div key={issue.id} style={{ border: "1px solid #f0e8e5", background: "#fffaf9", borderRadius: 11, padding: "12px 14px", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: 13 }}>{issue.title || "Untitled complaint"}</strong>
                      <div style={{ color: COLORS.muted, fontSize: 11, marginTop: 4 }}>{issue.trackingId || "No tracking ID"} · {getAddress(issue)}</div>
                    </div>
                    <span style={{ color: tone, fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>{urgency.toUpperCase()}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={cardStyle}>
          <h3 style={{ margin: "0 0 5px" }}>Department / category load</h3>
          <p style={{ color: COLORS.muted, fontSize: 13, margin: "0 0 15px" }}>Share of reports by civic issue type.</p>
          {categoryData.map((item) => {
            const width = stats.total ? (item.count / stats.total) * 100 : 0;
            return (
              <div key={item.name} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6 }}>
                  <span>{item.name}</span><strong>{item.count}</strong>
                </div>
                <div style={{ height: 7, borderRadius: 20, background: "#edf1ee", overflow: "hidden" }}>
                  <div style={{ width: `${width}%`, height: "100%", background: COLORS.green, borderRadius: 20 }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(260px, .8fr)", gap: 18, marginBottom: 20 }}>
        <div style={cardStyle}>
          <h3 style={{ margin: "0 0 5px" }}>Area intelligence</h3>
          <p style={{ color: COLORS.muted, fontSize: 13, margin: "0 0 12px" }}>Localities ranked by complaint volume. This is derived from the location text citizens submitted.</p>
          {areaData.length === 0 ? <p style={{ color: COLORS.muted }}>No location data available yet.</p> : areaData.map((area, index) => (
            <div key={`${area.name}-${index}`} style={{ padding: "12px 0", borderBottom: "1px solid #edf0ed" }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ width: 28, height: 28, display: "grid", placeItems: "center", background: "#eaf1ed", color: COLORS.green, borderRadius: 8, fontWeight: 800, fontSize: 12 }}>{index + 1}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ fontSize: 13 }}>{area.name}</strong>
                  <div style={{ color: COLORS.muted, fontSize: 11, marginTop: 3 }}>{area.open} not finally resolved · {area.total} total</div>
                </div>
                <strong>{area.total}</strong>
              </div>
              <div style={{ height: 6, background: "#edf1ee", borderRadius: 20, margin: "10px 0 7px", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${(area.total / Math.max(1, areaData[0].total)) * 100}%`, background: COLORS.green }} />
              </div>
              <div style={{ display: "flex", gap: 14, fontSize: 11 }}>
                <span style={{ color: COLORS.red, fontWeight: 700 }}>Critical: {area.critical}</span>
                <span style={{ color: COLORS.orange, fontWeight: 700 }}>High: {area.high}</span>
              </div>
            </div>
          ))}
        </div>

        <div style={cardStyle}>
          <h3 style={{ margin: "0 0 5px" }}>Resolution pipeline</h3>
          <p style={{ color: COLORS.muted, fontSize: 13, margin: "0 0 18px" }}>Current distribution across the complaint lifecycle.</p>
          {[
            ["Pending", stats.pending, COLORS.amber],
            ["In Progress", stats.inProgress, COLORS.blue],
            ["Awaiting Citizen", stats.awaiting, "#7356a6"],
            ["Reopened", stats.reopened, COLORS.red],
            ["Resolved", stats.resolved, "#16834a"],
          ].map(([label, value, color]) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid #edf0ed" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 13 }}>
                <span style={{ width: 8, height: 8, borderRadius: 10, background: color }} />{label}
              </span>
              <strong style={{ color }}>{value}</strong>
            </div>
          ))}
          <div style={{ marginTop: 18, padding: 14, background: "#f4f7f4", borderRadius: 12 }}>
            <div style={{ color: COLORS.muted, fontSize: 11, fontWeight: 700 }}>FINAL RESOLUTION RATE</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: COLORS.green, marginTop: 5 }}>{stats.resolutionRate}%</div>
            <div style={{ color: COLORS.muted, fontSize: 11 }}>Only citizen-confirmed complaints count as resolved.</div>
          </div>
        </div>
      </section>

      <section style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0 }}>Complaint intelligence register</h3>
            <p style={{ color: COLORS.muted, fontSize: 13, margin: "5px 0 0" }}>Filter and inspect the latest records, prioritised by urgency.</p>
          </div>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, ID or location" style={{ minWidth: 220, maxWidth: "100%", padding: "10px 12px", border: "1px solid #dfe6df", borderRadius: 9, fontSize: 12 }} />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: "9px 11px", border: "1px solid #dfe6df", borderRadius: 9, background: "#fff" }}>
            {statusOptions.map((value) => <option key={value} value={value}>{value === "All" ? "All statuses" : value}</option>)}
          </select>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ padding: "9px 11px", border: "1px solid #dfe6df", borderRadius: 9, background: "#fff" }}>
            <option value="All">All categories</option>
            {CATEGORIES.map((value) => <option key={value}>{value}</option>)}
          </select>
          <span style={{ color: COLORS.muted, fontSize: 12, alignSelf: "center" }}>{filteredIssues.length} shown (max 12)</span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", textAlign: "left" }}>
            <thead><tr style={{ color: "#819087", fontSize: 11 }}>
              {["COMPLAINT", "CATEGORY", "AREA", "URGENCY", "STATUS", "REPORTED"].map((h) => <th key={h} style={{ padding: "11px 8px", borderBottom: "1px solid #edf0ed" }}>{h}</th>)}
            </tr></thead>
            <tbody>
              {filteredIssues.map((issue) => {
                const urgency = getUrgency(issue);
                const color = urgency === "Critical" ? COLORS.red : urgency === "High" ? COLORS.orange : urgency === "Medium" ? COLORS.amber : COLORS.green;
                return <tr key={issue.id} style={{ borderBottom: "1px solid #f0f2f0", fontSize: 12 }}>
                  <td style={{ padding: "13px 8px" }}><strong>{issue.title || "Untitled"}</strong><div style={{ color: COLORS.muted, fontSize: 10, marginTop: 3 }}>{issue.trackingId || "No tracking ID"}</div></td>
                  <td style={{ padding: "13px 8px" }}>{issue.category || "Other"}</td>
                  <td style={{ padding: "13px 8px", maxWidth: 180 }}>{getAddress(issue)}</td>
                  <td style={{ padding: "13px 8px", color, fontWeight: 800 }}>{urgency}</td>
                  <td style={{ padding: "13px 8px" }}>{issue.status || "Pending"}</td>
                  <td style={{ padding: "13px 8px", whiteSpace: "nowrap" }}>{formatDate(issue.createdAt)}</td>
                </tr>;
              })}
              {filteredIssues.length === 0 && <tr><td colSpan="6" style={{ padding: 22, textAlign: "center", color: COLORS.muted }}>No complaints match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <p style={{ color: "#9aa59e", fontSize: 11, textAlign: "center", marginTop: 22 }}>
        FIXMYCITY · SMART CITY INTELLIGENCE · METRICS ARE CALCULATED FROM CURRENT COMPLAINT RECORDS
      </p>
    </div>
  );
}

export default SmartCityCommandCenter;
