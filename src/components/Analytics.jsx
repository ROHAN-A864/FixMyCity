import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const STATUS_COLORS = ["#D9A441", "#6489B5", "#8C70B5", "#C65B4B", "#5B8C55"];
const CATEGORY_COLORS = ["#315C3B", "#789B59", "#A9C77A", "#D2B46B", "#7799A8", "#9A8AB5"];
const TOOLTIP_STYLE = {
  backgroundColor: "#FFFFFF",
  border: "1px solid #E2E9DC",
  borderRadius: "10px",
  color: "#26372B",
  boxShadow: "0 5px 18px rgba(35,55,39,0.10)",
};

import { t } from "../i18n";

function Analytics({ issues = [], language = "en" }) {
  const total = issues.length;
  const statusNames = ["Pending", "In Progress", "Awaiting Citizen Confirmation", "Reopened", "Resolved"];
  const statusData = statusNames.map((name) => ({
    name,
    value: issues.filter((issue) => issue.status === name || (name === "In Progress" && issue.status === "In-Progress")).length,
  }));
  const pending = statusData[0].value;
  const inProgress = statusData[1].value;
  const awaiting = statusData[2].value;
  const reopened = statusData[3].value;
  const resolved = statusData[4].value;

  const categoryCounts = {};
  issues.forEach((issue) => {
    const category = issue.category || "Other";
    categoryCounts[category] = (categoryCounts[category] || 0) + 1;
  });
  const categoryData = Object.entries(categoryCounts).map(([name, value]) => ({ name, value }));
  const resolutionRate = total ? Math.round((resolved / total) * 100) : 0;

  const urgencyData = ["Critical", "High", "Medium", "Low"].map((name) => ({
    name,
    value: issues.filter((issue) =>
      (issue.aiAnalysis?.recommendedUrgency || issue.aiAnalysis?.urgency || issue.urgency) === name
    ).length,
  }));

  return (
    <section className="analytics-section">
      <div className="analytics-heading">
        <span>{t(language, "PERFORMANCE OVERVIEW")}</span>
        <h2>{t(language, "Complaint Analytics")}</h2>
        <p>{t(language, "Insights calculated from submitted community complaints.")}</p>
      </div>

      <div className="analytics-stats">
        {[
          ["Total Reports", total, "All submitted complaints"],
          ["Pending", pending, "Awaiting authority action"],
          ["In Progress", inProgress, "Currently being handled"],
          ["Awaiting Citizen", awaiting, "Work completed; citizen review due"],
          ["Reopened", reopened, "Citizen reported issue remains"],
          ["Resolved", resolved, `${resolutionRate}% final resolution rate`],
        ].map(([label, value, note]) => (
          <div className="analytics-card" key={label}>
            <span>{t(language, label)}</span>
            <strong>{value}</strong>
            <small>{t(language, note)}</small>
          </div>
        ))}
      </div>

      <div className="analytics-charts">
        <div className="analytics-chart">
          <h3>{t(language, "Complaint Lifecycle")}</h3>
          {total === 0 ? <p>{t(language, "No complaints available yet.")}</p> : (
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData.filter((item) => item.value > 0)} dataKey="value" nameKey="name" cx="50%" cy="48%" innerRadius="48%" outerRadius="74%" paddingAngle={3} stroke="#FFFFFF" strokeWidth={3}>
                    {statusData.filter((item) => item.value > 0).map((item) => (
                      <Cell key={item.name} fill={STATUS_COLORS[statusNames.indexOf(item.name)]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: 11, color: "#52634D" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="analytics-chart">
          <h3>{t(language, "Category-wise Reports")}</h3>
          {categoryData.length === 0 ? <p>{t(language, "No category data available yet.")}</p> : (
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="48%" innerRadius="48%" outerRadius="73%" paddingAngle={3} stroke="#FFFFFF" strokeWidth={3}>
                    {categoryData.map((item, index) => <Cell key={item.name} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: 11, color: "#52634D" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="analytics-chart analytics-wide">
          <h3>{t(language, "Urgency Distribution")}</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={urgencyData} margin={{ top: 15, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE2" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#71806D", fontSize: 12 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#71806D", fontSize: 12 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="value" name="Complaints" fill="#64834E" maxBarSize={75} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <p className="analytics-footnote">
        Only citizen-confirmed complaints count as finally resolved. Awaiting confirmation and reopened complaints are shown separately.
      </p>
    </section>
  );
}

export default Analytics;
