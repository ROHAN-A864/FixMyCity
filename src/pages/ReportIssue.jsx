
import { useEffect, useRef, useState } from "react";
import { applyTranslations } from "../i18n";

function ReportIssue({ onSubmit, language = "en" }) {
  const rootRef = useRef(null);
  const [form, setForm] = useState({
    title: "",
    category: "Road Damage",
    urgency: "",
    location: "",
    description: "",
    latitude: null,
    longitude: null,
    accuracy: null,
  });

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsMessage, setGpsMessage] = useState("");

  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiError, setAiError] = useState("");

  const [photoDataUrl, setPhotoDataUrl] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [photoAiLoading, setPhotoAiLoading] = useState(false);

  // ==========================================
  // MULTILINGUAL VOICE ASSISTANT
  // Uses the browser microphone input (Bluetooth headset supported).
  // ==========================================
  const recognitionRef = useRef(null);
  const [voiceLanguage, setVoiceLanguage] = useState("hi-IN");
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceAiLoading, setVoiceAiLoading] = useState(false);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Recognition may already be stopped.
      }
      window.speechSynthesis?.cancel();
    };
  }, []);

  // Translate this page on mount, language changes, and when conditional
  // status/error content changes. No observer is used, so this cannot loop.
  useEffect(() => {
    if (rootRef.current) applyTranslations(rootRef.current, language);
  }, [
    language, gpsMessage, aiLoading, aiAnalysis, aiError, photoDataUrl,
    photoAiLoading, photoError, voiceStatus, voiceError, voiceTranscript,
    voiceAiLoading, isListening, gpsLoading,
  ]);

  const startVoiceCapture = () => {
    setVoiceError("");
    setVoiceStatus("");

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceError(
        "Voice recognition is not supported in this browser. Please use the latest Google Chrome or Microsoft Edge."
      );
      return;
    }

    try {
      window.speechSynthesis?.cancel();
      const recognition = new SpeechRecognition();
      recognition.lang = voiceLanguage === "hinglish" ? "hi-IN" : voiceLanguage;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceStatus("Listening through your selected headset microphone...");
      };

      recognition.onresult = (event) => {
        let finalText = "";
        let interimText = "";

        for (let index = event.resultIndex; index < event.results.length; index++) {
          const transcript = event.results[index][0]?.transcript || "";
          if (event.results[index].isFinal) {
            finalText += transcript + " ";
          } else {
            interimText += transcript;
          }
        }

        if (finalText.trim()) {
          const cleanText = finalText.trim();
          setVoiceTranscript((previous) =>
            `${previous}${previous ? " " : ""}${cleanText}`
          );
          setForm((previous) => ({
            ...previous,
            description: `${previous.description}${previous.description ? " " : ""}${cleanText}`.trim(),
          }));
          setAiAnalysis(null);
        }

        if (interimText.trim()) {
          setVoiceStatus(`Hearing: ${interimText}`);
        } else if (finalText.trim()) {
          setVoiceStatus("Voice captured. You can continue speaking or stop recording.");
        }
      };

      recognition.onerror = (event) => {
        const messages = {
          "not-allowed": "Microphone permission was blocked. Allow microphone access for localhost in your browser settings.",
          "service-not-allowed": "Browser speech recognition service is unavailable. Try the latest Chrome or Edge.",
          "no-speech": "No speech was detected. Check that your Bluetooth headset is connected and selected as the input device.",
          "audio-capture": "No microphone input was found. Select your Bluetooth headset microphone in Windows Sound settings.",
          network: "Speech recognition needs an internet connection. Check your connection and try again.",
        };
        setVoiceError(
          messages[event.error] || `Voice recognition error: ${event.error}`
        );
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        setVoiceStatus((previous) =>
          previous && previous.startsWith("Listening")
            ? "Recording stopped."
            : previous
        );
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (error) {
      setIsListening(false);
      setVoiceError(error.message || "Could not start voice capture.");
    }
  };

  const stopVoiceCapture = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if recognition is not active.
    }
    setIsListening(false);
    setVoiceStatus("Recording stopped.");
  };

  const speakVoiceReply = (text) => {
    if (!text || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceLanguage === "hinglish" ? "hi-IN" : voiceLanguage;
    utterance.rate = 0.95;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  };

  const generateVoiceComplaint = async () => {
    const spokenText = form.description.trim();
    if (!spokenText) {
      setVoiceError("Please speak your civic issue first.");
      return;
    }

    setVoiceAiLoading(true);
    setVoiceError("");
    setAiAnalysis(null);

    try {
      const response = await fetch("https://fixmycity-wq16.onrender.com/api/ai/voice-complaint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: spokenText,
          language: voiceLanguage,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not generate a complaint from your voice.");
      }

      const draft = data.draft;
      setForm((previous) => ({
        ...previous,
        title: draft.title || previous.title,
        category: draft.category || previous.category,
        description: draft.description || previous.description,
        urgency: draft.recommendedUrgency || previous.urgency,
      }));

      setAiAnalysis({
        category: draft.category,
        recommendedUrgency: draft.recommendedUrgency,
        reason: draft.reason,
        safetyRisks: Array.isArray(draft.safetyRisks) ? draft.safetyRisks : [],
        source: "voice",
      });

      setVoiceStatus("AI created your complaint draft. Review it before submitting.");
      if (draft.spokenReply) {
        speakVoiceReply(draft.spokenReply);
      }
    } catch (error) {
      console.error("Voice Complaint AI Error:", error);
      setVoiceError(error.message || "Voice complaint generation failed.");
    } finally {
      setVoiceAiLoading(false);
    }
  };

  // ==========================================
  // PHOTO UPLOAD + AI PHOTO ANALYSIS
  // ==========================================

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    setPhotoError("");
    setAiError("");
    setAiAnalysis(null);

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setPhotoError("Please upload a JPG, PNG or WEBP image.");
      event.target.value = "";
      return;
    }

    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setPhotoError("Photo must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoDataUrl(reader.result);
        setPhotoName(file.name);
      } else {
        setPhotoError("Could not read this photo. Please try another image.");
      }
    };
    reader.onerror = () => setPhotoError("Could not read this photo.");
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPhotoDataUrl("");
    setPhotoName("");
    setPhotoError("");
    setAiAnalysis(null);
  };

  const analyzePhoto = async () => {
    if (!photoDataUrl) {
      setPhotoError("Please upload a photo first.");
      return;
    }

    setPhotoAiLoading(true);
    setPhotoError("");
    setAiError("");
    setAiAnalysis(null);

    try {
      const response = await fetch(
        "https://fixmycity-wq16.onrender.com/api/ai/analyze-photo",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: photoDataUrl }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "AI photo analysis failed.");
      }

      if (!data.analysis?.isCivicIssue) {
        throw new Error(
          data.analysis?.reason ||
          "This photo does not clearly show a supported civic issue. Please describe the issue manually."
        );
      }

      const analysis = data.analysis;
      setForm((previous) => ({
        ...previous,
        title: analysis.title || previous.title,
        category: analysis.category || previous.category,
        description: analysis.description || previous.description,
      }));
      setAiAnalysis({
        category: analysis.category,
        recommendedUrgency: analysis.recommendedUrgency,
        reason: analysis.reason,
        safetyRisks: Array.isArray(analysis.safetyRisks)
          ? analysis.safetyRisks
          : [],
        source: "photo",
      });
    } catch (error) {
      console.error("AI Photo Analysis Error:", error);
      setPhotoError(error.message || "Unable to analyse this photo.");
    } finally {
      setPhotoAiLoading(false);
    }
  };

  // ==========================================
  // GPS LOCATION DETECTION
  // ==========================================

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setGpsMessage("GPS is not supported by this browser.");
      return;
    }

    setGpsLoading(true);
    setGpsMessage("Detecting your location...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
            {
              headers: {
                "Accept-Language": "en",
              },
            }
          );

          if (!response.ok) {
            throw new Error("Address lookup failed");
          }

          const data = await response.json();

          if (!data.display_name) {
            throw new Error("Address not found");
          }

          setForm((previous) => ({
            ...previous,
            location: `${data.display_name} | Lat: ${latitude.toFixed(6)}, Long: ${longitude.toFixed(6)}`,
            latitude,
            longitude,
            accuracy,
          }));

          setGpsMessage("✓ Address and GPS coordinates detected!");
        } catch (error) {
          console.error("GPS Error:", error);

          setForm((previous) => ({
            ...previous,
            location: `Address unavailable | Lat: ${latitude.toFixed(6)}, Long: ${longitude.toFixed(6)}`,
            latitude,
            longitude,
            accuracy,
          }));

          setGpsMessage(
            "GPS detected, but address lookup failed. Coordinates added."
          );
        } finally {
          setGpsLoading(false);
        }
      },
      (error) => {
        const messages = {
          1: "Location permission denied. Please allow location access.",
          2: "Your location could not be determined. Try again.",
          3: "Location request timed out. Please try again.",
        };

        setGpsMessage(
          messages[error.code] || "Unable to detect your location."
        );

        setGpsLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  // ==========================================
  // AI COMPLAINT INTELLIGENCE
  // ==========================================

  const analyzeComplaint = async () => {
    if (!form.title.trim() || !form.description.trim()) {
      setAiError("Please enter issue title and description first.");
      return;
    }

    setAiLoading(true);
    setAiError("");
    setAiAnalysis(null);

    try {
      const response = await fetch(
        "https://fixmycity-wq16.onrender.com/api/ai/analyze-complaint",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: form.title,
            category: form.category,
            description: form.description,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI analysis failed.");
      }

      setAiAnalysis(data.analysis);

setForm((previous) => ({
  ...previous,
  category: data.analysis.category,
}));
    } catch (error) {
      console.error("AI Analysis Error:", error);
      setAiError(error.message || "Unable to analyse complaint.");
    } finally {
      setAiLoading(false);
    }
  };

  // ==========================================
  // FORM SUBMISSION
  // ==========================================

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!form.urgency) {
      alert("Please select the urgency level of your complaint.");
      return;
    }

    onSubmit({
      ...form,
      photo: photoDataUrl || null,
      photoName: photoName || null,
      aiAnalysis: aiAnalysis,
    });
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <section className="form-section" ref={rootRef}>
      <h1>Report a Local Issue</h1>

      <p>
        Tell us what is happening in your neighbourhood.
      </p>

      <form onSubmit={handleSubmit} className="report-form">

        {/* ISSUE TITLE */}

        <label>Issue Title</label>

        <input
          required
          value={form.title}
          onChange={(e) => {
            setForm({ ...form, title: e.target.value });
            setAiAnalysis(null);
          }}
          placeholder="Enter issue title"
        />

        {/* CATEGORY */}

        <label>Category</label>

        <select
          value={form.category}
          onChange={(e) => {
            setForm({ ...form, category: e.target.value });
            setAiAnalysis(null);
          }}
        >
          <option>Road Damage</option>
          <option>Sanitation</option>
          <option>Water Supply</option>
          <option>Streetlight</option>
          <option>Drainage</option>
          <option>Other</option>
        </select>

        {/* CITIZEN URGENCY */}

        <label>
          Urgency Level <span style={{ color: "red" }}>*</span>
        </label>

        <p>
          How serious is this issue? Select the appropriate priority.
        </p>

        <select
          required
          value={form.urgency}
          onChange={(e) =>
            setForm({ ...form, urgency: e.target.value })
          }
        >
          <option value="">Select complaint urgency</option>
          <option value="Critical">
            Critical — Immediate public safety risk
          </option>
          <option value="High">
            High — Serious inconvenience or safety concern
          </option>
          <option value="Medium">
            Medium — Needs attention soon
          </option>
          <option value="Low">
            Low — Routine maintenance
          </option>
        </select>

        <div className="urgency-guidance">
          <p>
            <strong>Critical:</strong> Open manholes, exposed electric
            wires, dangerous flooding.
          </p>

          <p>
            <strong>High:</strong> Large potholes, major water leakage,
            blocked drainage.
          </p>

          <p>
            <strong>Medium:</strong> Broken streetlights, garbage
            accumulation, minor road damage.
          </p>

          <p>
            <strong>Low:</strong> Minor footpath damage, faded road
            markings, routine maintenance.
          </p>
        </div>

        {/* LOCATION */}

        <label>Location</label>

        <div className="location-input-group">
          <input
            required
            value={form.location}
            onChange={(e) =>
              setForm({
                ...form,
                location: e.target.value,
                latitude: null,
                longitude: null,
                accuracy: null,
              })
            }
            placeholder="Enter locality or detect GPS location"
          />

          <button
            type="button"
            className="gps-button"
            onClick={detectLocation}
            disabled={gpsLoading}
          >
            {gpsLoading
              ? "Detecting..."
              : "⌖ Detect My Location"}
          </button>
        </div>

        {gpsMessage && (
          <p className="gps-message" role="status">
            {gpsMessage}
          </p>
        )}

        <small className="location-attribution">
          Address lookup © OpenStreetMap contributors
        </small>

        {/* PHOTO UPLOAD + AI PHOTO-TO-COMPLAINT */}

        <div className="photo-ai-section" style={{
          marginTop: "18px",
          padding: "18px",
          border: "1px solid #d7e4dd",
          borderRadius: "14px",
          background: "#f8fbf9",
        }}>
          <h3 style={{ marginTop: 0 }}>📷 Upload Issue Photo</h3>
          <p>Upload a clear photo of the civic problem. FixMyCity AI can draft the complaint from the image.</p>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange}
            aria-label="Upload civic issue photo"
          />

          <small style={{ display: "block", marginTop: "8px" }}>
            JPG, PNG or WEBP · Maximum 5 MB
          </small>

          {photoDataUrl && (
            <div style={{ marginTop: "14px" }}>
              <img
                src={photoDataUrl}
                alt="Uploaded civic issue preview"
                style={{
                  display: "block",
                  width: "100%",
                  maxHeight: "260px",
                  objectFit: "contain",
                  borderRadius: "10px",
                  background: "#eef2ef",
                }}
              />
              <p style={{ marginBottom: "8px" }}>{photoName}</p>
              <button type="button" className="secondary-button" onClick={removePhoto}>
                Remove Photo
              </button>
              <button
                type="button"
                className="gps-button"
                onClick={analyzePhoto}
                disabled={photoAiLoading}
                style={{ width: "100%", marginTop: "10px" }}
              >
                {photoAiLoading ? "✦ AI Analysing Photo..." : "✦ Generate Complaint from Photo"}
              </button>
            </div>
          )}

          {photoError && (
            <p role="alert" style={{ color: "#dc2626", marginTop: "10px" }}>
              {photoError}
            </p>
          )}
        </div>

        {/* DESCRIPTION */}

        <label>Description</label>

        <textarea
          required
          rows="4"
          value={form.description}
          onChange={(e) => {
            setForm({ ...form, description: e.target.value });
            setAiAnalysis(null);
          }}
          placeholder="Describe the problem"
        />

        {/* MULTILINGUAL VOICE ASSISTANT */}
        <div
          className="voice-assistant-section"
          style={{
            marginTop: "18px",
            padding: "18px",
            border: "1px solid #cbd8d1",
            borderRadius: "14px",
            background: "#f7faf8",
          }}
        >
          <h3 style={{ marginTop: 0 }}>🎙️ FixMyCity Voice Assistant</h3>
          <p>
            Speak your civic issue using your Bluetooth earbuds. The AI will
            prepare a complaint draft that you can review before submitting.
          </p>

          <label htmlFor="voice-language">Speaking language</label>
          <select
            id="voice-language"
            value={voiceLanguage}
            onChange={(event) => setVoiceLanguage(event.target.value)}
            disabled={isListening || voiceAiLoading}
            style={{ width: "100%", marginBottom: "12px" }}
          >
            <option value="hi-IN">Hindi</option>
            <option value="en-IN">English</option>
            <option value="hinglish">Hinglish (Hindi + English)</option>
          </select>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {!isListening ? (
              <button
                type="button"
                className="gps-button"
                onClick={startVoiceCapture}
                disabled={voiceAiLoading}
              >
                🎙️ Start Speaking
              </button>
            ) : (
              <button
                type="button"
                className="secondary-button"
                onClick={stopVoiceCapture}
              >
                ■ Stop Recording
              </button>
            )}

            <button
              type="button"
              className="gps-button"
              onClick={generateVoiceComplaint}
              disabled={voiceAiLoading || isListening || !form.description.trim()}
            >
              {voiceAiLoading ? "✦ Preparing Complaint..." : "✦ Generate Complaint with AI"}
            </button>
          </div>

          {isListening && (
            <p role="status" style={{ color: "#b45309", fontWeight: 600 }}>
              ● Listening — speak clearly into your Bluetooth earbuds.
            </p>
          )}

          {voiceStatus && (
            <p role="status" style={{ marginBottom: "6px" }}>{voiceStatus}</p>
          )}

          {voiceTranscript && (
            <div style={{ marginTop: "10px" }}>
              <strong>Latest voice transcript</strong>
              <p style={{ whiteSpace: "pre-wrap" }}>{voiceTranscript}</p>
            </div>
          )}

          {voiceError && (
            <p role="alert" style={{ color: "#dc2626", marginTop: "10px" }}>
              {voiceError}
            </p>
          )}

          <small>
            Your browser will ask for microphone permission. Make sure your
            Bluetooth earbuds are selected as the Windows input device.
            Hinglish recognition uses Hindi speech recognition and may need
            minor manual corrections.
          </small>
        </div>

        {/* AI ANALYSIS BUTTON */}

        <button
          type="button"
          className="gps-button"
          onClick={analyzeComplaint}
          disabled={aiLoading}
          style={{
            width: "100%",
            marginTop: "12px",
          }}
        >
          {aiLoading
            ? "✦ AI Analysing Complaint..."
            : "✦ Analyse Complaint with AI"}
        </button>

        {aiError && (
          <p
            role="alert"
            style={{
              color: "#dc2626",
              marginTop: "10px",
            }}
          >
            {aiError}
          </p>
        )}

        {/* AI ANALYSIS RESULT */}

        {aiAnalysis && (
          <div
            className="ai-analysis-result"
            style={{
              marginTop: "16px",
              padding: "18px",
              border: "1px solid #9ac9b5",
              borderRadius: "12px",
              background: "#f0f8f4",
              color: "#183d30",
            }}
          >
            <h3>✦ FixMyCity AI Analysis</h3>
            {aiAnalysis.source === "voice" && (
              <p><strong>Generated from your voice.</strong> Please review the title, urgency and description before submitting.</p>
            )}
            {aiAnalysis.source === "photo" && (
              <p><strong>Generated from uploaded photo.</strong> Please review the title and description before submitting.</p>
            )}

            <p>
              <strong>AI Detected Category:</strong>{" "}
              {aiAnalysis.category}
            </p>

            <p>
              <strong>AI Recommended Urgency:</strong>{" "}
              {aiAnalysis.recommendedUrgency}
            </p>

            <p>
              <strong>Reason:</strong>{" "}
              {aiAnalysis.reason}
            </p>

            <strong>Potential Safety Risks:</strong>

            {aiAnalysis.safetyRisks.length > 0 ? (
              <ul>
                {aiAnalysis.safetyRisks.map((risk, index) => (
                  <li key={index}>{risk}</li>
                ))}
              </ul>
            ) : (
              <p>No specific safety risks identified.</p>
            )}

            <small>
              AI recommendation is advisory. Final priority
              should be verified by the concerned authority.
            </small>
          </div>
        )}

        {/* SUBMIT COMPLAINT */}

        <button type="submit">
          Submit Complaint →
        </button>

      </form>
    </section>
  );
}

export default ReportIssue;
