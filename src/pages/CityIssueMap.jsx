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

const statusColors = {
  Pending: "#E5A000",
  "प्रगति पर": "#2685D5",
  "In Progress": "#2685D5",
  "In-Progress": "#2685D5",
  "Awaiting Citizen Confirmation": "#8B5CF6",
  Reopened: "#EA580C",
  "समाधान हो गया": "#159568",
  Resolved: "#159568",
};

const getUrgency = (issue) =>
  issue.aiAnalysis?.recommendedUrgency ||
  issue.aiAnalysis?.urgency ||
  issue.urgency ||
  "Unspecified";

const getIssueColor = (issue) => {
  const urgency = getUrgency(issue);
  if (urgency === "Critical") return "#DC2626";
  if (urgency === "High") return "#EA580C";
  return statusColors[issue.status] || "#718078";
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

import { t } from "../i18n";

function CityIssueMap({ issues = [], language = "en" }) {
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
    () => [...new Set(issues.map((i) => i.category || "Other"))].sort(),
    [issues]
  );

  const filteredIssues = useMemo(
    () =>
      validIssues.filter((issue) => {
        const statusMatch =
          statusFilter === "All" || issue.status === statusFilter;
        const urgencyMatch =
          urgencyFilter === "All" || getUrgency(issue) === urgencyFilter;
        const categoryMatch =
          categoryFilter === "All" ||
          (issue.category || "Other") === categoryFilter;
        return statusMatch && urgencyMatch && categoryMatch;
      }),
    [validIssues, statusFilter, urgencyFilter, categoryFilter]
  );

  // Combine reports that are physically close to each other into one
  // place marker. This handles small GPS variations for the same street/site.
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

      // Join the nearest existing place group within 150 metres.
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

        // Keep the marker near the centre of all reports in this group.
        const count = nearestGroup.issues.length;
        nearestGroup.latitude =
          (nearestGroup.latitude * (count - 1) + latitude) / count;
        nearestGroup.longitude =
          (nearestGroup.longitude * (count - 1) + longitude) / count;
      } else {
        groups.push({
          latitude,
          longitude,
          issues: [issue],
        });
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

  // Summary intelligence is calculated from the currently filtered GPS reports.
  const hotspotStats = useMemo(() => {
    const critical = filteredIssues.filter((issue) => getUrgency(issue) === "Critical").length;
    const high = filteredIssues.filter((issue) => getUrgency(issue) === "High").length;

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

    return {
      critical,
      high,
      topLocation,
      topCategory,
    };
  }, [filteredIssues, locations]);

  const summary = [
    { label: "Pending", count: issues.filter((i) => i.status === "Pending").length, color: statusColors.Pending },
    { label: "प्रगति पर", count: issues.filter((i) => ["प्रगति पर", "In Progress", "In-Progress"].includes(i.status)).length, color: statusColors["प्रगति पर"] },
    { label: "समाधान हो गया", count: issues.filter((i) => ["समाधान हो गया", "Resolved"].includes(i.status)).length, color: statusColors.Resolved },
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
          <span className="tracking-eyebrow">भौगोलिक अवलोकन</span>
          <h2>शहर की समस्या का नक्शा</h2>
          <p>दर्ज सामुदायिक समस्याएँ देखें और शिकायत वाले प्रमुख क्षेत्रों की पहचान करें।</p>
        </div>
        <div className="map-total">
          <strong>{issues.length}</strong>
          <span>कुल रिपोर्ट</span>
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
            <h3>शिकायत के स्थान और प्रमुख क्षेत्र</h3>
            <p>व्यक्तिगत शिकायत मार्कर और घनत्व वाले हीट व्यू के बीच बदलें।</p>
          </div>
          <span className="map-live-label">लाइव डेटा</span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center", margin: "0 0 16px" }}>
          <div style={{ display: "flex", gap: "6px" }}>
            <button type="button" onClick={() => setViewMode("markers")} aria-pressed={viewMode === "markers"} style={{ ...controlStyle, background: viewMode === "markers" ? "#174D38" : "#fff", color: viewMode === "markers" ? "#fff" : "#26372b" }}>
              मार्कर व्यू
            </button>
            <button type="button" onClick={() => setViewMode("heatmap")} aria-pressed={viewMode === "heatmap"} style={{ ...controlStyle, background: viewMode === "heatmap" ? "#174D38" : "#fff", color: viewMode === "heatmap" ? "#fff" : "#26372b" }}>
              हीटमैप व्यू
            </button>
          </div>

          <select aria-label={t(language, "Filter by status")} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={controlStyle}>
            <option value="All">सभी स्थितियाँ</option>
            {Object.keys(statusColors).map((status) => <option key={status} value={status}>{status}</option>)}
          </select>

          <select aria-label={t(language, "Filter by urgency")} value={urgencyFilter} onChange={(e) => setUrgencyFilter(e.target.value)} style={controlStyle}>
            <option value="All">सभी प्राथमिकता स्तर</option>
            {urgencyOptions.map((urgency) => <option key={urgency} value={urgency}>{urgency}</option>)}
          </select>

          <select aria-label={t(language, "Filter by category")} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={controlStyle}>
            <option value="All">सभी श्रेणियाँ</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>

          <button type="button" onClick={() => { setStatusFilter("All"); setUrgencyFilter("All"); setCategoryFilter("All"); }} style={controlStyle}>
            फ़िल्टर रीसेट करें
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
          <div style={{ border: "1px solid #e6ebe7", borderRadius: "12px", padding: "13px 15px", background: "#fff" }}>
            <span style={{ display: "block", color: "#7b8981", fontSize: "11px", fontWeight: 700, letterSpacing: ".5px" }}>गंभीर शिकायतें</span>
            <strong style={{ display: "block", color: "#DC2626", fontSize: "25px", marginTop: "4px" }}>{hotspotStats.critical}</strong>
          </div>
          <div style={{ border: "1px solid #e6ebe7", borderRadius: "12px", padding: "13px 15px", background: "#fff" }}>
            <span style={{ display: "block", color: "#7b8981", fontSize: "11px", fontWeight: 700, letterSpacing: ".5px" }}>उच्च प्राथमिकता</span>
            <strong style={{ display: "block", color: "#EA580C", fontSize: "25px", marginTop: "4px" }}>{hotspotStats.high}</strong>
          </div>
          <div style={{ border: "1px solid #e6ebe7", borderRadius: "12px", padding: "13px 15px", background: "#fff" }}>
            <span style={{ display: "block", color: "#7b8981", fontSize: "11px", fontWeight: 700, letterSpacing: ".5px" }}>सबसे प्रभावित स्थान</span>
            <strong style={{ display: "block", color: "#174D38", fontSize: "15px", marginTop: "8px", overflowWrap: "anywhere" }}>
              {hotspotStats.topLocation ? `${hotspotStats.topLocation.issues.length} report(s)` : "कोई मैप की गई रिपोर्ट नहीं"}
            </strong>
            <span style={{ color: "#7b8981", fontSize: "11px" }}>
              {hotspotStats.topLocation
                ? `${hotspotStats.topLocation.latitude.toFixed(4)}, ${hotspotStats.topLocation.longitude.toFixed(4)}`
                : "GPS डेटा उपलब्ध नहीं"}
            </span>
          </div>
          <div style={{ border: "1px solid #e6ebe7", borderRadius: "12px", padding: "13px 15px", background: "#fff" }}>
            <span style={{ display: "block", color: "#7b8981", fontSize: "11px", fontWeight: 700, letterSpacing: ".5px" }}>शीर्ष शिकायत श्रेणी</span>
            <strong style={{ display: "block", color: "#174D38", fontSize: "15px", marginTop: "8px", overflowWrap: "anywhere" }}>
              {hotspotStats.topCategory ? hotspotStats.topCategory[0] : "श्रेणी डेटा उपलब्ध नहीं"}
            </strong>
            <span style={{ color: "#7b8981", fontSize: "11px" }}>
              {hotspotStats.topCategory ? `${hotspotStats.topCategory[1]} report(s)` : "कोई फ़िल्टर की गई रिपोर्ट नहीं"}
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
              locations.map((group) => {
                const criticalCount = group.issues.filter((i) => getUrgency(i) === "Critical").length;
                const highCount = group.issues.filter((i) => getUrgency(i) === "High").length;
                const intensity = group.issues.length + criticalCount * 2 + highCount;
                const color = criticalCount ? "#DC2626" : highCount ? "#EA580C" : "#E5A000";
                return (
                  <Circle
                    key={`heat-${group.latitude},${group.longitude}`}
                    center={[group.latitude, group.longitude]}
                    radius={Math.min(500 + intensity * 260, 2600)}
                    pathOptions={{ color, fillColor: color, fillOpacity: Math.min(0.18 + intensity * 0.025, 0.42), weight: 1, opacity: 0.55 }}
                  >
                    <Popup>
                      <strong>{group.issues.length} complaint(s) in this hotspot</strong>
                      <p>Critical: {criticalCount} · High: {highCount}</p>
                      {group.issues.map((issue) => (
                        <div key={issue.id} style={{ borderTop: "1px solid #e5ece7", paddingTop: 7, marginTop: 7 }}>
                          <strong>{issue.title || "Untitled complaint"}</strong>
                          <p>{issue.category || "Other"} · {issue.status || "Pending"}</p>
                        </div>
                      ))}
                    </Popup>
                  </Circle>
                );
              })}

            {viewMode === "markers" &&
              locations.map((group) => {
                const groupColor = group.issues.some((i) => getUrgency(i) === "Critical")
                  ? "#DC2626"
                  : group.issues.some((i) => getUrgency(i) === "High")
                    ? "#EA580C"
                    : statusColors[group.issues[0]?.status] || "#718078";

                return (
                  <CircleMarker
                    key={`marker-${group.latitude},${group.longitude}`}
                    center={[group.latitude, group.longitude]}
                    radius={Math.min(9 + group.issues.length * 2, 20)}
                    pathOptions={{ color: groupColor, fillColor: groupColor, fillOpacity: 0.9, weight: 3 }}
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
                        <strong>{group.issues.length} Complaint{group.issues.length > 1 ? "s" : ""} at this location</strong>
                        <span>{group.latitude}, {group.longitude}</span>
                        {group.issues.map((issue) => (
                          <div key={issue.id} style={{ borderTop: "1px solid #e5ece7", paddingTop: 10, marginTop: 8 }}>
                            <strong>{issue.title || "Untitled complaint"}</strong>
                            <span>{issue.trackingId || "No tracking ID"}</span>
                            <p>{issue.category || "Other"}</p>
                            <p>{issue.location || "Location unavailable"}</p>
                            <b style={{ color: getIssueColor(issue) }}>{issue.status || "Pending"} · {getUrgency(issue)}</b>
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
              <span><i className="map-dot" style={{ background: "#E5A000" }} /> शिकायतों का जमाव</span>
              <span><i className="map-dot" style={{ background: "#EA580C" }} /> उच्च प्राथमिकता वाला क्षेत्र</span>
              <span><i className="map-dot" style={{ background: "#DC2626" }} /> गंभीर समस्या वाला क्षेत्र</span>
            </>
          ) : (
            <>
              <span><i className="map-dot pending-dot" /> Pending</span>
              <span><i className="map-dot progress-dot" /> प्रगति पर</span>
              <span><i className="map-dot resolved-dot" /> समाधान हो गया</span>
              <span><i className="map-dot" style={{ background: "#DC2626" }} /> गंभीर प्राथमिकता</span>
            </>
          )}
        </div>

        <p className="map-location-note">
          दिखाई जा रही हैं {totalMappedReports} फ़िल्टर की गई शिकायतें, कुल GPS स्थान: {locations.length} GPS locations.
        </p>
      </div>

      {missingLocations > 0 && (
        <div className="map-missing-note">
          <strong>{missingLocations} शिकायतों में GPS निर्देशांक नहीं हैं</strong>
          <p>वैध अक्षांश और देशांतर मिलने तक इन शिकायतों को नक्शे पर नहीं दिखाया जा सकता।</p>
        </div>
      )}
    </section>
  );
}

export default CityIssueMap;
