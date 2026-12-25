import { useState } from "react";
import { downloadCsv, isOverdue, summaryText } from "../utils/register";

export default function RegisterTools({ overdueOnly, setOverdueOnly, all, shown, language }) {
  const [note, setNote] = useState("");
  const hi = language === "hi";
  const copy = async () => {
    try { await navigator.clipboard.writeText(summaryText(all)); setNote(hi ? "रिपोर्ट कॉपी हो गई" : "Summary copied"); }
    catch { setNote(hi ? "कॉपी नहीं हुआ" : "Copy failed"); }
  };
  return (
    <div className="register-tools">
      <button type="button" aria-pressed={overdueOnly} onClick={() => setOverdueOnly(!overdueOnly)}>
        ⏰ {hi ? "देरी वाली" : "Overdue"} ({all.filter(isOverdue).length})
      </button>
      <button type="button" disabled={!shown.length} onClick={() => downloadCsv(shown)}>⬇ CSV ({shown.length})</button>
      <button type="button" onClick={copy}>📋 {hi ? "दैनिक रिपोर्ट" : "Daily summary"}</button>
      <a href={`https://wa.me/?text=${encodeURIComponent(summaryText(all))}`} target="_blank" rel="noreferrer">💬 {hi ? "रिपोर्ट भेजें" : "Send summary"}</a>
      <span role="status">{note}</span>
    </div>
  );
}
