
import ServerStatus from "./components/ServerStatus";
import Helplines from "./components/Helplines";
import { useEffect, useRef, useState } from "react";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";

import CitizenDashboard from "./pages/CitizenDashboard";
import ReportIssue from "./pages/ReportIssue";
import AuthorityDashboard from "./pages/AuthorityDashboard";
import TrackComplaint from "./pages/TrackComplaint";

import { initialIssues } from "./data/mockIssues";
import CityIssueMap from "./pages/CityIssueMap";
import SmartCityCommandCenter from "./pages/SmartCityCommandCenter";
import AIChatbot from "./components/AIChatbot";
import NotificationCenter from "./pages/NotificationCenter";
import { t, applyTranslations } from "./i18n";


function App() {
  const appRootRef = useRef(null);
  const [language, setLanguage] = useState(() => localStorage.getItem("fixmycity_language") || "en");
  const changeLanguage = (nextLanguage) => {
    setLanguage(nextLanguage);
    localStorage.setItem("fixmycity_language", nextLanguage);
  };

  const [role, setRole] = useState(() => {
  const savedRole = localStorage.getItem("fixmycity_role");

  return savedRole === "citizen" || savedRole === "authority"
    ? savedRole
    : null;
});
  const [activePage, setActivePage] = useState(() => {
  const savedRole = localStorage.getItem("fixmycity_role");

  return savedRole === "authority" ? "authority" : "citizen";
});

  // Translate after navigation as well as language changes.
  // Intentionally no MutationObserver: it can react to its own text updates.
  useEffect(() => {
    const root = appRootRef.current;
    if (!root) return;
    applyTranslations(root, language);
  }, [language, activePage, role]);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [issues, setIssues] = useState(() => {
    try {
      const savedIssues = localStorage.getItem("fixmycity_issues");
      const loadedIssues = savedIssues
        ? JSON.parse(savedIssues)
        : initialIssues;

      const year = new Date().getFullYear();

      let counter = Math.max(
        0,
        ...loadedIssues.map((issue) => {
          const match = issue.trackingId?.match(/FMC-\d{4}-(\d+)/);
          return match ? Number(match[1]) : 0;
        })
      );

      return loadedIssues.map((issue) => {
        if (issue.trackingId) return issue;

        counter++;

        return {
          ...issue,
          trackingId: `FMC-${year}-${String(counter).padStart(3, "0")}`,
        };
      });
    } catch {
      return initialIssues;
    }
  });

  const [databaseReady, setDatabaseReady] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const refreshNotifications = async (targetRole = role) => {
    if (!targetRole || !["citizen", "authority"].includes(targetRole)) return;
    try {
      const response = await fetch(
        `https://fixmycity-wq16.onrender.com/api/notifications?role=${targetRole}`
      );
      if (!response.ok) throw new Error("Could not load notifications");
      const data = await response.json();
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
    } catch (error) {
      console.error("Notification fetch error:", error);
    }
  };

  const createNotification = async (notification) => {
    try {
      const response = await fetch("https://fixmycity-wq16.onrender.com/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notification),
      });
      if (!response.ok) throw new Error("Could not save notification");
      const data = await response.json();
      if (notification.recipientRole === role && data.notification) {
        setNotifications((previous) => [data.notification, ...previous]);
      }
      return data.notification;
    } catch (error) {
      console.error("Notification save error:", error);
      return null;
    }
  };

  const markNotificationRead = async (id) => {
    try {
      const response = await fetch(
        `https://fixmycity-wq16.onrender.com/api/notifications/${id}/read`,
        { method: "PUT" }
      );
      if (!response.ok) throw new Error("Could not mark notification as read");
      setNotifications((previous) =>
        previous.map((item) => item.id === id ? { ...item, isRead: true } : item)
      );
    } catch (error) {
      console.error("Mark notification read error:", error);
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      const response = await fetch("https://fixmycity-wq16.onrender.com/api/notifications/read-all", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!response.ok) throw new Error("Could not mark notifications as read");
      setNotifications((previous) => previous.map((item) => ({ ...item, isRead: true })));
    } catch (error) {
      console.error("Mark all notifications read error:", error);
    }
  };

  useEffect(() => {
    if (!role || !["citizen", "authority"].includes(role)) return;
    refreshNotifications(role);
    const interval = setInterval(() => refreshNotifications(role), 8000);
    return () => clearInterval(interval);
  }, [role]);

  // Load complaints from SQLite. Any older localStorage complaints missing
  // from SQLite are migrated without overwriting newer database records.
  useEffect(() => {
    let cancelled = false;

    const initializeDatabase = async () => {
      try {
        const response = await fetch("https://fixmycity-wq16.onrender.com/api/complaints");

        if (!response.ok) {
          throw new Error(`Database fetch failed: ${response.status}`);
        }

        const data = await response.json();
        const databaseIssues = Array.isArray(data.complaints)
          ? data.complaints
          : [];

        const savedIssues = localStorage.getItem("fixmycity_issues");
        const localIssues = savedIssues
          ? JSON.parse(savedIssues)
          : issues;

        const safeLocalIssues = Array.isArray(localIssues) ? localIssues : [];
        const mergedIssues = new Map();

        // Add local records first, then let SQLite versions take precedence.
        safeLocalIssues.forEach((issue) => {
          if (issue?.id != null) {
            mergedIssues.set(String(issue.id), issue);
          }
        });

        databaseIssues.forEach((issue) => {
          if (issue?.id != null) {
            mergedIssues.set(String(issue.id), issue);
          }
        });

        const databaseIds = new Set(
          databaseIssues
            .filter((issue) => issue?.id != null)
            .map((issue) => String(issue.id))
        );

        // Migrate only local records that are not already in SQLite.
        for (const issue of safeLocalIssues) {
          if (issue?.id == null || databaseIds.has(String(issue.id))) {
            continue;
          }

          const saveResponse = await fetch(
            "https://fixmycity-wq16.onrender.com/api/complaints",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(issue),
            }
          );

          if (!saveResponse.ok) {
            throw new Error(`Complaint migration failed: ${saveResponse.status}`);
          }
        }

        if (!cancelled) {
          setIssues(Array.from(mergedIssues.values()));
        }
      } catch (error) {
        console.error("SQLite initialization/migration error:", error);
        console.warn(
          "FixMyCity is keeping the existing local complaints available. Check that the backend is running."
        );
      } finally {
        if (!cancelled) {
          setDatabaseReady(true);
        }
      }
    };

    initializeDatabase();

    return () => {
      cancelled = true;
    };
  }, []);

  // Keep localStorage as a fallback and sync every complaint to SQLite.
  // The backend uses an upsert, so repeating this request does not create duplicates.
  useEffect(() => {
    if (!databaseReady) return;

    localStorage.setItem("fixmycity_issues", JSON.stringify(issues));

    const syncComplaintsToDatabase = async () => {
      for (const issue of issues) {
        const response = await fetch(
          "https://fixmycity-wq16.onrender.com/api/complaints",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(issue),
          }
        );

        if (!response.ok) {
          throw new Error(`Complaint sync failed: ${response.status}`);
        }
      }
    };

    syncComplaintsToDatabase().catch((error) => {
      console.error("SQLite complaint sync error:", error);
    });
  }, [issues, databaseReady]);

  
const addIssue = async (issue) => {
  let aiAssignment = null;

  try {
    const response = await fetch(
      "https://fixmycity-wq16.onrender.com/api/ai/assign-officer",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: issue.title,
          category: issue.category,
          description: issue.description,
          urgency: issue.urgency,
        }),
      }
    );

    if (!response.ok) {
      throw new Error("AI assignment unavailable");
    }

    const data = await response.json();
    aiAssignment = data.assignment || null;

  } catch (error) {
    console.error("AI Officer Assignment Error:", error);
  }

  const numbers = issues.map((item) => {
    const match = item.trackingId?.match(/FMC-\d{4}-(\d+)/);
    return match ? Number(match[1]) : 0;
  });
  const year = new Date().getFullYear();
  const trackingId = `FMC-${year}-${String(Math.max(0, ...numbers) + 1).padStart(3, "0")}`;
  const newIssue = {
    ...issue,
    ...aiAssignment,
    id: Date.now(),
    trackingId,
    status: "Pending",
    assignmentStatus: aiAssignment ? "Assigned" : "Unassigned",
  };

  setIssues((previous) => [newIssue, ...previous]);
  await createNotification({
    recipientRole: "authority",
    complaintId: String(newIssue.id),
    trackingId,
    type: "new_complaint",
    title: "New complaint received",
    message: `${newIssue.title} has been submitted by a citizen.`,
  });
  setActivePage("citizen");
};


  // Authority marks work complete; citizen confirmation is still required.
  const updateIssueStatus = async (id, status) => {
    const targetIssue = issues.find((item) => item.id === id);
    if (!targetIssue) return;

    setIssues((previous) =>
      previous.map((issue) => {
        if (issue.id !== id) return issue;
        if (status === "Awaiting Citizen Confirmation") {
          return {
            ...issue,
            status,
            authorityMarkedResolvedAt: new Date().toISOString(),
            citizenNotification:
              "The authority has marked your complaint work as completed. Please verify the work and confirm or reopen it.",
            authorityNotification: null,
          };
        }
        return { ...issue, status };
      })
    );

    if (status === "Awaiting Citizen Confirmation") {
      await createNotification({
        recipientRole: "citizen",
        complaintId: String(id),
        trackingId: targetIssue.trackingId,
        type: "work_completed",
        title: "Action required: verify completed work",
        message: `The authority marked "${targetIssue.title}" as completed. Please verify it and confirm or reopen the complaint.`,
      });
    } else if (status === "In Progress") {
      await createNotification({
        recipientRole: "citizen",
        complaintId: String(id),
        trackingId: targetIssue.trackingId,
        type: "status_update",
        title: "Complaint is in progress",
        message: `Work has started on "${targetIssue.title}".`,
      });
    }
  };

  const confirmIssueResolution = async (id, confirmed) => {
    const targetIssue = issues.find((item) => item.id === id);
    if (!targetIssue) return;

    setIssues((previous) =>
      previous.map((issue) => {
        if (issue.id !== id) return issue;
        if (confirmed) {
          return {
            ...issue,
            status: "Resolved",
            citizenConfirmedAt: new Date().toISOString(),
            citizenNotification: "You confirmed that this complaint has been resolved.",
            authorityNotification: "Citizen confirmed that the complaint is resolved.",
          };
        }
        return {
          ...issue,
          status: "Reopened",
          citizenConfirmedAt: null,
          citizenNotification: "You reported that the issue is not resolved. The complaint has been reopened.",
          authorityNotification: "Citizen reported that the issue is still not resolved. Please review and take further action.",
        };
      })
    );

    await createNotification({
      recipientRole: "authority",
      complaintId: String(id),
      trackingId: targetIssue.trackingId,
      type: confirmed ? "citizen_confirmed" : "complaint_reopened",
      title: confirmed ? "Citizen confirmed resolution" : "Complaint reopened by citizen",
      message: confirmed
        ? `The citizen confirmed that "${targetIssue.title}" is resolved.`
        : `The citizen reported that "${targetIssue.title}" is not resolved. Please review and take further action.`,
    });
  };

  const updateIssueAssignment = (id, officer) => {
  setIssues((previous) =>
    previous.map((issue) =>
      issue.id === id
        ? {
            ...issue,
            assignedOfficer: officer,
            assignmentStatus: officer ? "Assigned" : "Unassigned",
          }
        : issue
    )
  );
};
// BULK AI OFFICER ASSIGNMENT
const assignUnassignedIssues = async () => {
  const unassigned = issues.filter(
    (issue) => !issue.assignedOfficer
  );

  if (unassigned.length === 0) {
    alert("All complaints are already assigned!");
    return;
  }

  let assignedCount = 0;
  const updatedAssignments = {};

  for (const issue of unassigned) {
    try {
      const response = await fetch(
        "https://fixmycity-wq16.onrender.com/api/ai/assign-officer",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: issue.title,
            category: issue.category,
            description: issue.description,
            urgency: issue.urgency,
          }),
        }
      );

      if (!response.ok) continue;

      const data = await response.json();

      if (data.assignment) {
        updatedAssignments[issue.id] = data.assignment;
        assignedCount++;
      }
    } catch (error) {
      console.error("Bulk assignment error:", error);
    }
  }

  setIssues((previous) =>
    previous.map((issue) =>
      updatedAssignments[issue.id]
        ? {
            ...issue,
            ...updatedAssignments[issue.id],
            assignmentStatus: "Assigned",
          }
        : issue
    )
  );

  alert(
    `Bulk assignment completed! ${assignedCount} complaints assigned.`
  );
};

  const handleAuthorityLogin = (e) => {
  e.preventDefault();

  if (password === "ADMIN") {
    localStorage.setItem("fixmycity_role", "authority");

    setRole("authority");
    setActivePage("authority");
    setPassword("");
    setLoginError("");
  } else {
    setLoginError("Incorrect password. Please try again.");
  }
};
  const handleLogout = () => {
  localStorage.removeItem("fixmycity_role");

  setRole(null);
  setActivePage("citizen");
  setPassword("");
  setLoginError("");
};

  if (!role) {
    return (
      <div className="portal-selection">
        <div className="portal-box">
          <div className="brand-icon portal-logo">F</div>

          <h1>FixMyCity</h1>
          <p className="portal-subtitle">
            COMMUNITY FIRST · SOCIAL IMPACT
          </p>

          <h2>Select Your Portal</h2>
          <p>Choose how you want to access FixMyCity.</p>

          <div className="portal-options">
            <button
              className="portal-option"
              onClick={() => {
  localStorage.setItem("fixmycity_role", "citizen");
  setRole("citizen");
  setActivePage("citizen");
}}
            >
              <span className="portal-icon">⌂</span>
              <strong>Citizen Portal</strong>
              <small>Report issues and track complaints</small>
            </button>

            <button
              className="portal-option"
              onClick={() => {
                setRole("authority-login");
                setLoginError("");
              }}
            >
              <span className="portal-icon">▤</span>
              <strong>Authority Portal</strong>
              <small>Manage and resolve local complaints</small>
            </button>
          </div>

          {role === "authority-login" && (
            <form
              className="authority-login-form"
              onSubmit={handleAuthorityLogin}
            >
              <h3>Authority Login</h3>

              <input
                type="password"
                placeholder="Enter authority password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              {loginError && (
                <p className="login-error">{loginError}</p>
              )}

              <button type="submit" className="login-submit">
                Login to Authority Portal
              </button>

              <button
                type="button"
                className="back-button"
                onClick={() => {
                  setRole(null);
                  setPassword("");
                  setLoginError("");
                }}
              >
                ← Back to portal selection
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (role === "authority-login") {
    return (
      <div className="portal-selection">
        <div className="portal-box">
          <h2>Authority Login</h2>

          <form
            className="authority-login-form"
            onSubmit={handleAuthorityLogin}
          >
            <input
              type="password"
              placeholder="Enter authority password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {loginError && (
              <p className="login-error">{loginError}</p>
            )}

            <button type="submit" className="login-submit">
              Login
            </button>

            <button
              type="button"
              className="back-button"
              onClick={() => {
                setRole(null);
                setPassword("");
                setLoginError("");
              }}
            >
              Back
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pageTitles = {
    citizen: t(language, "Citizen Dashboard"),
    report: t(language, "Report an Issue"),
    tracking: t(language, "Track Complaint"),
    authority: t(language, "Authority Dashboard"),
    "complaint-register": t(language, "Complaint Register"),
    "city-map": t(language, "City Issue Map"),
    "command-center": t(language, "Smart City Command Center"),
    notifications: t(language, "Notification Center"),
  };

  return (
    <div className="app-layout" ref={appRootRef}>
      <Sidebar
        activePage={activePage}
        setActivePage={(page) => {
          if (
            role === "citizen" &&
            ["citizen", "report", "tracking", "notifications"].includes(page)
          ) {
            setActivePage(page);
          }

          if (
  role === "authority" &&
["authority", "complaint-register", "city-map", "command-center", "notifications"].includes(page)
) {
  setActivePage(page);
}
        }}
        role={role}
        onLogout={handleLogout}
        unreadNotifications={notifications.filter((item) => !item.isRead).length}
        language={language}
      />

      <AIChatbot
  role={role}
  activePage={activePage}
  issues={issues}
  notifications={notifications}
  language={language}
/>

      <ServerStatus />
      <main className="main-content">
        <Topbar title={pageTitles[activePage]} language={language} />

        {role === "citizen" && activePage === "citizen" && (
          <CitizenDashboard
            issues={issues}
            setActivePage={setActivePage}
            language={language}
            onLanguageChange={changeLanguage}
          />
        )}

        {role === "citizen" && activePage === "report" && (
          <ReportIssue onSubmit={addIssue} language={language} />
        )}

        {role === "citizen" && activePage === "tracking" && (
          <TrackComplaint issues={issues} confirmIssueResolution={confirmIssueResolution} language={language} />
        )}

        {role === "authority" && activePage === "authority" && (
  <AuthorityDashboard
    issues={issues}
    updateIssueStatus={updateIssueStatus}
    updateIssueAssignment={updateIssueAssignment}
    assignUnassignedIssues={assignUnassignedIssues}
    setActivePage={setActivePage}
    language={language}
  />
)}
        {role === "authority" && activePage === "complaint-register" && (
          <AuthorityDashboard
            issues={issues}
            updateIssueStatus={updateIssueStatus}
            updateIssueAssignment={updateIssueAssignment}
            assignUnassignedIssues={assignUnassignedIssues}
            showOnlyRegister={true}
            language={language}
          />
        )}

        {role === "authority" && activePage === "city-map" && (
  <CityIssueMap issues={issues} language={language} />
)}
{role === "authority" && activePage === "command-center" && (
  <SmartCityCommandCenter issues={issues} language={language} />
)}
        {activePage === "notifications" && (
          <NotificationCenter
            notifications={notifications}
            onMarkRead={markNotificationRead}
            onMarkAllRead={markAllNotificationsRead}
            onOpenComplaint={() => setActivePage(role === "citizen" ? "tracking" : "authority")}
            language={language}
          />
        )}
        {role === "citizen" && activePage === "citizen" && <Helplines language={language} />}
      </main>
    </div>
  );
}

export default App;
