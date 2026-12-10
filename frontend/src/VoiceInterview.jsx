
import { useEffect, useRef, useState } from "react";
import Vapi from "@vapi-ai/web";
import {
  Mic,
  MicOff,
  Play,
  Square,
  BrainCircuit,
  Clock3,
  MessageSquare,
  Sparkles,
  RefreshCw,
  AlertCircle,
  CheckCircle2
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./VoiceInterview.css";

const API =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const VAPI_PUBLIC_KEY = import.meta.env.VITE_VAPI_PUBLIC_KEY;
const VAPI_ASSISTANT_ID = import.meta.env.VITE_VAPI_ASSISTANT_ID;

function VoiceInterview() {
  const [jobRole, setJobRole] = useState("Software Engineer");
  const [language, setLanguage] = useState("Java");
  const [difficulty, setDifficulty] = useState("Medium");

  const [transcript, setTranscript] = useState([]);
  const [evaluation, setEvaluation] = useState(null);

  const [callActive, setCallActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [vapiReady, setVapiReady] = useState(false);

  const [duration, setDuration] = useState(0);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  const vapiRef = useRef(null);
  const transcriptRef = useRef([]);
  const interviewIdRef = useRef(null);
  const startedAtRef = useRef(null);

  // Keep transcript state and ref synchronized.
  function addTranscript(role, text) {
    if (!text || !text.trim()) return;

    const entry = {
      id: `${Date.now()}-${Math.random()}`,
      role,
      text: text.trim()
    };

    transcriptRef.current = [
      ...transcriptRef.current,
      entry
    ];

    setTranscript(transcriptRef.current);
  }

  // Save the latest transcript and duration to Supabase.
  async function saveInterviewProgress(status = "ended") {
    const interviewId = interviewIdRef.current;

    if (!interviewId) return;

    const durationSeconds = startedAtRef.current
      ? Math.max(
          0,
          Math.floor((Date.now() - startedAtRef.current) / 1000)
        )
      : 0;

    const savedTranscript = transcriptRef.current.map((item) => ({
      role: item.role,
      text: item.text
    }));

    const { error } = await supabase
      .from("interviews")
      .update({
        transcript: savedTranscript,
        duration_seconds: durationSeconds,
        status
      })
      .eq("id", interviewId);

    if (error) {
      setMessage(`Interview save error: ${error.message}`);
      setMessageType("error");
    }

    setDuration(durationSeconds);
  }

  // Initialize Vapi and listen for interview events.
  useEffect(() => {
    if (!VAPI_PUBLIC_KEY || !VAPI_ASSISTANT_ID) {
      setMessage(
        "Vapi credentials are missing. Check your frontend environment variables."
      );
      setMessageType("error");
      return;
    }

    const vapi = new Vapi(VAPI_PUBLIC_KEY);
    vapiRef.current = vapi;
    setVapiReady(true);

    vapi.on("call-start", () => {
      setCallActive(true);
      setStarting(false);
      setMessage("Your AI interview has started. Speak clearly.");
      setMessageType("success");
    });

    vapi.on("call-end", () => {
      setCallActive(false);
      setStarting(false);

      setMessage(
        "Interview ended. Review your transcript and evaluate your performance."
      );
      setMessageType("success");

      void saveInterviewProgress("ended");
    });

    vapi.on("speech-start", () => {
      // Vapi detected speech.
    });

    vapi.on("speech-end", () => {
      // Speech segment ended.
    });

    vapi.on("message", (event) => {
      if (
        event?.type !== "transcript" ||
        event?.transcriptType !== "final"
      ) {
        return;
      }

      const role =
        event.role === "assistant" ? "assistant" : "user";

      const text =
        event.transcript || event.text || "";

      addTranscript(role, text);
    });

    vapi.on("error", (error) => {
      console.error("Vapi error:", error);

      setStarting(false);
      setCallActive(false);

      setMessage(
        error?.message ||
        "Something went wrong with the voice interview. Check your Vapi configuration."
      );
      setMessageType("error");
    });

    return () => {
      void vapi.stop();
      vapiRef.current = null;
    };
  }, []);

  // Update the interview timer while the call is active.
  useEffect(() => {
    if (!callActive) return;

    const timer = setInterval(() => {
      if (startedAtRef.current) {
        setDuration(
          Math.floor((Date.now() - startedAtRef.current) / 1000)
        );
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [callActive]);

  function formatDuration(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  async function startInterview() {
    if (!VAPI_PUBLIC_KEY || !VAPI_ASSISTANT_ID) {
      setMessage("Vapi public key or assistant ID is missing.");
      setMessageType("error");
      return;
    }

    if (!vapiRef.current) {
      setMessage("Vapi is not initialized. Refresh the page and try again.");
      setMessageType("error");
      return;
    }

    if (!jobRole.trim()) {
      setMessage("Please enter a job role.");
      setMessageType("error");
      return;
    }

    setStarting(true);
    setMessage("");
    setEvaluation(null);
    setTranscript([]);
    transcriptRef.current = [];
    setDuration(0);

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) {
        throw new Error("Please log in again before starting an interview.");
      }

      // Create the interview record before starting Vapi.
      const { data: savedInterview, error: insertError } =
        await supabase
          .from("interviews")
          .insert({
            student_id: user.id,
            job_role: jobRole.trim(),
            programming_language: language,
            difficulty,
            duration_seconds: 0,
            transcript: [],
            status: "in_progress"
          })
          .select("id")
          .single();

      if (insertError) throw insertError;

      interviewIdRef.current = savedInterview.id;
      startedAtRef.current = Date.now();

      await vapiRef.current.start(VAPI_ASSISTANT_ID, {
        variableValues: {
          studentName: user.user_metadata?.full_name || "Student",
          jobRole: jobRole.trim(),
          programmingLanguage: language,
          difficulty
        }
      });

      setMessage("Connecting to your AI interviewer...");
      setMessageType("info");
    } catch (error) {
      console.error("Start interview error:", error);

      setStarting(false);
      setCallActive(false);

      if (interviewIdRef.current) {
        await supabase
          .from("interviews")
          .update({ status: "failed" })
          .eq("id", interviewIdRef.current);
      }

      setMessage(error.message || "Unable to start the interview.");
      setMessageType("error");
    }
  }

  async function endInterview() {
    if (!vapiRef.current) return;

    try {
      setMessage("Ending your interview...");
      setMessageType("info");

      await vapiRef.current.stop();

      setCallActive(false);
      setStarting(false);

      await saveInterviewProgress("ended");
    } catch (error) {
      console.error("End interview error:", error);

      setMessage(error.message || "Unable to end the interview.");
      setMessageType("error");
    }
  }

  async function evaluateInterview() {
    if (callActive) {
      setMessage("Please end the interview before evaluating it.");
      setMessageType("error");
      return;
    }

    if (!interviewIdRef.current) {
      setMessage("Complete an interview before requesting evaluation.");
      setMessageType("error");
      return;
    }

    if (transcriptRef.current.length < 2) {
      setMessage(
        "The interview transcript is too short. Please complete a few question-and-answer exchanges first."
      );
      setMessageType("error");
      return;
    }

    setEvaluating(true);
    setMessage("Ollama is evaluating your interview...");
    setMessageType("info");

    try {
      await saveInterviewProgress("ended");

      const evaluationTranscript = transcriptRef.current.map((item) => ({
        role: item.role,
        transcript: item.text
      }));

      const response = await fetch(
        `${API}/api/interviews/evaluate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            job_role: jobRole.trim(),
            programming_language: language,
            difficulty,
            transcript: evaluationTranscript
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail ||
          result.message ||
          "AI evaluation failed. Please check that the backend and Ollama are running."
        );
      }

      const resultEvaluation = result.evaluation || result;

      if (
  !resultEvaluation ||
  resultEvaluation.overall_score === undefined ||
  resultEvaluation.overall_score === null
) {
        throw new Error("The AI returned an incomplete evaluation.");
      }

      const scoreFields = {
        evaluation: resultEvaluation,
        technical_score: Number(resultEvaluation.technical_score || 0),
        problem_solving_score: Number(
          resultEvaluation.problem_solving_score || 0
        ),
        communication_score: Number(
          resultEvaluation.communication_score || 0
        ),
        overall_score: Number(resultEvaluation.overall_score || 0),
        status: "completed",
        completed_at: new Date().toISOString(),
        duration_seconds: duration
      };

      const { error: updateError } = await supabase
        .from("interviews")
        .update(scoreFields)
        .eq("id", interviewIdRef.current);

      if (updateError) throw updateError;

      setEvaluation(resultEvaluation);
      setMessage("Interview evaluated and saved successfully.");
      setMessageType("success");
    } catch (error) {
      console.error("Evaluation error:", error);

      setMessage(
        error.message || "Unable to evaluate this interview."
      );
      setMessageType("error");
    } finally {
      setEvaluating(false);
    }
  }

  function startNewInterview() {
    if (callActive || starting || evaluating) return;

    interviewIdRef.current = null;
    startedAtRef.current = null;
    transcriptRef.current = [];

    setTranscript([]);
    setEvaluation(null);
    setDuration(0);
    setMessage("");
    setMessageType("info");
  }

  function renderFeedbackList(items) {
    if (!Array.isArray(items) || items.length === 0) {
      return <p className="mi-muted">No details provided.</p>;
    }

    return (
      <ul className="mi-feedback-list">
        {items.map((item, index) => (
          <li key={index}>
            {typeof item === "string"
              ? item
              : item?.topic || item?.text || JSON.stringify(item)}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="mock-interview-page">
      <div className="mi-page-header">
        <div>
          <span className="mi-eyebrow">AI-POWERED PRACTICE</span>
          <h1>Mock Interview</h1>
          <p>
            Practice real interview conversations and receive detailed
            feedback on your performance.
          </p>
        </div>

        <div className="mi-header-status">
          <span className={callActive ? "mi-status-dot active" : "mi-status-dot"} />
          {callActive ? "Interview in progress" : "Ready to practice"}
        </div>
      </div>

      {message && (
        <div className={`mi-message ${messageType}`}>
          {messageType === "error" ? (
            <AlertCircle size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}
          <span>{message}</span>
        </div>
      )}

      <div className="mi-main-grid">
        {/* INTERVIEW SETUP */}
        <section className="mi-panel mi-setup-panel">
          <div className="mi-panel-heading">
            <div className="mi-heading-icon">
              <Sparkles size={20} />
            </div>
            <div>
              <h2>Interview Setup</h2>
              <p>Choose the interview you want to practice.</p>
            </div>
          </div>

          <div className="mi-form">
            <label>
              Job Role
              <input
                type="text"
                value={jobRole}
                onChange={(event) => setJobRole(event.target.value)}
                placeholder="Example: Software Engineer"
                disabled={callActive || starting}
              />
            </label>

            <label>
              Programming Language
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                disabled={callActive || starting}
              >
                <option>Java</option>
                <option>Python</option>
                <option>JavaScript</option>
                <option>C</option>
                <option>C++</option>
                <option>SQL</option>
                <option>Not specified</option>
              </select>
            </label>

            <label>
              Interview Difficulty
              <select
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value)}
                disabled={callActive || starting}
              >
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </label>
          </div>

          <div className="mi-info-box">
            <BrainCircuit size={21} />
            <div>
              <strong>AI Interviewer</strong>
              <p>
                Your Vapi interviewer will ask questions based on your
                selected role, language and difficulty.
              </p>
            </div>
          </div>

          <div className="mi-setup-footer">
            <span>
              <CheckCircle2 size={15} />
              Vapi {vapiReady ? "initialized" : "configuration required"}
            </span>
            <span>
              <BrainCircuit size={15} />
              Ollama evaluation
            </span>
          </div>
        </section>

        {/* LIVE INTERVIEW */}
        <section className="mi-panel mi-live-panel">
          <div className="mi-panel-heading">
            <div className="mi-heading-icon live">
              <Mic size={20} />
            </div>
            <div>
              <h2>Live Interview</h2>
              <p>Your voice interview session.</p>
            </div>
          </div>

          <div className={`mi-mic-visual ${callActive ? "speaking" : ""}`}>
            <div className="mi-mic-ring ring-one" />
            <div className="mi-mic-ring ring-two" />
            <div className="mi-mic-circle">
              {callActive ? <Mic size={38} /> : <MicOff size={38} />}
            </div>
          </div>

          <div className="mi-live-status">
            <strong>
              {starting
                ? "Connecting..."
                : callActive
                  ? "Interview in progress"
                  : "Ready to begin"}
            </strong>
            <span>
              {callActive
                ? "Speak naturally with your AI interviewer."
                : "Start your voice interview when you are ready."}
            </span>
          </div>

          <div className="mi-timer">
            <Clock3 size={17} />
            <span>{formatDuration(duration)}</span>
          </div>

          <div className="mi-action-buttons">
            <button
              type="button"
              className="mi-button mi-start-button"
              onClick={startInterview}
              disabled={!vapiReady || callActive || starting || evaluating}
            >
              <Play size={18} fill="currentColor" />
              {starting ? "Connecting..." : "Start AI Interview"}
            </button>

            <button
              type="button"
              className="mi-button mi-end-button"
              onClick={endInterview}
              disabled={!callActive}
            >
              <Square size={17} fill="currentColor" />
              End Interview
            </button>
          </div>

          <p className="mi-live-note">
            Keep your microphone enabled and allow browser microphone access.
          </p>
        </section>
      </div>

      {/* TRANSCRIPT */}
      <section className="mi-panel mi-transcript-panel">
        <div className="mi-panel-heading mi-transcript-heading">
          <div className="mi-heading-icon">
            <MessageSquare size={20} />
          </div>
          <div>
            <h2>Interview Transcript</h2>
            <p>Your conversation with the AI interviewer.</p>
          </div>
          <span className="mi-count">
            {transcript.length} messages
          </span>
        </div>

        {transcript.length === 0 ? (
          <div className="mi-transcript-empty">
            <MessageSquare size={30} />
            <strong>No conversation yet</strong>
            <p>Start your AI interview to see the conversation here.</p>
          </div>
        ) : (
          <div className="mi-transcript-list">
            {transcript.map((item) => (
              <div
                className={`mi-transcript-message ${
                  item.role === "assistant" ? "assistant" : "candidate"
                }`}
                key={item.id}
              >
                <span className="mi-message-role">
                  {item.role === "assistant" ? "AI Interviewer" : "You"}
                </span>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* EVALUATION ACTION */}
      <section className="mi-evaluation-action">
        <div>
          <span className="mi-eyebrow">AI PERFORMANCE REVIEW</span>
          <h2>Ready to evaluate your interview?</h2>
          <p>
            Ollama will review your answers and generate scores,
            strengths, weaknesses and improvement suggestions.
          </p>
        </div>

        <button
          type="button"
          className="mi-button mi-evaluate-button"
          onClick={evaluateInterview}
          disabled={
            evaluating ||
            callActive ||
            starting ||
            !interviewIdRef.current ||
            transcript.length < 2
          }
        >
          <BrainCircuit size={19} />
          {evaluating ? "Evaluating..." : "Evaluate Interview"}
        </button>
      </section>

      {/* EVALUATION RESULTS */}
      {evaluation && (
        <section className="mi-panel mi-results-panel">
          <div className="mi-panel-heading">
            <div className="mi-heading-icon result">
              <BrainCircuit size={20} />
            </div>
            <div>
              <h2>AI Interview Evaluation</h2>
              <p>Your performance report generated by Ollama.</p>
            </div>
          </div>

          <div className="mi-score-grid">
            <div className="mi-overall-score">
              <span>Overall Score</span>
              <strong>{evaluation.overall_score ?? 0}<small>/100</small></strong>
              <em>{evaluation.performance_level || "Evaluated"}</em>
            </div>

            {[
              ["Technical Knowledge", evaluation.technical_score],
              ["Problem Solving", evaluation.problem_solving_score],
              ["Communication", evaluation.communication_score],
              ["Answer Quality", evaluation.answer_quality_score]
            ].map(([label, score]) => (
              <div className="mi-score-card" key={label}>
                <span>{label}</span>
                <strong>{score ?? 0}<small>/100</small></strong>
                <div className="mi-score-track">
                  <div
                    style={{
                      width: `${Math.min(100, Math.max(0, Number(score) || 0))}%`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {evaluation.summary && (
            <div className="mi-result-block">
              <h3>Performance Summary</h3>
              <p>{evaluation.summary}</p>
            </div>
          )}

          <div className="mi-feedback-grid">
            <div className="mi-result-block">
              <h3>Strengths</h3>
              {renderFeedbackList(evaluation.strengths)}
            </div>

            <div className="mi-result-block">
              <h3>Areas to Improve</h3>
              {renderFeedbackList(evaluation.weaknesses)}
            </div>

            <div className="mi-result-block">
              <h3>Development Tips</h3>
              {renderFeedbackList(evaluation.development_tips)}
            </div>

            <div className="mi-result-block">
              <h3>Recommended Topics</h3>
              {renderFeedbackList(evaluation.recommended_topics)}
            </div>
          </div>

          {evaluation.practice_plan && (
            <div className="mi-result-block">
              <h3>Practice Plan</h3>
              {Array.isArray(evaluation.practice_plan)
                ? renderFeedbackList(evaluation.practice_plan)
                : <p>{String(evaluation.practice_plan)}</p>}
            </div>
          )}

          {Array.isArray(evaluation.per_question_feedback) &&
            evaluation.per_question_feedback.length > 0 && (
              <div className="mi-result-block mi-question-feedback">
                <h3>Question-by-Question Feedback</h3>

                {evaluation.per_question_feedback.map((item, index) => (
                  <article key={index} className="mi-question-card">
                    <div className="mi-question-title">
                      <strong>Question {index + 1}</strong>
                      <span>{item.score ?? 0}/100</span>
                    </div>

                    <p><b>Question:</b> {item.question || "Not provided"}</p>
                    <p><b>Your answer:</b> {item.candidate_answer || "Not provided"}</p>
                    <p><b>Feedback:</b> {item.feedback || "Not provided"}</p>

                    {item.improved_answer && (
                      <p>
                        <b>Improved answer:</b> {item.improved_answer}
                      </p>
                    )}

                    {item.key_concepts && (
                      <p>
                        <b>Key concepts:</b>{" "}
                        {Array.isArray(item.key_concepts)
                          ? item.key_concepts.join(", ")
                          : item.key_concepts}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}

          <button
            type="button"
            className="mi-button mi-new-button"
            onClick={startNewInterview}
          >
            <RefreshCw size={17} />
            Start New Interview
          </button>
        </section>
      )}
    </div>
  );
}

export default VoiceInterview;
