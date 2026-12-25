
import { useState } from "react";
import IssueCard from "../components/IssueCard";
import Analytics from "../components/Analytics";
import RegisterTools from "../components/RegisterTools";
import { isOverdue } from "../utils/register";

function AuthorityDashboard({
  issues,
  updateIssueStatus,
  updateIssueAssignment,
  assignUnassignedIssues,
  setActivePage,
  showOnlyRegister = false,
  language,
}) {
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [expandedIssueId, setExpandedIssueId] = useState(null);

  const officers = [
    "Rahul Sharma",
    "Amit Verma",
    "Priya Singh",
    "Vikas Kumar",
    "Neha Gupta",
  ];

  const urgencyOrder = {
    Critical: 1,
    High: 2,
    Medium: 3,
    Low: 4,
  };

  const getPriority = (issue) => {
    const aiUrgency = issue.aiAnalysis?.recommendedUrgency;
    const citizenUrgency = issue.urgency;

    return Math.min(
      urgencyOrder[aiUrgency] || 5,
      urgencyOrder[citizenUrgency] || 5
    );
  };

  const sortedIssues = [...issues].sort(
    (a, b) => getPriority(a) - getPriority(b)
  );

  // Decision-support insights are calculated from the complaint records already
  // available in the dashboard. They are recommendations, not live AI predictions.
  const getIssueUrgency = (issue) =>
    issue.aiAnalysis?.recommendedUrgency ||
    issue.aiAnalysis?.urgency ||
    issue.urgency ||
    "Unspecified";

  const isOpenIssue = (issue) =>
    !["Resolved", "Awaiting Citizen Confirmation"].includes(issue.status);

  const getAreaName = (issue) => {
    const raw = typeof issue.location === "string" ? issue.location : "";
    const address = raw.split(/[|｜]/)[0].trim();
    return address || "Location unavailable";
  };

  const getDepartment = (issue) => {
    // AI sometimes correctly detects urgency/safety risks while leaving the
    // category as "Other". Use the complaint text and AI evidence as fallback.
    const citizenCategory = (issue.category || "").trim();
    const aiCategory = (issue.aiAnalysis?.category || "").trim();

    const category =
      (!citizenCategory || citizenCategory.toLowerCase() === "other") &&
      aiCategory
        ? aiCategory
        : (citizenCategory || aiCategory || "Other");

    const evidenceText = [
      category,
      issue.title,
      issue.description,
      issue.details,
      issue.aiAnalysis?.reason,
      ...(Array.isArray(issue.aiAnalysis?.safetyRisks)
        ? issue.aiAnalysis.safetyRisks
        : []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    if (
      /street\s*light|streetlight|electric|electrical|power\s*line|live\s*wire|exposed\s*wire|broken\s*wire|shock|electrocut|lighting|lamp\s*post/.test(evidenceText)
    ) return "Electrical";

    if (
      /road|pothole|street\s*damage|footpath|pavement/.test(evidenceText)
    ) return "Roads & Infrastructure";

    if (/water|pipeline|tap|supply/.test(evidenceText)) return "Water Supply";

    if (/drain|sewer|sewage|overflow/.test(evidenceText)) {
      return "Drainage & Sewerage";
    }

    if (/sanitation|waste|garbage|rubbish|dump/.test(evidenceText)) {
      return "Sanitation";
    }

    return "General Services";
  };

  const getAgeInDays = (issue) => {
    const rawDate =
      issue.createdAt ||
      issue.created_at ||
      issue.submittedAt ||
      issue.submitted_at ||
      issue.date;
    if (!rawDate) return null;
    const date = new Date(rawDate);
    if (Number.isNaN(date.getTime())) return null;
    return Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000));
  };

  const priorityRecommendations = [...issues]
    .filter(isOpenIssue)
    .sort((a, b) => getPriority(a) - getPriority(b))
    .slice(0, 5)
    .map((issue) => {
      const urgency = getIssueUrgency(issue);
      const reasons = [];
      if (urgency === "Critical") reasons.push("AI/citizen urgency is Critical");
      else if (urgency === "High") reasons.push("High urgency reported");
      if (issue.aiAnalysis?.safetyRisks?.length) reasons.push("Potential safety risk identified");
      if (issue.status === "Reopened") reasons.push("Reopened after citizen review");
      const age = getAgeInDays(issue);
      if (age !== null && age >= 3) reasons.push(`Open for ${age} days`);
      return { ...issue, _recommendationReason: reasons.join(" · ") || "Open complaint awaiting action" };
    });

  const areaRiskData = Object.values(
    issues.filter(isOpenIssue).reduce((groups, issue) => {
      const name = getAreaName(issue);
      const key = name.toLowerCase();
      if (!groups[key]) groups[key] = { name, total: 0, critical: 0, high: 0 };
      groups[key].total += 1;
      const urgency = getIssueUrgency(issue);
      if (urgency === "Critical") groups[key].critical += 1;
      if (urgency === "High") groups[key].high += 1;
      return groups;
    }, {})
  ).sort((a, b) => (b.critical * 3 + b.high * 2 + b.total) - (a.critical * 3 + a.high * 2 + a.total)).slice(0, 5);

  const departmentWorkload = Object.values(
    issues.filter(isOpenIssue).reduce((groups, issue) => {
      const name = getDepartment(issue);
      if (!groups[name]) groups[name] = { name, total: 0, critical: 0 };
      groups[name].total += 1;
      if (getIssueUrgency(issue) === "Critical") groups[name].critical += 1;
      return groups;
    }, {})
  ).sort((a, b) => b.total - a.total);

  const officerWorkload = Object.values(
    issues.reduce((groups, issue) => {
      const name = issue.assignedOfficer || "Unassigned";
      if (!groups[name]) {
        groups[name] = {
          name,
          total: 0,
          open: 0,
          resolved: 0,
          critical: 0,
        };
      }
      groups[name].total += 1;
      if (issue.status === "Resolved") groups[name].resolved += 1;
      if (isOpenIssue(issue)) groups[name].open += 1;
      if (getIssueUrgency(issue) === "Critical" && isOpenIssue(issue)) {
        groups[name].critical += 1;
      }
      return groups;
    }, {})
  ).sort((a, b) => {
    if (a.name === "Unassigned") return 1;
    if (b.name === "Unassigned") return -1;
    return b.open - a.open;
  });

  const totalOpenComplaints = issues.filter(isOpenIssue).length;
  const totalResolvedComplaints = issues.filter(
    (issue) => issue.status === "Resolved"
  ).length;
  const unassignedComplaints = issues.filter(
    (issue) => !issue.assignedOfficer && isOpenIssue(issue)
  ).length;

  const delayRiskIssues = issues
    .filter(isOpenIssue)
    .map((issue) => ({ ...issue, _age: getAgeInDays(issue) }))
    .filter((issue) => issue._age !== null && issue._age >= 3)
    .sort((a, b) => b._age - a._age)
    .slice(0, 5);

  const getUrgencyColor = (urgency) => {
    const colors = {
      Critical: ["#fee2e2", "#b91c1c", "#ef4444"],
      High: ["#ffedd5", "#c2410c", "#f97316"],
      Medium: ["#fef3c7", "#92400e", "#f59e0b"],
      Low: ["#dcfce7", "#166534", "#22c55e"],
    };

    return colors[urgency] || ["#f3f4f6", "#374151", "#9ca3af"];
  };

  const UrgencyBadge = ({ urgency, label }) => {
    const [background, color, border] =
      getUrgencyColor(urgency);

    return (
      <div style={{ marginTop: "10px" }}>
        <span style={{ fontSize: "13px", fontWeight: "600" }}>
          {label}
        </span>

        <span
          style={{
            display: "inline-block",
            marginLeft: "8px",
            padding: "5px 12px",
            borderRadius: "20px",
            fontSize: "12px",
            fontWeight: "700",
            background,
            color,
            border: `1px solid ${border}`,
          }}
        >
          {urgency || "Not specified"}
        </span>
      </div>
    );
  };

  return (
    <section className="dashboard-page">
      {!showOnlyRegister && (
        <>
      <div className="welcome">
        <span>AUTHORITY PORTAL</span>
        <h1>Manage Local Issues.</h1>
        <p>
          Review complaints, identify their exact locations
          and update their progress.
        </p>
      </div>

      <Analytics issues={issues} />

      {/* AI-ASSISTED DECISION SUPPORT */}
      <section
        className="authority-panel"
        style={{
          margin: "26px 0",
          padding: "22px",
          border: "1px solid #dce8e1",
          borderRadius: "16px",
          background: "#f8fbf9",
        }}
      >
        <div style={{ marginBottom: "18px" }}>
          <span style={{ color: "#648174", fontSize: "11px", fontWeight: 800, letterSpacing: "1.5px" }}>
            AUTHORITY INTELLIGENCE
          </span>
          <h2 style={{ margin: "6px 0" }}>Decision Support Center</h2>
          <p style={{ color: "#64748b", margin: 0 }}>
            Actionable recommendations calculated from current complaint records.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
          <div style={{ background: "#fff", border: "1px solid #e5eae6", borderRadius: "12px", padding: "16px" }}>
            <h3 style={{ marginTop: 0 }}>⚡ Priority Advisor</h3>
            <p style={{ color: "#64748b", fontSize: "12px" }}>Top open complaints to review first</p>
            {priorityRecommendations.length ? priorityRecommendations.map((issue) => (
              <div key={issue.id} style={{ borderTop: "1px solid #edf0ed", padding: "10px 0" }}>
                <strong style={{ fontSize: "13px" }}>{issue.title || "Untitled complaint"}</strong>
                <div style={{ color: "#64748b", fontSize: "11px", marginTop: "4px" }}>{issue.trackingId || "No tracking ID"} · {getIssueUrgency(issue)}</div>
                <div style={{ color: "#475569", fontSize: "11px", marginTop: "4px" }}>{issue._recommendationReason}</div>
              </div>
            )) : <p style={{ color: "#64748b", fontSize: "13px" }}>No open complaints need prioritisation.</p>}
          </div>

          <div style={{ background: "#fff", border: "1px solid #e5eae6", borderRadius: "12px", padding: "16px" }}>
            <h3 style={{ marginTop: 0 }}>📍 Area Risk Intelligence</h3>
            <p style={{ color: "#64748b", fontSize: "12px" }}>Areas with the largest open-complaint burden</p>
            {areaRiskData.length ? areaRiskData.map((area) => (
              <div key={area.name} style={{ borderTop: "1px solid #edf0ed", padding: "10px 0" }}>
                <div className="split-row" style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                  <strong style={{ fontSize: "12px" }}>{area.name}</strong>
                  <strong>{area.total}</strong>
                </div>
                <div style={{ color: "#64748b", fontSize: "11px", marginTop: "4px" }}>Critical: {area.critical} · High: {area.high}</div>
                <div style={{ height: "6px", background: "#edf1ee", borderRadius: "8px", marginTop: "8px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.min(100, (area.total / Math.max(1, areaRiskData[0].total)) * 100)}%`, background: area.critical ? "#dc2626" : area.high ? "#ea580c" : "#2f7657" }} />
                </div>
              </div>
            )) : <p style={{ color: "#64748b", fontSize: "13px" }}>No open area complaints found.</p>}
          </div>

          <div style={{ background: "#fff", border: "1px solid #e5eae6", borderRadius: "12px", padding: "16px" }}>
            <h3 style={{ marginTop: 0 }}>🏢 Department Workload</h3>
            <p style={{ color: "#64748b", fontSize: "12px" }}>Open complaints grouped by responsible department</p>
            {departmentWorkload.length ? departmentWorkload.map((department) => (
              <div key={department.name} style={{ borderTop: "1px solid #edf0ed", padding: "11px 0" }}>
                <div className="split-row" style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                  <strong style={{ fontSize: "12px" }}>{department.name}</strong>
                  <strong>{department.total}</strong>
                </div>
                <div style={{ color: "#64748b", fontSize: "11px", marginTop: "4px" }}>Critical cases: {department.critical}</div>
              </div>
            )) : <p style={{ color: "#64748b", fontSize: "13px" }}>No pending department workload.</p>}
          </div>

          <div style={{ background: "#fff", border: "1px solid #e5eae6", borderRadius: "12px", padding: "16px" }}>
            <h3 style={{ marginTop: 0 }}>⏳ Delay Risk Detector</h3>
            <p style={{ color: "#64748b", fontSize: "12px" }}>Open complaints at least 3 days old</p>
            {delayRiskIssues.length ? delayRiskIssues.map((issue) => (
              <div key={issue.id} style={{ borderTop: "1px solid #edf0ed", padding: "10px 0" }}>
                <strong style={{ fontSize: "13px" }}>{issue.title || "Untitled complaint"}</strong>
                <div style={{ color: "#64748b", fontSize: "11px", marginTop: "4px" }}>{issue.trackingId || "No tracking ID"}</div>
                <div style={{ color: "#b91c1c", fontSize: "12px", fontWeight: 700, marginTop: "4px" }}>Open for {issue._age} days</div>
              </div>
            )) : <p style={{ color: "#64748b", fontSize: "13px" }}>No complaints with a recorded date older than 3 days.</p>}
          </div>
        </div>

        <p style={{ color: "#64748b", fontSize: "11px", margin: "16px 0 0" }}>
          Note: These are rule-based decision-support insights from available complaint data. Delay detection requires a valid complaint creation date; recommendations should be reviewed by the authority.
        </p>
      </section>
        </>
      )}

      {showOnlyRegister ? (
        <>
          <h2>Registered Complaints</h2>
          <button
            type="button"
            onClick={assignUnassignedIssues}
            style={{
              padding: "13px 20px",
              margin: "15px 0 20px",
              border: "none",
              borderRadius: "9px",
              background: "#173f32",
              color: "#ffffff",
              fontWeight: "700",
              cursor: "pointer",
            }}
          >
            ✦ AI Assign Officers to All Pending Complaints
          </button>
          <p style={{ color: "#64748b", marginBottom: "20px" }}>
            Review, assign and update every registered complaint.
          </p>
        </>
      ) : (
        <section
          className="authority-panel"
          style={{
            margin: "26px 0",
            padding: "22px",
            border: "1px solid #dce8e1",
            borderRadius: "16px",
            background: "#f8fbf9",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "16px" }}>
            <div>
              <span style={{ color: "#648174", fontSize: "11px", fontWeight: 800, letterSpacing: "1.5px" }}>
                FIELD OPERATIONS
              </span>
              <h2 style={{ margin: "6px 0" }}>Officer Workload Overview</h2>
              <p style={{ color: "#64748b", margin: 0 }}>
                Monitor assignments and open workload without leaving the dashboard.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage?.("complaint-register")}
              style={{
                padding: "11px 16px",
                border: "none",
                borderRadius: "9px",
                background: "#173f32",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Open Complaint Register →
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px", marginBottom: "16px" }}>
            <div style={{ background: "#fff", border: "1px solid #e5eae6", borderRadius: "12px", padding: "14px" }}>
              <span style={{ color: "#64748b", fontSize: "11px" }}>TOTAL COMPLAINTS</span>
              <strong style={{ display: "block", fontSize: "25px", color: "#173f32" }}>{issues.length}</strong>
            </div>
            <div style={{ background: "#fff", border: "1px solid #e5eae6", borderRadius: "12px", padding: "14px" }}>
              <span style={{ color: "#64748b", fontSize: "11px" }}>OPEN WORKLOAD</span>
              <strong style={{ display: "block", fontSize: "25px", color: "#d97706" }}>{totalOpenComplaints}</strong>
            </div>
            <div style={{ background: "#fff", border: "1px solid #e5eae6", borderRadius: "12px", padding: "14px" }}>
              <span style={{ color: "#64748b", fontSize: "11px" }}>RESOLVED</span>
              <strong style={{ display: "block", fontSize: "25px", color: "#159568" }}>{totalResolvedComplaints}</strong>
            </div>
            <div style={{ background: "#fff", border: "1px solid #e5eae6", borderRadius: "12px", padding: "14px" }}>
              <span style={{ color: "#64748b", fontSize: "11px" }}>UNASSIGNED OPEN</span>
              <strong style={{ display: "block", fontSize: "25px", color: unassignedComplaints ? "#dc2626" : "#159568" }}>{unassignedComplaints}</strong>
            </div>
          </div>

          <div style={{ background: "#fff", border: "1px solid #e5eae6", borderRadius: "12px", padding: "16px" }}>
            <h3 style={{ margin: "0 0 12px" }}>Officer Assignment Summary</h3>
            {officerWorkload.length ? officerWorkload.map((officer) => (
              <div key={officer.name} style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px", alignItems: "center", borderTop: "1px solid #edf0ed", padding: "12px 0" }}>
                <strong style={{ fontSize: "13px" }}>{officer.name}</strong>
                <span style={{ color: "#64748b", fontSize: "12px" }}>Open: <strong style={{ color: "#173f32" }}>{officer.open}</strong></span>
                <span style={{ color: "#64748b", fontSize: "12px" }}>Resolved: <strong style={{ color: "#159568" }}>{officer.resolved}</strong></span>
                <span style={{ color: "#64748b", fontSize: "12px" }}>Critical: <strong style={{ color: officer.critical ? "#dc2626" : "#173f32" }}>{officer.critical}</strong></span>
              </div>
            )) : (
              <p style={{ color: "#64748b" }}>No officer assignments are available yet.</p>
            )}
          </div>
          <p style={{ color: "#64748b", fontSize: "11px", margin: "12px 0 0" }}>
            Workload is calculated from the current complaint records and assigned officer names.
          </p>
        </section>
      )}

      {showOnlyRegister && (
      <div className="issue-list">
        <RegisterTools overdueOnly={overdueOnly} setOverdueOnly={setOverdueOnly} all={issues} shown={overdueOnly ? sortedIssues.filter(isOverdue) : sortedIssues} language={language} />
        {(overdueOnly ? sortedIssues.filter(isOverdue) : sortedIssues).map((issue) => {
          const ai = issue.aiAnalysis;

          const isCritical =
            ai?.recommendedUrgency === "Critical" ||
            issue.urgency === "Critical";
          const isExpanded = expandedIssueId === issue.id;
          const urgencyLabel =
            ai?.recommendedUrgency || issue.urgency || "Unspecified";

          return (
            <div
              className="authority-item"
              key={issue.id}
              style={{
                border: isCritical
                  ? "1px solid #efb0b0"
                  : "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "10px 14px",
                marginBottom: "12px",
                background: isCritical ? "#fffafa" : "#ffffff",
                boxShadow: "0 2px 8px rgba(20, 45, 32, 0.04)",
              }}
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() =>
                  setExpandedIssueId(isExpanded ? null : issue.id)
                }
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "14px",
                  width: "100%",
                  padding: "8px 2px",
                  border: "none",
                  background: "transparent",
                  color: "#173f32",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "15px" }}>
                      {issue.title || "Untitled complaint"}
                    </strong>
                    {isCritical && (
                      <span style={{
                        padding: "3px 8px",
                        borderRadius: "20px",
                        background: "#fee2e2",
                        color: "#b91c1c",
                        fontSize: "10px",
                        fontWeight: 800,
                        letterSpacing: ".3px",
                      }}>
                        CRITICAL
                      </span>
                    )}
                  </span>
                  <span style={{ display: "block", marginTop: "5px", color: "#64748b", fontSize: "12px" }}>
                    {issue.trackingId || "No tracking ID"} · {issue.category || "Other"} · {issue.status || "Pending"} · {urgencyLabel}
                  </span>
                </span>
                <span style={{
                  flexShrink: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 11px",
                  borderRadius: "8px",
                  background: isExpanded ? "#e8f1ec" : "#f3f6f4",
                  color: "#174d38",
                  fontSize: "12px",
                  fontWeight: 700,
                }}>
                  {isExpanded ? "Hide details" : "View details"}
                  <span style={{ fontSize: "16px" }}>{isExpanded ? "−" : "+"}</span>
                </span>
              </button>

              {isExpanded && (
                <div style={{ paddingTop: "10px", borderTop: "1px solid #edf0ed" }}>
              {isCritical && (
                <div
                  style={{
                    background: "#fee2e2",
                    color: "#b91c1c",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    marginBottom: "15px",
                    fontWeight: "700",
                  }}
                >
                  ⚠ CRITICAL PRIORITY — Immediate Review Recommended
                </div>
              )}

              <IssueCard issue={issue} />

              {issue.trackingId && (
                <div className="tracking-id">
                  <span>COMPLAINT TRACKING ID</span>
                  <strong>{issue.trackingId}</strong>
                </div>
              )}

              {/* AI PRIORITY INTELLIGENCE */}

              <div
                style={{
                  marginTop: "18px",
                  padding: "16px",
                  background: "#f8fafc",
                  borderRadius: "10px",
                }}
              >
                <h3 style={{ marginTop: 0 }}>
                  ⚡ Complaint Priority Intelligence
                </h3>

                <UrgencyBadge
                  urgency={issue.urgency}
                  label="Citizen Reported Urgency:"
                />

                <UrgencyBadge
                  urgency={ai?.recommendedUrgency}
                  label="AI Recommended Urgency:"
                />

                {ai ? (
                  <>
                    <p>
                      <strong>AI Detected Category:</strong>{" "}
                      {ai.category}
                    </p>

                    <p>
                      <strong>AI Reasoning:</strong> {ai.reason}
                    </p>

                    <strong>Potential Safety Risks:</strong>

                    {ai.safetyRisks?.length > 0 ? (
                      <ul>
                        {ai.safetyRisks.map((risk, index) => (
                          <li key={index}>{risk}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>No specific safety risks identified.</p>
                    )}
                  </>
                ) : (
                  <p>AI analysis not available for this complaint.</p>
                )}

                <small style={{ color: "#64748b" }}>
                  AI recommendations are advisory.
                </small>
              </div>

              {/* COMPLAINT LOCATION */}

              <div className="authority-location">
                <strong>📍 Complaint Location</strong>

                <p>{issue.location || "Location not provided"}</p>

                {issue.latitude != null &&
                issue.longitude != null ? (
                  <>
                    <p>
                      Latitude: {issue.latitude.toFixed(6)}
                    </p>

                    <p>
                      Longitude: {issue.longitude.toFixed(6)}
                    </p>

                    {issue.accuracy != null && (
                      <p>
                        GPS accuracy: ±
                        {Math.round(issue.accuracy)} metres
                      </p>
                    )}

                    <a
                      href={`https://www.openstreetmap.org/?mlat=${issue.latitude}&mlon=${issue.longitude}#map=19/${issue.latitude}/${issue.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open exact location on map ↗
                    </a>
                  </>
                ) : (
                  <p>GPS coordinates unavailable.</p>
                )}
              </div>

              {/* OFFICER ASSIGNMENT */}

              
{/* AI AUTOMATIC OFFICER ASSIGNMENT */}

<div
  style={{
    marginTop: "20px",
    padding: "18px",
    borderRadius: "10px",
    background: "#f0f7f4",
    border: "1px solid #c5ded2",
  }}
>
  <h3 style={{ marginTop: 0 }}>
    🤖 AI Smart Officer Assignment
  </h3>

  {issue.assignedOfficer ? (
    <>
      <div
        style={{
          padding: "12px",
          background: "#dcfce7",
          borderRadius: "8px",
          marginBottom: "12px",
          color: "#166534",
          fontWeight: "700",
        }}
      >
        ✓ Automatically Assigned by AI
      </div>

      <p>
        <strong>Officer ID:</strong>{" "}
        {issue.officerId}
      </p>

      <p>
        <strong>Assigned Officer:</strong>{" "}
        {issue.assignedOfficer}
      </p>

      <p>
        <strong>Department:</strong>{" "}
        {issue.assignedDepartment}
      </p>

      <p>
        <strong>Assignment Method:</strong>{" "}
        {issue.assignmentMethod}
      </p>

      <p>
        <strong>AI Assignment Reason:</strong>{" "}
        {issue.assignmentReason}
      </p>
    </>
  ) : (
    <div
      style={{
        padding: "12px",
        background: "#fef3c7",
        borderRadius: "8px",
        color: "#92400e",
      }}
    >
      No suitable officer assigned. Manual review required.
    </div>
  )}
</div>


              {/* STATUS UPDATE + CITIZEN VERIFICATION */}

              <div style={{
                marginTop: "20px",
                padding: "16px",
                borderRadius: "10px",
                border: "1px solid #dbe5df",
                background: "#fbfdfb",
              }}>
                <label style={{ display: "block", marginBottom: "8px" }}>
                  Complaint Status
                </label>

                <div style={{ fontWeight: 700, marginBottom: "10px" }}>
                  {issue.status || "Pending"}
                </div>

                {issue.authorityNotification && (
                  <p role="status" style={{
                    padding: "10px 12px",
                    borderRadius: "8px",
                    background: issue.status === "Reopened" ? "#fff7ed" : "#ecfdf5",
                    color: issue.status === "Reopened" ? "#9a3412" : "#166534",
                  }}>
                    {issue.authorityNotification}
                  </p>
                )}

                {issue.status === "Awaiting Citizen Confirmation" ? (
                  <p style={{ color: "#92400e", marginBottom: 0 }}>
                    Waiting for the citizen to verify the completed work. This complaint is not finally resolved yet.
                  </p>
                ) : issue.status === "Resolved" ? (
                  <p style={{ color: "#166534", marginBottom: 0 }}>
                    ✓ Resolution confirmed by the citizen.
                  </p>
                ) : (
                  <>
                    <select
                      value={["Pending", "In Progress", "Reopened"].includes(issue.status) ? issue.status : "Pending"}
                      onChange={(e) => updateIssueStatus(issue.id, e.target.value)}
                      style={{ display: "block", width: "100%", marginBottom: "12px" }}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      {issue.status === "Reopened" && (
                        <option value="Reopened">Reopened</option>
                      )}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        const confirmed = window.confirm(
                          "Mark the work as completed? The citizen will be asked to verify it before the complaint becomes Resolved."
                        );
                        if (confirmed) {
                          updateIssueStatus(issue.id, "Awaiting Citizen Confirmation");
                        }
                      }}
                      style={{
                        padding: "11px 16px",
                        border: "none",
                        borderRadius: "8px",
                        background: "#173f32",
                        color: "#fff",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      ✓ Mark Work Completed
                    </button>
                  </>
                )}
              </div>
                </div>
              )}
            </div>
          );
        })}

        {issues.length === 0 && (
          <p>No complaints have been submitted yet.</p>
        )}
      </div>
      )}
    </section>
  );
}

export default AuthorityDashboard;
