import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_BASE_URL || "https://fixmycity-wq16.onrender.com";

// Owner-only: open the site once with ?status=on on your own device (?status=off to hide).
function ownerMode() {
  try {
    const flag = new URLSearchParams(window.location.search).get("status");
    if (flag === "on") localStorage.setItem("fmc_owner_status", "1");
    if (flag === "off") localStorage.removeItem("fmc_owner_status");
    return localStorage.getItem("fmc_owner_status") === "1";
  } catch { return false; }
}

export default function ServerStatus() {
  const [owner] = useState(ownerMode);
  const [state, setState] = useState("ok");
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    if (!owner) return undefined;
    let stop = false, retry, tries = 0;
    const slow = setTimeout(() => setState("waking"), 3000);
    const ping = async () => {
      try {
        const res = await fetch(`${API}/api/health`);
        if (!res.ok) throw new Error();
        clearTimeout(slow);
        if (!stop) setState("ok");
      } catch {
        if (stop) return;
        if (++tries < 18) { setState("waking"); retry = setTimeout(ping, 5000); }
        else setState("down");
      }
    };
    ping();
    const net = () => setOnline(navigator.onLine);
    window.addEventListener("online", net);
    window.addEventListener("offline", net);
    return () => { stop = true; clearTimeout(slow); clearTimeout(retry); window.removeEventListener("online", net); window.removeEventListener("offline", net); };
  }, [owner]);
  const message = !online ? "📡 Internet connection nahi hai / You are offline"
    : state === "waking" ? "⏳ Server jaag raha hai, lagbhag 1 minute… / Waking the server…"
    : state === "down" ? "⚠ Server se connect nahi ho pa raha / Server unreachable" : "";
  return owner && message ? <div className="server-status" role="status">{message}</div> : null;
}
