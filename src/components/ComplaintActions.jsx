import { useState } from "react";

const esc = (v) => String(v ?? "-").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export default function ComplaintActions({ issue, language }) {
  const [note, setNote] = useState("");
  const hi = language === "hi";
  const copy = async () => {
    try { await navigator.clipboard.writeText(issue.trackingId); setNote(hi ? "कॉपी हो गया" : "Copied"); }
    catch { setNote(issue.trackingId); }
  };
  const text = `FixMyCity: ${issue.title}\nTracking ID: ${issue.trackingId}\nStatus: ${issue.status}\n${window.location.origin}`;
  const listen = () => {
    if (!window.speechSynthesis) return setNote(hi ? "आवाज़ उपलब्ध नहीं" : "Voice not supported");
    const speech = new SpeechSynthesisUtterance(hi ? `आपकी शिकायत ${issue.title} की स्थिति ${issue.status} है` : `Your complaint ${issue.title} is ${issue.status}`);
    speech.lang = hi ? "hi-IN" : "en-IN";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(speech);
  };
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) return setNote(hi ? "पॉप-अप की अनुमति दें" : "Allow pop-ups to print");
    const rows = [["Tracking ID", issue.trackingId], ["Title", issue.title], ["Category", issue.category], ["Location", issue.location], ["Status", issue.status], ["Officer", issue.assignedOfficer]];
    w.document.write(`<meta charset="utf-8"><title>${esc(issue.trackingId)}</title><body style="font-family:sans-serif;padding:24px"><h2>FixMyCity - Complaint Receipt</h2>${rows.map(([k, v]) => `<p><b>${k}:</b> ${esc(v)}</p>`).join("")}`);
    w.document.close();
    w.print();
  };
  return (
    <div className="complaint-actions">
      <button type="button" onClick={copy}>📋 {hi ? "ID कॉपी करें" : "Copy ID"}</button>
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">💬 WhatsApp</a>
      <button type="button" onClick={print}>🖨 {hi ? "रसीद" : "Receipt / PDF"}</button>
      <button type="button" onClick={listen}>🔊 {hi ? "स्थिति सुनें" : "Listen"}</button>
      <span role="status">{note}</span>
    </div>
  );
}
