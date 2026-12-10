
import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import "./PreparationTracker.css";

function PreparationTracker() {
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [dayNumber, setDayNumber] = useState("1");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    initialize();
  }, []);

  async function initialize() {
    try {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in again.");

      setUserId(user.id);

      const { data, error: taskError } = await supabase
        .from("preparation_tasks")
        .select("*")
        .eq("student_id", user.id)
        .order("day_number", { ascending: true })
        .order("created_at", { ascending: true });

      if (taskError) throw taskError;

      setTasks(data || []);
    } catch (err) {
      setError(err.message || "Unable to load preparation tasks.");
    } finally {
      setLoading(false);
    }
  }

  const completedTasks = tasks.filter(
    (task) => task.is_completed
  ).length;

  const totalTasks = tasks.length;

  const progress = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  async function addTask(event) {
    event.preventDefault();

    if (!newTask.trim() || !userId) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const { data, error: insertError } = await supabase
        .from("preparation_tasks")
        .insert({
          student_id: userId,
          task_title: newTask.trim(),
          day_number: Number(dayNumber),
          source: "manual"
        })
        .select()
        .single();

      if (insertError) throw insertError;

      setTasks((previous) => [...previous, data].sort(
        (a, b) => a.day_number - b.day_number
      ));

      setNewTask("");
      setMessage("Preparation task added successfully.");
    } catch (err) {
      setError(err.message || "Unable to add task.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleTask(task) {
    try {
      setError("");

      const completed = !task.is_completed;

      const { error: updateError } = await supabase
        .from("preparation_tasks")
        .update({
          is_completed: completed,
          completed_at: completed ? new Date().toISOString() : null
        })
        .eq("id", task.id)
        .eq("student_id", userId);

      if (updateError) throw updateError;

      setTasks((previous) =>
        previous.map((item) =>
          item.id === task.id
            ? {
                ...item,
                is_completed: completed,
                completed_at: completed
                  ? new Date().toISOString()
                  : null
              }
            : item
        )
      );
    } catch (err) {
      setError(err.message || "Unable to update task.");
    }
  }

  async function deleteTask(taskId) {
    try {
      setError("");

      const { error: deleteError } = await supabase
        .from("preparation_tasks")
        .delete()
        .eq("id", taskId)
        .eq("student_id", userId);

      if (deleteError) throw deleteError;

      setTasks((previous) =>
        previous.filter((task) => task.id !== taskId)
      );

      setMessage("Task deleted.");
    } catch (err) {
      setError(err.message || "Unable to delete task.");
    }
  }

  function extractPlanItems(plan) {
    if (Array.isArray(plan)) {
      return plan.map((item) => {
        if (typeof item === "string") return item;

        return (
          item.task ||
          item.title ||
          item.topic ||
          item.description ||
          ""
        );
      }).filter(Boolean);
    }

    if (typeof plan === "string") {
      return plan
        .split(/\n/)
        .map((item) =>
          item.replace(/^[-•\d.)\s]+/, "").trim()
        )
        .filter(Boolean);
    }

    return [];
  }

  async function importAIPlan() {
    try {
      setImporting(true);
      setError("");
      setMessage("");

      const { data: interviews, error: interviewError } =
        await supabase
          .from("interviews")
          .select("evaluation, created_at")
          .eq("student_id", userId)
          .eq("status", "completed")
          .order("created_at", { ascending: false })
          .limit(1);

      if (interviewError) throw interviewError;

      const evaluation = interviews?.[0]?.evaluation;

      if (!evaluation) {
        throw new Error(
          "No AI evaluation found. Complete and evaluate a mock interview first."
        );
      }

      const plan = extractPlanItems(evaluation.practice_plan);

      if (!plan.length) {
        throw new Error(
          "The latest AI evaluation does not contain a practice plan."
        );
      }

      const existingTitles = new Set(
        tasks.map((task) => task.task_title.trim().toLowerCase())
      );

      const newItems = plan
        .filter(
          (title) =>
            !existingTitles.has(title.trim().toLowerCase())
        )
        .map((title, index) => ({
          student_id: userId,
          task_title: title,
          day_number: index + 1,
          source: "ai"
        }));

      if (!newItems.length) {
        setMessage("Your AI practice plan is already imported.");
        return;
      }

      const { data, error: insertError } = await supabase
        .from("preparation_tasks")
        .insert(newItems)
        .select();

      if (insertError) throw insertError;

      setTasks((previous) =>
        [...previous, ...(data || [])].sort(
          (a, b) => a.day_number - b.day_number
        )
      );

      setMessage(`${data.length} AI practice tasks imported.`);
    } catch (err) {
      setError(err.message || "Unable to import AI practice plan.");
    } finally {
      setImporting(false);
    }
  }

  const groupedTasks = tasks.reduce((groups, task) => {
    const day = task.day_number;

    if (!groups[day]) groups[day] = [];
    groups[day].push(task);

    return groups;
  }, {});

  if (loading) {
    return (
      <div className="prep-page">
        <p className="prep-loading">Loading your preparation plan...</p>
      </div>
    );
  }

  return (
    <div className="prep-page">
      <header className="prep-header">
        <div>
          <span className="prep-eyebrow">YOUR LEARNING JOURNEY</span>
          <h1>Preparation Tracker</h1>
          <p>
            Organize your placement preparation and track your daily progress.
          </p>
        </div>

        <button
          className="prep-import-button"
          onClick={importAIPlan}
          disabled={importing}
        >
          {importing ? "Importing..." : "Import AI Practice Plan"}
        </button>
      </header>

      {message && (
        <div className="prep-message">{message}</div>
      )}

      {error && (
        <div className="prep-error">{error}</div>
      )}

      <section className="prep-progress-card">
        <div className="prep-progress-top">
          <div>
            <span>OVERALL COMPLETION</span>
            <h2>{progress}%</h2>
            <p>
              {completedTasks} of {totalTasks} tasks completed
            </p>
          </div>

          <div className="prep-progress-icon">🎯</div>
        </div>

        <div className="prep-progress-track">
          <div
            className="prep-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      </section>

      <section className="prep-add-card">
        <h2>Add Preparation Task</h2>

        <form onSubmit={addTask} className="prep-add-form">
          <input
            value={newTask}
            onChange={(event) => setNewTask(event.target.value)}
            placeholder="Example: Practice Java arrays"
            required
          />

          <select
            value={dayNumber}
            onChange={(event) => setDayNumber(event.target.value)}
          >
            {Array.from({ length: 30 }, (_, index) => (
              <option key={index + 1} value={index + 1}>
                Day {index + 1}
              </option>
            ))}
          </select>

          <button disabled={saving}>
            {saving ? "Adding..." : "Add Task"}
          </button>
        </form>
      </section>

      <section className="prep-task-section">
        <div className="prep-section-heading">
          <div>
            <h2>Your Daily Plan</h2>
            <p>Mark each task when you finish it.</p>
          </div>
          <span>{totalTasks} Tasks</span>
        </div>

        {totalTasks === 0 ? (
          <div className="prep-empty">
            <h3>Your preparation plan is empty</h3>
            <p>
              Add your own tasks or import the latest AI-generated practice
              plan from Interview Analytics.
            </p>
          </div>
        ) : (
          Object.entries(groupedTasks)
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([day, dayTasks]) => (
              <div className="prep-day-card" key={day}>
                <h3>Day {day}</h3>

                {dayTasks.map((task) => (
                  <div
                    className={`prep-task ${
                      task.is_completed ? "completed" : ""
                    }`}
                    key={task.id}
                  >
                    <label>
                      <input
                        type="checkbox"
                        checked={task.is_completed}
                        onChange={() => toggleTask(task)}
                      />

                      <span>{task.task_title}</span>
                    </label>

                    <div className="prep-task-actions">
                      <small>
                        {task.source === "ai" ? "AI Plan" : "Personal"}
                      </small>

                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        aria-label="Delete task"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))
        )}
      </section>
    </div>
  );
}

export default PreparationTracker;
