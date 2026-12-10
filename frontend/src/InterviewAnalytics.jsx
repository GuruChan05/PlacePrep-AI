
import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import "./InterviewAnalytics.css";

function InterviewAnalytics() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAnalytics();
  }, []);

  async function fetchAnalytics() {
    try {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in again.");

      const { data, error: fetchError } = await supabase
        .from("interviews")
        .select(`
          id,
          job_role,
          programming_language,
          difficulty,
          technical_score,
          problem_solving_score,
          communication_score,
          overall_score,
          evaluation,
          created_at,
          status
        `)
        .eq("student_id", user.id)
        .eq("status", "completed")
        .order("created_at", { ascending: true });

      if (fetchError) throw fetchError;

      setInterviews(data || []);
    } catch (err) {
      setError(err.message || "Unable to load analytics.");
    } finally {
      setLoading(false);
    }
  }

  const getAverage = (field) => {
    if (!interviews.length) return 0;

    const values = interviews
      .map((item) => Number(item[field]))
      .filter((value) => Number.isFinite(value));

    if (!values.length) return 0;

    return Math.round(
      values.reduce((total, value) => total + value, 0) / values.length
    );
  };

  const averageScore = getAverage("overall_score");
  const technicalScore = getAverage("technical_score");
  const problemScore = getAverage("problem_solving_score");
  const communicationScore = getAverage("communication_score");

  const latestInterview = interviews[interviews.length - 1];
  const previousInterview =
    interviews.length > 1 ? interviews[interviews.length - 2] : null;

  const improvement =
    previousInterview && latestInterview
      ? Number(latestInterview.overall_score || 0) -
        Number(previousInterview.overall_score || 0)
      : null;

  const scoreItems = [
    { label: "Technical Knowledge", score: technicalScore },
    { label: "Problem Solving", score: problemScore },
    { label: "Communication", score: communicationScore }
  ];

  const weakestSkill = [...scoreItems].sort(
    (a, b) => a.score - b.score
  )[0];

  const latestEvaluation = latestInterview?.evaluation || {};

  function getInsightItems(value) {
    if (!value) return [];

    if (Array.isArray(value)) {
      return value.map((item) => {
        if (typeof item === "string") return item;

        return (
          item.topic ||
          item.title ||
          item.task ||
          item.description ||
          item.feedback ||
          JSON.stringify(item)
        );
      });
    }

    if (typeof value === "string") {
      return value
        .split(/\n/)
        .map((item) => item.replace(/^[-•\d.)\s]+/, "").trim())
        .filter(Boolean);
    }

    return [JSON.stringify(value)];
  }

  function InsightList({ title, items, emptyText }) {
    const values = getInsightItems(items);

    return (
      <div className="insight-card">
        <h3>{title}</h3>

        {values.length > 0 ? (
          <ul>
            {values.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="insight-empty">{emptyText}</p>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="analytics-page">
        <div className="analytics-loading">
          Loading your interview analytics...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-page">
        <div className="analytics-error">
          <p>{error}</p>
          <button onClick={fetchAnalytics}>Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-page">
      <div className="analytics-header">
        <div>
          <span className="analytics-eyebrow">PERFORMANCE OVERVIEW</span>
          <h1>Interview Analytics</h1>
          <p>
            Track your interview performance and identify areas where you can
            improve.
          </p>
        </div>

        <button className="analytics-refresh" onClick={fetchAnalytics}>
          ↻ Refresh
        </button>
      </div>

      {interviews.length === 0 ? (
        <div className="analytics-empty">
          <h2>No completed interviews yet</h2>
          <p>
            Complete your first mock interview to see your performance
            analytics here.
          </p>
        </div>
      ) : (
        <>
          <div className="analytics-stats">
            <div className="analytics-card">
              <span>Total Interviews</span>
              <h2>{interviews.length}</h2>
              <small>Completed interviews</small>
            </div>

            <div className="analytics-card">
              <span>Average Score</span>
              <h2>{averageScore}<small>/100</small></h2>
              <small>Overall performance</small>
            </div>

            <div className="analytics-card">
              <span>Latest Score</span>
              <h2>
                {Number(latestInterview.overall_score || 0)}
                <small>/100</small>
              </h2>
              <small>Most recent interview</small>
            </div>

            <div className="analytics-card">
              <span>Score Improvement</span>
              <h2>
                {improvement === null
                  ? "—"
                  : `${improvement > 0 ? "+" : ""}${improvement}`}
              </h2>
              <small>Compared with previous interview</small>
            </div>
          </div>

          <section className="analytics-section">
            <h2>Skill Performance</h2>
            <p>Your average scores across completed interviews.</p>

            <div className="analytics-skill-card">
              {scoreItems.map((item) => (
                <div className="analytics-skill" key={item.label}>
                  <div className="analytics-skill-heading">
                    <span>{item.label}</span>
                    <strong>{item.score}/100</strong>
                  </div>

                  <div className="analytics-progress">
                    <div
                      className="analytics-progress-fill"
                      style={{
                        width: `${Math.min(100, Math.max(0, item.score))}%`
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* AI PERFORMANCE INSIGHTS */}
          <section className="analytics-section">
            <h2>AI Performance Insights</h2>
            <p>
              Personalized feedback generated from your latest Ollama interview
              evaluation.
            </p>

            <div className="ai-insights-summary">
              <div>
                <span>Performance Level</span>
                <strong>
                  {latestEvaluation.performance_level || "Not available"}
                </strong>
              </div>

              <div>
                <span>Weakest Skill</span>
                <strong>{weakestSkill.label}</strong>
                <small>{weakestSkill.score}/100 average</small>
              </div>

              <div>
                <span>Latest AI Score</span>
                <strong>
                  {latestEvaluation.overall_score ??
                    latestInterview.overall_score ??
                    0}/100
                </strong>
              </div>
            </div>

            <div className="ai-insights-summary-text">
              <h3>AI Interview Summary</h3>
              <p>
                {latestEvaluation.summary ||
                  "Complete an interview evaluation to receive your AI-generated summary."}
              </p>
            </div>

            <div className="ai-insights-grid">
              <InsightList
                title="Your Strengths"
                items={latestEvaluation.strengths}
                emptyText="No strengths recorded yet."
              />

              <InsightList
                title="Areas to Improve"
                items={latestEvaluation.weaknesses}
                emptyText="No improvement areas recorded yet."
              />

              <InsightList
                title="Development Tips"
                items={latestEvaluation.development_tips}
                emptyText="No development tips available yet."
              />

              <InsightList
                title="Recommended Topics"
                items={latestEvaluation.recommended_topics}
                emptyText="No recommended topics available yet."
              />
            </div>

            <div className="ai-practice-plan">
              <h3>Personalized Practice Plan</h3>

              {getInsightItems(latestEvaluation.practice_plan).length > 0 ? (
                <ol>
                  {getInsightItems(latestEvaluation.practice_plan).map(
                    (item, index) => (
                      <li key={index}>
                        <span>Day {index + 1}</span>
                        <p>{item}</p>
                      </li>
                    )
                  )}
                </ol>
              ) : (
                <p className="insight-empty">
                  Complete an interview to generate your personalized practice
                  plan.
                </p>
              )}
            </div>
          </section>

          <section className="analytics-section">
            <h2>Interview Score History</h2>
            <p>See how your performance changes over time.</p>

            <div className="analytics-history">
              {interviews.map((item, index) => {
                const score = Number(item.overall_score || 0);

                return (
                  <div className="analytics-history-item" key={item.id}>
                    <div className="analytics-history-info">
                      <strong>Interview {index + 1}</strong>
                      <span>{item.job_role || "General Interview"}</span>
                      <small>
                        {new Date(item.created_at).toLocaleDateString()}
                      </small>
                    </div>

                    <div className="analytics-history-bar">
                      <div
                        className="analytics-progress-fill"
                        style={{
                          width: `${Math.min(100, Math.max(0, score))}%`
                        }}
                      />
                    </div>

                    <strong className="analytics-history-score">
                      {score}/100
                    </strong>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="analytics-section">
            <h2>Latest Interview Details</h2>

            <div className="analytics-latest">
              <div>
                <span>Job Role</span>
                <strong>{latestInterview.job_role || "Not specified"}</strong>
              </div>

              <div>
                <span>Programming Language</span>
                <strong>
                  {latestInterview.programming_language || "Not specified"}
                </strong>
              </div>

              <div>
                <span>Difficulty</span>
                <strong>{latestInterview.difficulty || "Medium"}</strong>
              </div>

              <div>
                <span>Interview Date</span>
                <strong>
                  {new Date(latestInterview.created_at).toLocaleDateString()}
                </strong>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default InterviewAnalytics;
