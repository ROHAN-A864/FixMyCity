
import { useEffect, useRef, useState } from "react";
import "./AIChatbot.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { t } from "../i18n";

function AIChatbot({ role, activePage, issues = [], notifications = [], language = "en" }) {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesRef = useRef(null);

  const isAuthority = role === "authority";

  useEffect(() => {
    if (!isOpen || !messagesRef.current) return;
    const panel = messagesRef.current;
    panel.scrollTop = panel.scrollHeight;
  }, [messages, isLoading, isOpen]);

  const sendMessage = async (event) => {
    event.preventDefault();
    const trimmedMessage = message.trim();

    if (!trimmedMessage || isLoading) return;

    const previousMessages = messages;

    setMessages([
      ...previousMessages,
      { role: "user", content: trimmedMessage },
    ]);

    setMessage("");
    setError("");
    setIsLoading(true);

    try {
      const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "https://fixmycity-wq16.onrender.com";

const response = await fetch(`${API_BASE_URL}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: isAuthority ? "authority" : "citizen",
          language,
          message: trimmedMessage,
          history: previousMessages.slice(-10),

          context: (() => {
            const records = Array.isArray(issues) ? issues : [];

            const normalize = (value) =>
              String(value ?? "").trim().toLowerCase().replace(/[_-]+/g, " ");

            const getUrgency = (item) =>
              normalize(
                item?.urgency ??
                item?.recommendedUrgency ??
                item?.aiAnalysis?.recommendedUrgency ??
                item?.aiAnalysis?.urgency ??
                item?.analysis?.recommendedUrgency ??
                item?.analysis?.urgency ??
                item?.ai?.recommendedUrgency ??
                item?.priority
              );

            const countStatus = (status) =>
              records.filter((item) => normalize(item?.status ?? item?.complaintStatus) === normalize(status)).length;

            const countUrgency = (urgency) =>
              records.filter((item) => getUrgency(item) === normalize(urgency)).length;

            const byCategory = records.reduce((counts, item) => {
              const category = item?.category || "Uncategorised";
              counts[category] = (counts[category] || 0) + 1;
              return counts;
            }, {});

            return {
              currentPage: activePage || "unknown",

              summary: {
                total: records.length,
                pending: countStatus("Pending"),
                inProgress: countStatus("In Progress"),
                resolved: countStatus("Resolved"),
                reopened: countStatus("Reopened"),
                awaitingConfirmation: countStatus(
                  "Awaiting Citizen Confirmation"
                ),
                critical: countUrgency("Critical"),
                high: countUrgency("High"),
                medium: countUrgency("Medium"),
                low: countUrgency("Low"),
                byCategory,
              },

              recentIssues: records.slice(0, 25).map((item) => ({
                trackingId: item?.trackingId,
                title: item?.title,
                category: item?.category,
                urgency: getUrgency(item),
                status: item?.status,
                createdAt: item?.createdAt,

                ...(isAuthority
                  ? {
                      description: item?.description,
                      location:
                        typeof item?.location === "string"
                          ? item.location
                          : item?.location?.address || item?.address || "",
                      assignedDepartment: item?.assignedDepartment,
                      assignedOfficer:
                        typeof item?.assignedOfficer === "string"
                          ? item.assignedOfficer
                          : item?.assignedOfficer?.name || "",
                    }
                  : {}),
              })),

              notifications: {
                unread: Array.isArray(notifications)
                  ? notifications.filter((item) => !item?.isRead).length
                  : 0,
                total: Array.isArray(notifications)
                  ? notifications.length
                  : 0,
              },
            };
          })(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "AI service is temporarily unavailable."
        );
      }

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content:
            data.reply ||
            "I couldn't generate a response. Please try again.",
        },
      ]);
    } catch (err) {
      setError(
        err.message?.includes("Failed to fetch")
          ? "AI server se connection nahi ho pa raha. Check karo ki backend port 5000 par running hai."
          : err.message || "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setError("");
  };

  return (
    <div className="fmc-ai-root">
      {isOpen && (
        <section className="fmc-ai-panel" aria-label="FixMyCity AI chat">
          <header className="fmc-ai-header">
            <div className="fmc-ai-heading">
              <div className="fmc-ai-avatar">AI</div>

              <div>
                <strong>
                  {t(language, isAuthority ? "Authority AI" : "FixMyCity AI")}
                </strong>

                <span>
                  {isAuthority
                    ? t(language, "Administration assistant")
                    : t(language, "Citizen assistant")}
                </span>
              </div>
            </div>

            <div className="fmc-ai-header-actions">
              <button
                type="button"
                onClick={clearChat}
                title={t(language, "Clear chat")}
                aria-label={t(language, "Clear chat")}
              >
                ↻
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title={t(language, "Close chat")}
                aria-label={t(language, "Close chat")}
              >
                ×
              </button>
            </div>
          </header>

          <div className="fmc-ai-messages" ref={messagesRef}>
            {messages.length === 0 && (
              <div className="fmc-ai-welcome">
                <div className="fmc-ai-welcome-icon">✦</div>

                <h3>
                  {isAuthority
                    ? t(language, "How can I assist?")
                    : t(language, "Hello! I'm FixMyCity AI.")}
                </h3>

                <p>
                  {isAuthority
                    ? t(language, "Ask me to summarize complaints, assess urgency, or draft citizen responses.")
                    : t(language, "Ask me about civic issues, complaint reporting, tracking, or anything else.")}
                </p>

                <div className="fmc-ai-suggestions">
                  {(isAuthority
                    ? [
                        "How many complaints are pending?",
                        "Which complaints are critical?",
                        "Draft a citizen response",
                      ]
                    : [
                        "How do I report a civic issue?",
                        "How does complaint tracking work?",
                        "What issues can I report?",
                      ]
                  ).map((suggestion) => (
                    <button
                      type="button"
                      key={suggestion}
                      onClick={() => setMessage(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((item, index) => (
              <div
                className={`fmc-ai-message ${
                  item.role === "user"
                    ? "fmc-ai-user"
                    : "fmc-ai-assistant"
                }`}
                key={`${item.role}-${index}`}
              >
                <div className="fmc-ai-bubble">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {item.content}
                  </ReactMarkdown>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="fmc-ai-message fmc-ai-assistant">
                <div className="fmc-ai-bubble fmc-ai-typing">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}

            {error && <p className="fmc-ai-error">{error}</p>}

          </div>

          <form className="fmc-ai-form" onSubmit={sendMessage}>
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={t(language, "Message FixMyCity AI...")}
              aria-label={t(language, "Type your message")}
              disabled={isLoading}
            />

            <button
              type="submit"
              disabled={!message.trim() || isLoading}
              aria-label={t(language, "Send message")}
            >
              ➤
            </button>
          </form>

          <div className="fmc-ai-disclaimer">
            {t(language, "AI can make mistakes. Verify important information.")}
          </div>
        </section>
      )}

      <button
        type="button"
        className={`fmc-ai-launcher ${isOpen ? "is-open" : ""}`}
        onClick={() => setIsOpen((open) => !open)}
        aria-label={
          isOpen ? t(language, "Close FixMyCity AI") : t(language, "Open FixMyCity AI")
        }
        title={t(language, "Chat with FixMyCity AI")}
      >
        {isOpen ? (
          "×"
        ) : (
          <>
            <span className="fmc-ai-launcher-spark">✦</span>
            <span>AI</span>
          </>
        )}
      </button>
    </div>
  );
}

export default AIChatbot;
