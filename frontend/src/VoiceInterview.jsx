
import { useEffect, useRef, useState } from "react";
import Vapi from "@vapi-ai/web";
import "./VoiceInterview.css";

const PUBLIC_KEY = import.meta.env.VITE_VAPI_PUBLIC_KEY;
const ASSISTANT_ID = import.meta.env.VITE_VAPI_ASSISTANT_ID;

export default function VoiceInterview() {
  const vapiRef = useRef(null);
  const timerRef = useRef(null);

  const [studentName, setStudentName] = useState("");
  const [jobRole, setJobRole] = useState("Software Development Engineer");
  const [language, setLanguage] = useState("Java");
  const [difficulty, setDifficulty] = useState("Medium");

  const [connected, setConnected] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [starting, setStarting] = useState(false);
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [transcript, setTranscript] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!PUBLIC_KEY || !ASSISTANT_ID) {
      setError("Vapi credentials are missing. Check your frontend .env file.");
      return;
    }

    const vapi = new Vapi(PUBLIC_KEY);
    vapiRef.current = vapi;

    const handleCallStart = () => {
      setConnected(true);
      setStarting(false);
      setError("");
      setElapsed(0);
      setTranscript([]);
    };

    const handleCallEnd = () => {
      setConnected(false);
      setSpeaking(false);
      setStarting(false);
      setMuted(false);
    };

    const handleSpeechStart = () => setSpeaking(true);
    const handleSpeechEnd = () => setSpeaking(false);

    const handleMessage = (message) => {
      if (
        message?.type === "transcript" &&
        message.transcriptType === "final" &&
        (message.role === "assistant" || message.role === "user") &&
        typeof message.transcript === "string"
      ) {
        setTranscript((previous) => [
          ...previous,
          {
            id: `${Date.now()}-${Math.random()}`,
            role: message.role,
            text: message.transcript,
          },
        ]);
      }
    };

    const handleError = (err) => {
      console.error("Vapi error:", err);
      setError(
        err?.message ||
        "Unable to connect to the voice interviewer. Please try again."
      );
      setStarting(false);
    };

    vapi.on("call-start", handleCallStart);
    vapi.on("call-end", handleCallEnd);
    vapi.on("speech-start", handleSpeechStart);
    vapi.on("speech-end", handleSpeechEnd);
    vapi.on("message", handleMessage);
    vapi.on("error", handleError);

    return () => {
      clearInterval(timerRef.current);
      vapi.removeAllListeners();
      void vapi.stop();
      vapiRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (connected) {
      timerRef.current = setInterval(() => {
        setElapsed((previous) => previous + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [connected]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const startInterview = async () => {
    if (!studentName.trim()) {
      setError("Please enter your name before starting.");
      return;
    }

    if (!vapiRef.current) {
      setError("Vapi is not initialized. Check your credentials.");
      return;
    }

    setError("");
    setStarting(true);
    setTranscript([]);

    try {
      await vapiRef.current.start(ASSISTANT_ID, {
        variableValues: {
          studentName: studentName.trim(),
          jobRole,
          programmingLanguage: language,
          difficulty,
        },
      });
    } catch (err) {
      console.error("Unable to start Vapi call:", err);
      setError(
        err?.message ||
        "Could not start the interview. Check microphone permission and Vapi settings."
      );
      setStarting(false);
    }
  };

  const endInterview = async () => {
    if (!vapiRef.current) return;

    try {
      await vapiRef.current.stop();
    } catch (err) {
      console.error("Error ending interview:", err);
      setError("There was a problem ending the interview.");
    }
  };

  const toggleMute = () => {
    if (!vapiRef.current || !connected) return;

    const nextMuted = !muted;
    vapiRef.current.setMuted(nextMuted);
    setMuted(nextMuted);
  };

  return (
    <div className="voice-interview-page">
      <div className="voice-interview-heading">
        <div>
          <p className="voice-eyebrow">AI POWERED PLACEMENT PREPARATION</p>
          <h1>Mock Interview</h1>
          <p className="voice-subtitle">
            Practise real interview conversations with your AI interviewer.
          </p>
        </div>

        <div className={`voice-status ${connected ? "online" : ""}`}>
          <span />
          {connected ? "Connected" : starting ? "Connecting" : "Not connected"}
        </div>
      </div>

      <div className="voice-interview-grid">
        <section className="voice-setup-card">
          <h2>Interview Setup</h2>
          <p>Choose your interview preferences before starting.</p>

          <label>
            Student Name
            <input
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter your name"
              disabled={connected || starting}
            />
          </label>

          <label>
            Job Role
            <select
              value={jobRole}
              onChange={(e) => setJobRole(e.target.value)}
              disabled={connected || starting}
            >
              <option>Software Development Engineer</option>
              <option>Java Developer</option>
              <option>Python Developer</option>
              <option>Frontend Developer</option>
              <option>Backend Developer</option>
              <option>Full Stack Developer</option>
              <option>Data Analyst</option>
              <option>Machine Learning Engineer</option>
              <option>General IT Graduate</option>
            </select>
          </label>

          <label>
            Programming Language
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              disabled={connected || starting}
            >
              <option>Java</option>
              <option>Python</option>
              <option>JavaScript</option>
              <option>C++</option>
              <option>C</option>
            </select>
          </label>

          <label>
            Interview Difficulty
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              disabled={connected || starting}
            >
              <option>Easy</option>
              <option>Medium</option>
              <option>Hard</option>
            </select>
          </label>

          <div className="voice-setup-note">
            <strong>Interview format</strong>
            <span>Approximately 8–10 questions</span>
            <span>Technical, DSA and HR questions</span>
          </div>

          {!connected ? (
            <button
              className="voice-start-button"
              onClick={startInterview}
              disabled={starting}
            >
              {starting ? "Connecting..." : "Start Interview"}
            </button>
          ) : (
            <div className="voice-controls">
              <button
                className="voice-mute-button"
                onClick={toggleMute}
              >
                {muted ? "Unmute Microphone" : "Mute Microphone"}
              </button>

              <button
                className="voice-end-button"
                onClick={endInterview}
              >
                End Interview
              </button>
            </div>
          )}

          {error && (
            <div className="voice-error" role="alert">
              {error}
            </div>
          )}
        </section>

        <section className="voice-live-card">
          <div className="voice-live-header">
            <div>
              <h2>Live Interview</h2>
              <p>Your conversation will appear here.</p>
            </div>

            <div className="voice-timer">
              <span>Duration</span>
              <strong>{formatTime(elapsed)}</strong>
            </div>
          </div>

          <div className="voice-animation-area">
            <div className={`voice-orb ${connected ? "active" : ""} ${speaking ? "speaking" : ""}`}>
              <div className="voice-orb-inner">
                <span>{speaking ? "AI" : connected ? "LIVE" : "AI"}</span>
              </div>
            </div>

            <h3>
              {!connected
                ? "Ready when you are"
                : speaking
                ? "AI Interviewer is speaking"
                : muted
                ? "Your microphone is muted"
                : "Listening to your answer"}
            </h3>

            <p>
              {!connected
                ? "Start your interview to begin the conversation."
                : "Speak naturally. Your AI interviewer is listening."}
            </p>
          </div>

          <div className="voice-transcript">
            <div className="voice-transcript-title">
              <h3>Conversation Transcript</h3>
              <span>{transcript.length} messages</span>
            </div>

            {transcript.length === 0 ? (
              <div className="voice-empty-transcript">
                Your interview conversation will appear here.
              </div>
            ) : (
              transcript.map((item) => (
                <div
                  key={item.id}
                  className={`voice-message ${
                    item.role === "user" ? "student-message" : "ai-message"
                  }`}
                >
                  <span>
                    {item.role === "user" ? "You" : "AI Interviewer"}
                  </span>
                  <p>{item.text}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <p className="voice-disclaimer">
        This is an AI-generated mock interview for educational and placement
        preparation purposes.
      </p>
    </div>
  );
}
