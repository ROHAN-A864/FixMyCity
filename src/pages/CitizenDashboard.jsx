import StatCard from "../components/StatCard";
import IssueCard from "../components/IssueCard";
import StatusTimeline from "../components/StatusTimeline";

import { t } from "../i18n";

function CitizenDashboard({ issues, setActivePage, language = "en", onLanguageChange }) {
  return (
    <section className="dashboard-page">
      <div className="welcome">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"12px",flexWrap:"wrap"}}><span>{t(language, "YOUR NEIGHBOURHOOD")}</span><label style={{display:"inline-flex",alignItems:"center",gap:"7px",fontSize:"12px",fontWeight:700}}>🌐 <select aria-label="Choose Language" value={language} onChange={(e)=>onLanguageChange?.(e.target.value)} style={{border:"1px solid #dce5df",borderRadius:"8px",padding:"7px 10px",background:"#fff",color:"#26372b"}}><option value="en">English</option><option value="hi">हिन्दी</option></select></label></div>
        <h1>{t(language, "Let's make our city")}<br />{t(language, "a better place.")}</h1>
        <p>{t(language, "Report local problems and help your community.")}</p>

        <button onClick={() => setActivePage("report")}>
          {t(language, "+ Report an Issue")}
        </button>
      </div>

      <h2>{t(language, "Community Reports")}</h2>

      <div className="stats">
        <StatCard label={t(language, "Total Reports")} value={issues.length} icon="▤" />
        <StatCard label={t(language, "Pending")} value={issues.filter(i => i.status === "Pending").length} icon="◷" />
        <StatCard label={t(language, "In Progress")} value={issues.filter(i => i.status === "In Progress").length} icon="↻" />
        <StatCard label={t(language, "Resolved")} value={issues.filter(i => i.status === "Resolved").length} icon="✓" />
      </div>

      <h2>{t(language, "Recent Issues")}</h2>

      <div className="issue-list">
        {issues.map(issue => (
          <div className="citizen-issue" key={issue.id}>
  <IssueCard issue={issue} language={language} />
  <StatusTimeline status={issue.status} language={language} />

  {issue.trackingId && (
    <div className="tracking-id">
      <span>{t(language, "YOUR TRACKING ID")}</span>
      <strong>{issue.trackingId}</strong>
    </div>
  )}
</div>
        ))}
      </div>
    </section>
  );
}

export default CitizenDashboard;