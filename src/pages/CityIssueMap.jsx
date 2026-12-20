import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Circle,
  Popup,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import "../styles/city-map.css";

// Keep status values canonical internally. This lets filters work even when
// older complaints contain Hindi or alternate English status strings.
const STATUS_ALIASES = {
  Pending: "Pending",
  "प्रतीक्षारत": "Pending",
  "प्रगति पर": "In Progress",
  "In Progress": "In Progress",
  "In-Progress": "In Progress",
  "समाधान हो गया": "Resolved",
  Resolved: "Resolved",
  "Awaiting Citizen Confirmation": "Awaiting Citizen Confirmation",
  "नागरिक पुष्टि की प्रतीक्षा": "Awaiting Citizen Confirmation",
  Reopened: "Reopened",
  "पुनः खोली गई": "Reopened",
};

const statusColors = {
  Pending: "#E5A000",
  "In Progress": "#2685D5",
  "Awaiting Citizen Confirmation": "#8B5CF6",
  Reopened: "#EA580C",
  Resolved: "#159568",
};

const translations = {
  en: {
    geographicOverview: "Geographic overview",
    cityIssueMap: "City issue map",
    mapDescription: "View reported community issues and identify areas with recurring complaints.",
    totalReports: "Total reports",
    pending: "Pending",
    inProgress: "In Progress",
    resolved: "Resolved",
    complaintLocations: "Complaint locations and hotspots",
    mapDescriptionShort: "Switch between individual complaint markers and the issue-density heatmap.",
    liveData: "Live data",
    markerView: "Marker view",
    heatmapView: "Heatmap view",
    allStatuses: "All statuses",
    allUrgencies: "All priority levels",
    allCategories: "All categories",
    resetFilters: "Reset filters",
    criticalComplaints: "Critical complaints",
    highPriority: "High priority",
    mostAffectedLocation: "Most affected location",
    noMappedReports: "No mapped reports",
    gpsUnavailable: "GPS data unavailable",
    topComplaintCategory: "Top complaint category",
    categoryUnavailable: "Category data unavailable",
    noFilteredReports: "No filtered reports",
    complaint: "complaint",
    complaints: "complaints",
    inThisHotspot: "in this hotspot",
    critical: "Critical",
    high: "High",
    untitledComplaint: "Untitled complaint",
    other: "Other",
    noTrackingId: "No tracking ID",
    locationUnavailable: "Location unavailable",
    complaintsAtLocation: "complaints at this location",
    complaintAtLocation: "complaint at this location",
    issueCluster: "Complaint cluster",
    highPriorityArea: "High-priority area",
    criticalIssueArea: "Critical-issue area",
    severePriority: "Critical priority",
    showing: "Showing",
    filteredComplaints: "filtered complaints",
    gpsLocations: "GPS locations",
    missingGpsTitle: "reports have no GPS coordinates",
    missingGpsDescription: "These reports cannot appear on the map until valid latitude and longitude values are available.",
    unspecified: "Unspecified",
    medium: "Medium",
    low: "Low",
    awaitingCitizen: "Awaiting Citizen Confirmation",
    reopened: "Reopened",
  },
  hi: {
    geographicOverview: "भौगोलिक अवलोकन",
    cityIssueMap: "शहर की समस्याओं का नक्शा",
    mapDescription: "दर्ज सामुदायिक समस्याएँ देखें और बार-बार शिकायत वाले क्षेत्रों की पहचान करें।",
    totalReports: "कुल रिपोर्ट",
    pending: "लंबित",
    inProgress: "प्रगति पर",
    resolved: "समाधान हो गया",
    complaintLocations: "शिकायत के स्थान और प्रमुख क्षेत्र",
    mapDescriptionShort: "व्यक्तिगत शिकायत मार्कर और शिकायतों के घनत्व वाले हीटमैप के बीच बदलें।",
    liveData: "लाइव डेटा",
    markerView: "मार्कर व्यू",
    heatmapView: "हीटमैप व्यू",
    allStatuses: "सभी स्थितियाँ",
    allUrgencies: "सभी प्राथमिकता स्तर",
    allCategories: "सभी श्रेणियाँ",
    resetFilters: "फ़िल्टर रीसेट करें",
    criticalComplaints: "गंभीर शिकायतें",
    highPriority: "उच्च प्राथमिकता",
    mostAffectedLocation: "सबसे प्रभावित स्थान",
    noMappedReports: "कोई मैप की गई रिपोर्ट नहीं",
    gpsUnavailable: "GPS डेटा उपलब्ध नहीं",
    topComplaintCategory: "शीर्ष शिकायत श्रेणी",
    categoryUnavailable: "श्रेणी डेटा उपलब्ध नहीं",
    noFilteredReports: "कोई फ़िल्टर की गई रिपोर्ट नहीं",
    complaint: "शिकायत",
    complaints: "शिकायतें",
    inThisHotspot: "इस प्रमुख क्षेत्र में",
    critical: "गंभीर",
    high: "उच्च",
    untitledComplaint: "बिना शीर्षक की शिकायत",
    other: "अन्य",
    noTrackingId: "ट्रैकिंग आईडी उपलब्ध नहीं",
    locationUnavailable: "स्थान उपलब्ध नहीं",
    complaintsAtLocation: "इस स्थान पर शिकायतें",
    complaintAtLocation: "इस स्थान पर शिकायत",
    issueCluster: "शिकायतों का जमाव",
    highPriorityArea: "उच्च प्राथमिकता वाला क्षेत्र",
    criticalIssueArea: "गंभीर समस्या वाला क्षेत्र",
    severePriority: "गंभीर प्राथमिकता",
    showing: "दिखाई जा रही हैं",
    filteredComplaints: "फ़िल्टर की गई शिकायतें",
    gpsLocations: "GPS स्थान",
    missingGpsTitle: "रिपोर्ट में GPS निर्देशांक नहीं हैं",
    missingGpsDescription: "वैध अक्षांश और देशांतर मिलने तक इन रिपोर्टों को नक्शे पर नहीं दिखाया जा सकता।",
    unspecified: "निर्धारित नहीं",
    medium: "मध्यम",
    low: "कम",
    awaitingCitizen: "नागरिक पुष्टि की प्रतीक्षा",
    reopened: "दोबारा खोली गई",
  },
};

const getLanguage = (language) =>
  String(language || "en").toLowerCase().startsWith("hi") ? "hi" : "en";

const getUrgency = (issue) =>
  issue.aiAnalysis?.recommendedUrgency ||
  issue.aiAnalysis?.urgency ||
  issue.urgency ||
  "Unspecified";

const normalizeStatus = (status) =>
  STATUS_ALIASES[String(status || "Pending").trim()] ||
  String(status || "Pending").trim();

const getStatusLabel = (status, tr) => {
  const normalized = normalizeStatus(status);
  const labels = {
    Pending: tr("pending"),
    "In Progress": tr("inProgress"),
    Resolved: tr("resolved"),
    "Awaiting Citizen Confirmation": tr("awaitingCitizen"),
    Reopened: tr("reopened"),
  };
  return labels[normalized] || status || tr("pending");
};

const getUrgencyLabel = (urgency, tr) => {
  const labels = {
    Critical: tr("critical"),
    High: tr("high"),
    Medium: tr("medium"),
    Low: tr("low"),
    Unspecified: tr("unspecified"),
  };
  return labels[urgency] || urgency || tr("unspecified");
};

const getIssueColor = (issue) => {
  const urgency = getUrgency(issue);
  if (urgency === "Critical") return "#DC2626";
  if (urgency === "High") return "#EA580C";
  return statusColors[normalizeStatus(issue.status)] || "#718078";
};

function FitMapToMarkers({ locations }) {
  const map = useMap();

  useEffect(() => {
    if (!locations.length) return;

    const bounds = locations.map((group) => [
      group.latitude,
      group.longitude,
    ]);

    if (bounds.length === 1) {
      map.setView(bounds[0], 15);
    } else {
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15 });
    }
  }, [locations, map]);

  return null;
}

function CityIssueMap({ issues = [], language = "en" }) {
  const lang = getLanguage(language);
  const tr = (key) => translations[lang][key] || translations.en[key] || key;

  const [viewMode, setViewMode] = useState("markers");
  const [statusFilter, setStatusFilter] = useState("All");
  const [urgencyFilter, setUrgencyFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const validIssues = useMemo(
    () =>
      issues.filter((issue) => {
        const lat = Number(issue.latitude);
        const lng = Number(issue.longitude);
        return (
          issue.latitude !== "" &&
          issue.longitude !== "" &&
          issue.latitude != null &&
          issue.longitude != null &&
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          Math.abs(lat) <= 90 &&
          Math.abs(lng) <= 180
        );
      }),
    [issues]
  );

  const categories = useMemo(
    () => [...new Set(issues.map((issue) => issue.category || "Other"))].sort(),
    [issues]
  );

  const filteredIssues = useMemo(
    () =>
      validIssues.filter((issue) => {
        const statusMatch =
          statusFilter === "All" ||
          normalizeStatus(issue.status) === statusFilter;
        const urgencyMatch =
          urgencyFilter === "All" || getUrgency(issue) === urgencyFilter;
        const categoryMatch =
          categoryFilter === "All" ||
          (issue.category || "Other") === categoryFilter;
        return statusMatch && urgencyMatch && categoryMatch;
      }),
    [validIssues, statusFilter, urgencyFilter, categoryFilter]
  );

  // Group reports within 150 metres to account for small GPS variations.
  const locations = useMemo(() => {
    const groups = [];
    const GROUP_RADIUS_METERS = 150;

    const distanceInMeters = (lat1, lon1, lat2, lon2) => {
      const toRadians = (value) => (value * Math.PI) / 180;
      const earthRadius = 6371000;
      const dLat = toRadians(lat2 - lat1);
      const dLon = toRadians(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
          Math.cos(toRadians(lat2)) *
          Math.sin(dLon / 2) ** 2;
      return 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    filteredIssues.forEach((issue) => {
      const latitude = Number(issue.latitude);
      const longitude = Number(issue.longitude);

      let nearestGroup = null;
      let nearestDistance = GROUP_RADIUS_METERS;

      groups.forEach((group) => {
        const distance = distanceInMeters(
          latitude,
          longitude,
          group.latitude,
          group.longitude
        );
        if (distance <= nearestDistance) {
          nearestDistance = distance;
          nearestGroup = group;
        }
      });

      if (nearestGroup) {
        nearestGroup.issues.push(issue);
        const count = nearestGroup.issues.length;
        nearestGroup.latitude =
          (nearestGroup.latitude * (count - 1) + latitude) / count;
        nearestGroup.longitude =
          (nearestGroup.longitude * (count - 1) + longitude) / count;
      } else {
        groups.push({ latitude, longitude, issues: [issue] });
      }
    });

    return groups;
  }, [filteredIssues]);

  const missingLocations = issues.filter((issue) => {
    const lat = Number(issue.latitude);
    const lng = Number(issue.longitude);
    return (
      issue.latitude === "" ||
      issue.longitude === "" ||
      issue.latitude == null ||
      issue.longitude == null ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    );
  }).length;

  const totalMappedReports = filteredIssues.length;
  const urgencyOptions = ["Critical", "High", "Medium", "Low", "Unspecified"];
  const statusOptions = [
    "Pending",
    "In Progress",
    "Awaiting Citizen Confirmation",
    "Reopened",
    "Resolved",
  ];

  const hotspotStats = useMemo(() => {
    const critical = filteredIssues.filter(
      (issue) => getUrgency(issue) === "Critical"
    ).length;
    const high = filteredIssues.filter(
      (issue) => getUrgency(issue) === "High"
    ).length;

    const topLocation = [...locations].sort(
      (a, b) => b.issues.length - a.issues.length
    )[0];

    const categoryCounts = {};
    filteredIssues.forEach((issue) => {
      const category = issue.category || "Other";
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });

    const topCategory = Object.entries(categoryCounts).sort(
      (a, b) => b[1] - a[1]
    )[0];

    return { critical, high, topLocation, topCategory };
  }, [filteredIssues, locations]);

  const summary = [
    {
      label: tr("pending"),
      count: issues.filter((issue) => normalizeStatus(issue.status) === "Pending").length,
      color: statusColors.Pending,
    },
    {
      label: tr("inProgress"),
      count: issues.filter((issue) => normalizeStatus(issue.status) === "In Progress").length,
      color: statusColors["In Progress"],
    },
    {
      label: tr("resolved"),
      count: issues.filter((issue) => normalizeStatus(issue.status) === "Resolved").length,
      color: statusColors.Resolved,
    },
  ];

  const controlStyle = {
    border: "1px solid #dce5df",
    borderRadius: "9px",
    background: "#fff",
    color: "#26372b",
    padding: "9px 11px",
    minWidth: "130px",
    fontSize: "13px",
  };

  return (
    <section className="city-map-page">
      <div className="city-map-heading">
        <div>
          <span className="tracking-eyebrow">{tr("geographicOverview")}</span>
          <h2>{tr("cityIssueMap")}</h2>
          <p>{tr("mapDescription")}</p>
        </div>
        <div className="map-total">
          <strong>{issues.length}</strong>
          <span>{tr("totalReports")}</span>
        </div>
      </div>

      <div className="map-summary">
        {summary.map((item) => (
          <div className="map-summary-card" key={item.label}>
            <span className="map-dot" style={{ background: item.color }} />
            <div>
              <strong>{item.count}</strong>
              <span>{item.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="city-map-card">
        <div className="city-map-card-heading">
          <div>
            <h3>{tr("complaintLocations")}</h3>
            <p>{tr("mapDescriptionShort")}</p>
          </div>
          <span className="map-live-label">{tr("liveData")}</span>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            alignItems: "center",
            margin: "0 0 16px",
          }}
        >
          <div style={{ display: "flex", gap: "6px" }}>
            <button
              type="button"
              onClick={() => setViewMode("markers")}
              aria-pressed={viewMode === "markers"}
              style={{
                ...controlStyle,
                background: viewMode === "markers" ? "#174D38" : "#fff",
                color: viewMode === "markers" ? "#fff" : "#26372b",
              }}
            >
              {tr("markerView")}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("heatmap")}
              aria-pressed={viewMode === "heatmap"}
              style={{
                ...controlStyle,
                background: viewMode === "heatmap" ? "#174D38" : "#fff",
                color: viewMode === "heatmap" ? "#fff" : "#26372b",
              }}
            >
              {tr("heatmapView")}
            </button>
          </div>

          <select
            aria-label={tr("allStatuses")}
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            style={controlStyle}
          >
            <option value="All">{tr("allStatuses")}</option>
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {getStatusLabel(status, tr)}
              </option>
            ))}
          </select>

          <select
            aria-label={tr("allUrgencies")}
            value={urgencyFilter}
            onChange={(event) => setUrgencyFilter(event.target.value)}
            style={controlStyle}
          >
            <option value="All">{tr("allUrgencies")}</option>
            {urgencyOptions.map((urgency) => (
              <option key={urgency} value={urgency}>
                {getUrgencyLabel(urgency, tr)}
              </option>
            ))}
          </select>

          <select
            aria-label={tr("allCategories")}
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            style={controlStyle}
          >
            <option value="All">{tr("allCategories")}</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category === "Other" && lang === "hi" ? tr("other") : category}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setStatusFilter("All");
              setUrgencyFilter("All");
              setCategoryFilter("All");
            }}
            style={controlStyle}
          >
            {tr("resetFilters")}
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
            gap: "10px",
            margin: "0 0 16px",
          }}
        >
          <div style={statCardStyle}>
            <span style={statLabelStyle}>{tr("criticalComplaints")}</span>
            <strong style={{ ...statValueStyle, color: "#DC2626" }}>
              {hotspotStats.critical}
            </strong>
          </div>

          <div style={statCardStyle}>
            <span style={statLabelStyle}>{tr("highPriority")}</span>
            <strong style={{ ...statValueStyle, color: "#EA580C" }}>
              {hotspotStats.high}
            </strong>
          </div>

          <div style={statCardStyle}>
            <span style={statLabelStyle}>{tr("mostAffectedLocation")}</span>
            <strong style={statTextValueStyle}>
              {hotspotStats.topLocation
                ? `${hotspotStats.topLocation.issues.length} ${tr("complaints")}`
                : tr("noMappedReports")}
            </strong>
            <span style={statFootStyle}>
              {hotspotStats.topLocation
                ? `${hotspotStats.topLocation.latitude.toFixed(4)}, ${hotspotStats.topLocation.longitude.toFixed(4)}`
                : tr("gpsUnavailable")}
            </span>
          </div>

          <div style={statCardStyle}>
            <span style={statLabelStyle}>{tr("topComplaintCategory")}</span>
            <strong style={statTextValueStyle}>
              {hotspotStats.topCategory
                ? hotspotStats.topCategory[0] === "Other" && lang === "hi"
                  ? tr("other")
                  : hotspotStats.topCategory[0]
                : tr("categoryUnavailable")}
            </strong>
            <span style={statFootStyle}>
              {hotspotStats.topCategory
                ? `${hotspotStats.topCategory[1]} ${tr("complaints")}`
                : tr("noFilteredReports")}
            </span>
          </div>
        </div>

        <div className="city-map-container">
          <MapContainer
            center={[20.5937, 78.9629]}
            zoom={5}
            scrollWheelZoom={true}
            className="city-leaflet-map"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <FitMapToMarkers locations={locations} />

            {viewMode === "heatmap" &&
              locations.map((group, index) => {
                const criticalCount = group.issues.filter(
                  (issue) => getUrgency(issue) === "Critical"
                ).length;
                const highCount = group.issues.filter(
                  (issue) => getUrgency(issue) === "High"
                ).length;
                const intensity =
                  group.issues.length + criticalCount * 2 + highCount;
                const color = criticalCount
                  ? "#DC2626"
                  : highCount
                    ? "#EA580C"
                    : "#E5A000";

                return (
                  <Circle
                    key={`heat-${index}`}
                    center={[group.latitude, group.longitude]}
                    radius={Math.min(500 + intensity * 260, 2600)}
                    pathOptions={{
                      color,
                      fillColor: color,
                      fillOpacity: Math.min(0.18 + intensity * 0.025, 0.42),
                      weight: 1,
                      opacity: 0.55,
                    }}
                  >
                    <Popup>
                      <strong>
                        {group.issues.length} {tr("complaints")} {tr("inThisHotspot")}
                      </strong>
                      <p>
                        {tr("critical")}: {criticalCount} · {tr("high")}: {highCount}
                      </p>
                      {group.issues.map((issue, issueIndex) => (
                        <div
                          key={issue.id || issue.trackingId || issueIndex}
                          style={{
                            borderTop: "1px solid #e5ece7",
                            paddingTop: 7,
                            marginTop: 7,
                          }}
                        >
                          <strong>
                            {issue.title || tr("untitledComplaint")}
                          </strong>
                          <p>
                            {issue.category || tr("other")} ·{" "}
                            {getStatusLabel(issue.status, tr)}
                          </p>
                        </div>
                      ))}
                    </Popup>
                  </Circle>
                );
              })}

            {viewMode === "markers" &&
              locations.map((group, index) => {
                const groupColor = group.issues.some(
                  (issue) => getUrgency(issue) === "Critical"
                )
                  ? "#DC2626"
                  : group.issues.some(
                        (issue) => getUrgency(issue) === "High"
                      )
                    ? "#EA580C"
                    : statusColors[
                        normalizeStatus(group.issues[0]?.status)
                      ] || "#718078";

                return (
                  <CircleMarker
                    key={`marker-${index}`}
                    center={[group.latitude, group.longitude]}
                    radius={Math.min(9 + group.issues.length * 2, 20)}
                    pathOptions={{
                      color: groupColor,
                      fillColor: groupColor,
                      fillOpacity: 0.9,
                      weight: 3,
                    }}
                  >
                    <Popup minWidth={220} maxWidth={300}>
                      <div
                        className="map-popup"
                        onWheel={(event) => event.stopPropagation()}
                        onTouchMove={(event) => event.stopPropagation()}
                        style={{
                          maxHeight: "320px",
                          overflowY: "auto",
                          overflowX: "hidden",
                          overscrollBehavior: "contain",
                          paddingRight: "8px",
                        }}
                      >
                        <strong>
                          {group.issues.length}{" "}
                          {group.issues.length === 1
                            ? tr("complaintAtLocation")
                            : tr("complaintsAtLocation")}
                        </strong>
                        <span>
                          {group.latitude.toFixed(5)},{" "}
                          {group.longitude.toFixed(5)}
                        </span>

                        {group.issues.map((issue, issueIndex) => (
                          <div
                            key={issue.id || issue.trackingId || issueIndex}
                            style={{
                              borderTop: "1px solid #e5ece7",
                              paddingTop: 10,
                              marginTop: 8,
                            }}
                          >
                            <strong>
                              {issue.title || tr("untitledComplaint")}
                            </strong>
                            <span>
                              {issue.trackingId || tr("noTrackingId")}
                            </span>
                            <p>{issue.category || tr("other")}</p>
                            <p>{issue.location || tr("locationUnavailable")}</p>
                            <b style={{ color: getIssueColor(issue) }}>
                              {getStatusLabel(issue.status, tr)} ·{" "}
                              {getUrgencyLabel(getUrgency(issue), tr)}
                            </b>
                          </div>
                        ))}
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
          </MapContainer>
        </div>

        <div className="map-legend" style={{ flexWrap: "wrap" }}>
          {viewMode === "heatmap" ? (
            <>
              <span>
                <i
                  className="map-dot"
                  style={{ background: "#E5A000" }}
                />{" "}
                {tr("issueCluster")}
              </span>
              <span>
                <i
                  className="map-dot"
                  style={{ background: "#EA580C" }}
                />{" "}
                {tr("highPriorityArea")}
              </span>
              <span>
                <i
                  className="map-dot"
                  style={{ background: "#DC2626" }}
                />{" "}
                {tr("criticalIssueArea")}
              </span>
            </>
          ) : (
            <>
              <span>
                <i className="map-dot pending-dot" /> {tr("pending")}
              </span>
              <span>
                <i className="map-dot progress-dot" /> {tr("inProgress")}
              </span>
              <span>
                <i className="map-dot resolved-dot" /> {tr("resolved")}
              </span>
              <span>
                <i
                  className="map-dot"
                  style={{ background: "#DC2626" }}
                />{" "}
                {tr("severePriority")}
              </span>
            </>
          )}
        </div>

        <p className="map-location-note">
          {tr("showing")} {totalMappedReports} {tr("filteredComplaints")},{" "}
          {locations.length} {tr("gpsLocations")}.
        </p>
      </div>

      {missingLocations > 0 && (
        <div className="map-missing-note">
          <strong>
            {missingLocations} {tr("missingGpsTitle")}
          </strong>
          <p>{tr("missingGpsDescription")}</p>
        </div>
      )}
    </section>
  );
}

const statCardStyle = {
  border: "1px solid #e6ebe7",
  borderRadius: "12px",
  padding: "13px 15px",
  background: "#fff",
};

const statLabelStyle = {
  display: "block",
  color: "#7b8981",
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: ".5px",
};

const statValueStyle = {
  display: "block",
  fontSize: "25px",
  marginTop: "4px",
};

const statTextValueStyle = {
  display: "block",
  color: "#174D38",
  fontSize: "15px",
  marginTop: "8px",
  overflowWrap: "anywhere",
};

const statFootStyle = {
  display: "block",
  color: "#7b8981",
  fontSize: "11px",
  marginTop: "3px",
};

export default CityIssueMap;
