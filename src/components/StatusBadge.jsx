import { t } from "../i18n";

function StatusBadge({ status, language = "en" }) {
  const className = status.toLowerCase().replace(" ", "-");

  return (
    <span className={`status-badge ${className}`}>
      {t(language, status)}
    </span>
  );
}

export default StatusBadge;