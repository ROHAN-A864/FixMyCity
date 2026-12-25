import { useState } from "react";
import StatusBadge from "../components/StatusBadge";
import ComplaintActions from "../components/ComplaintActions";

function TrackComplaint({ issues, confirmIssueResolution, language }) {
  const [trackingId, setTrackingId] = useState("");
  const [searchedIssue, setSearchedIssue] = useState(null);
  const [searched, setSearched] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();

    const foundIssue = issues.find(
      (issue) =>
        issue.trackingId?.toLowerCase() === trackingId.trim().toLowerCase()
    );

    setSearchedIssue(foundIssue || null);
    setSearched(true);
  };

  const handleCitizenDecision = (confirmed) => {
    if (!searchedIssue) return;

    const message = confirmed
      ? "Confirm that the issue has actually been resolved?"
      : "Report that the issue is still not resolved and reopen this complaint?";

    if (!window.confirm(message)) return;

    confirmIssueResolution(searchedIssue.id, confirmed);
    setSearchedIssue((previous) => ({
      ...previous,
      status: confirmed ? "Resolved" : "Reopened",
      citizenConfirmedAt: confirmed ? new Date().toISOString() : null,
      citizenNotification: confirmed
        ? "You confirmed that this complaint has been resolved."
        : "You reported that the issue is not resolved. The complaint has been reopened.",
    }));
  };

  const steps = [
    "Pending",
    "In Progress",
    "Awaiting Citizen Confirmation",
    "Resolved",
  ];

  const currentStep = searchedIssue
    ? steps.indexOf(searchedIssue.status)
    : -1;

  return (
    <section className="tracking-page">
      <div className="tracking-heading">
        <span className="tracking-eyebrow">COMPLAINT SERVICES</span>
        <h2>Track Your Complaint</h2>
        <p>Enter your complaint tracking ID to check its latest status.</p>
      </div>

      <form className="tracking-search" onSubmit={handleSearch}>
        <label htmlFor="tracking-id">Complaint Tracking ID</label>

        <div className="tracking-input-row">
          <input
            id="tracking-id"
            type="text"
            placeholder="e.g. FMC-2026-001"
            value={trackingId}
            onChange={(e) => setTrackingId(e.target.value)}
            required
          />

          <button type="submit">Track Complaint</button>
        </div>
      </form>

      {searched && !searchedIssue && (
        <div className="tracking-not-found">
          <strong>Complaint not found</strong>
          <p>Please check your Tracking ID and try again.</p>
        </div>
      )}

      {searchedIssue && (
        <div className="tracking-result">
          <div className="tracking-result-header">
            <div>
              <span className="tracking-eyebrow">COMPLAINT DETAILS</span>
              <h3>{searchedIssue.title}</h3>
              <p>{searchedIssue.trackingId}</p>
            </div>

            <StatusBadge status={searchedIssue.status} />
          </div>

          <ComplaintActions key={searchedIssue.trackingId} issue={searchedIssue} language={language} />

          <div className="tracking-details-grid">
            <div>
              <span>Category</span>
              <strong>{searchedIssue.category}</strong>
            </div>

            <div>
              <span>Location</span>
              <strong>{searchedIssue.location}</strong>
            </div>
          </div>

          <div className="tracking-description">
            <span>Description</span>
            <p>{searchedIssue.description}</p>
          </div>

          {searchedIssue.citizenNotification && (
            <div
              role="status"
              style={{
                marginTop: "18px",
                padding: "14px 16px",
                borderRadius: "10px",
                background: searchedIssue.status === "Reopened" ? "#fff7ed" : "#ecfdf5",
                color: searchedIssue.status === "Reopened" ? "#9a3412" : "#166534",
                border: "1px solid currentColor",
              }}
            >
              <strong>Complaint Update</strong>
              <p style={{ marginBottom: 0 }}>{searchedIssue.citizenNotification}</p>
            </div>
          )}

          {searchedIssue.status === "Awaiting Citizen Confirmation" && (
            <div
              style={{
                marginTop: "20px",
                padding: "18px",
                borderRadius: "12px",
                border: "1px solid #e8c979",
                background: "#fffbeb",
              }}
            >
              <h3 style={{ marginTop: 0 }}>Please verify the completed work</h3>
              <p>
                The authority has marked this work as completed. Check the location and issue before confirming. The complaint will remain open until you confirm.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => handleCitizenDecision(true)}
                  style={{
                    padding: "11px 16px",
                    border: "none",
                    borderRadius: "8px",
                    background: "#166534",
                    color: "#fff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  ✓ Confirm Resolved
                </button>

                <button
                  type="button"
                  onClick={() => handleCitizenDecision(false)}
                  style={{
                    padding: "11px 16px",
                    border: "1px solid #b91c1c",
                    borderRadius: "8px",
                    background: "#fff",
                    color: "#b91c1c",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  ✕ Not Resolved — Reopen
                </button>
              </div>
            </div>
          )}

          {searchedIssue.status === "Resolved" && (
            <p style={{ marginTop: "18px", color: "#166534", fontWeight: 700 }}>
              ✓ You confirmed that this complaint has been resolved.
            </p>
          )}

          <div className="tracking-progress">
            <h3>Complaint Progress</h3>

            {searchedIssue.status === "Reopened" ? (
              <p className="tracking-current-status">
                Current Status: <strong>Reopened — Authority action required</strong>
              </p>
            ) : (
              <>
                <div className="tracking-steps">
                  {steps.map((step, index) => (
                    <div
                      className={`tracking-step ${
                        index <= currentStep ? "completed" : ""
                      }`}
                      key={step}
                    >
                      <div className="tracking-step-circle">
                        {index < currentStep ? "✓" : index + 1}
                      </div>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>

                <p className="tracking-current-status">
                  Current Status: <strong>{searchedIssue.status}</strong>
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default TrackComplaint;
