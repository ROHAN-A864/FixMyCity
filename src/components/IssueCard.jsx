import StatusBadge from "./StatusBadge";

import { t } from "../i18n";

function IssueCard({ issue, language = "en" }) {
  return (
    <article className="issue-card">
      <div className="issue-icon">⌖</div>

      <div className="issue-details">
        <span className="issue-category">
          {issue.category} · {issue.location}
        </span>

        <h3>{issue.title}</h3>

        <p>{issue.description}</p>
        {(issue.photo || issue.photoDataUrl) && (
          <img
            src={issue.photo || issue.photoDataUrl}
            alt={`Photo evidence for ${issue.title || "reported civic issue"}`}
            loading="lazy"
            style={{
              display: "block",
              width: "100%",
              maxWidth: "360px",
              maxHeight: "240px",
              objectFit: "cover",
              borderRadius: "12px",
              marginTop: "12px",
              border: "1px solid #e2e8f0",
            }}
          />
        )}
      </div>

      <StatusBadge status={issue.status} language={language} />
    </article>
  );
}

export default IssueCard;