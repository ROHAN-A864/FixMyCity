import { t } from "../i18n";

function StatusTimeline({ status, language = "en" }) {
  const steps = [
    "Pending",
    "In Progress",
    "Resolved",
  ];

  const currentStep = steps.indexOf(status);

  return (
    <div className="status-timeline">
      <h4>{t(language, "Complaint Progress")}</h4>

      <div className="timeline-steps">
        {steps.map((step, index) => {
          const completed = index <= currentStep;
          const active = index === currentStep;

          return (
            <div className="timeline-step" key={step}>
              <div
                className={`timeline-dot ${completed ? "completed" : ""} ${
                  active ? "active" : ""
                }`}
              >
                {completed ? "✓" : ""}
              </div>

              <span className={completed ? "step-completed" : ""}>
                {t(language, step)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default StatusTimeline;