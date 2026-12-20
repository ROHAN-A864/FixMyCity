
import { useState } from "react";
import { t } from "../i18n";

function Sidebar({ activePage, setActivePage, role, onLogout, unreadNotifications = 0, language = "en" }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuItems =
    role === "citizen"
      ? [
          { id: "citizen", icon: "⌂", label: "Citizen Dashboard" },
          { id: "report", icon: "＋", label: "Report an Issue" },
          { id: "tracking", icon: "⌕", label: "Track Complaint" },
          { id: "notifications", icon: "♧", label: "Notifications" },
        ]
      : [
          { id: "authority", icon: "▤", label: "Authority Dashboard" },
          { id: "complaint-register", icon: "▣", label: "Complaint Register" },
          { id: "command-center", icon: "◈", label: "Smart City Command Center" },
          { id: "city-map", icon: "⌖", label: "City Issue Map" },
          { id: "notifications", icon: "♧", label: "Notifications" },
        ];

  const navigate = (page) => {
    setActivePage(page);
    setMobileOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className="mobile-menu-toggle"
        onClick={() => setMobileOpen((open) => !open)}
        aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={mobileOpen}
      >
        {mobileOpen ? "×" : "☰"}
      </button>
      {mobileOpen && (
        <button
          type="button"
          className="mobile-sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`sidebar${mobileOpen ? " mobile-open" : ""}`}>
      {/* BRAND */}
      <div className="brand">
        <div className="brand-icon">F</div>

        <div className="brand-content">
          <h2>FixMyCity<span>.</span></h2>
          <span>COMMUNITY FIRST</span>
        </div>
      </div>

      {/* PORTAL LABEL */}
      <div className="sidebar-section">
        <span className="sidebar-label">{t(language, "WORKSPACE")}</span>
        <span className="sidebar-role">
          {t(language, role === "citizen" ? "CITIZEN PORTAL" : "ADMINISTRATION")}
        </span>
      </div>

      {/* NAVIGATION */}
      <nav className="sidebar-menu">
        {menuItems.map((item) => (
          <button
            type="button"
            key={item.id}
            className={`nav-item ${
              activePage === item.id ? "active" : ""
            }`}
            onClick={() => navigate(item.id)}
            aria-current={activePage === item.id ? "page" : undefined}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-text">{t(language, item.label)}</span>
            {item.id === "notifications" && unreadNotifications > 0 && (
              <span style={{
                marginLeft: "auto",
                minWidth: "20px",
                height: "20px",
                padding: "0 6px",
                borderRadius: "999px",
                background: "#dc2626",
                color: "#fff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "11px",
                fontWeight: 800,
              }}>{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>
            )}
            {activePage === item.id && (
              <span className="nav-indicator">●</span>
            )}
          </button>
        ))}
      </nav>

      {/* BOTTOM SECTION */}
      <div className="sidebar-footer">
        <div className="sidebar-status">
          <span className="sidebar-status-dot"></span>
          <span>{t(language, "System Operational")}</span>
        </div>

        <div className="sidebar-bottom">
          <div className="profile-avatar">
            {role === "citizen" ? "CT" : "AD"}
          </div>

          <div className="profile-info">
            <strong>
              {t(language, role === "citizen" ? "Citizen Portal" : "Administrator")}
            </strong>
            <span>{t(language, "FixMyCity Demo")}</span>
          </div>
        </div>

        <button
          type="button"
          className="nav-item logout-button"
          onClick={() => { setMobileOpen(false); onLogout(); }}
        >
          <span className="nav-icon">↪</span>
          <span className="nav-text">{t(language, "Logout")}</span>
        </button>
      </div>
      </aside>
    </>
  );
}

export default Sidebar;
