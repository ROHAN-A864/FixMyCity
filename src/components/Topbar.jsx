
import { t } from "../i18n";

function Topbar({ title, language = "en" }) {
  return (
    <header className="topbar">
      <div>
        <span className="topbar-eyebrow">
          {t(language, "SOCIAL IMPACT / PS-8")}
        </span>
        <h2>{title}</h2>
      </div>

      <div className="prototype-badge">
        <span className="live-dot"></span>
        {t(language, "Prototype Demo")}
      </div>
    </header>
  );
}

export default Topbar;
