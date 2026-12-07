
import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import {
  registerUser,
  loginUser,
  logoutUser,
  getProfile
} from "./lib/auth";

import {
  LayoutDashboard,
  BriefcaseBusiness,
  FileText,
  Mic,
  LogOut,
  Sparkles,
  GraduationCap,
  Menu,
  X
} from "lucide-react";

const API =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function App() {
  const [mode, setMode] = useState("login");
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);

  const [active, setActive] = useState("Overview");
  const [drives, setDrives] = useState([]);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  // Resume analyzer states
  const [resumeText, setResumeText] = useState("");
  const [jobText, setJobText] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [uploadedFileName, setUploadedFileName] = useState("");

  // Placement predictor state
  const [prediction, setPrediction] = useState(null);

  // Authentication session
  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const current = data.session?.user;

      if (current) {
        loadUser(current);
      }
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          loadUser(session.user);
        } else {
          setUser(null);
          setProfile(null);
        }
      });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadUser(current) {
    setUser(current);

    try {
      setProfile(await getProfile(current.id));
    } catch {
      setProfile({
        full_name:
          current.user_metadata?.full_name || current.email,
        role: "student"
      });
    }
  }

  // Login and registration
  async function submitAuth(e) {
    e.preventDefault();

    setLoading(true);
    setNotice("");

    try {
      if (mode === "signup") {
        const result = await registerUser(
          form.name,
          form.email,
          form.password
        );

        setNotice(
          result.session
            ? "Account created. You are signed in."
            : "Account created. Check your email to confirm your account."
        );
      } else {
        await loginUser(form.email, form.password);
        setNotice("Signed in successfully.");
      }
    } catch (err) {
      setNotice(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Load placement drives
  async function loadDrives() {
    if (!supabase) {
      setDrives([]);
      return;
    }

    const { data, error } = await supabase
      .from("drives")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setNotice(error.message);
    } else {
      setDrives(data || []);
    }
  }

  useEffect(() => {
    if (user) loadDrives();
  }, [user]);

  // Apply for placement drive
  async function apply(driveId) {
    if (!user) return;

    const { error } = await supabase
      .from("applications")
      .insert({
        student_id: user.id,
        drive_id: driveId
      });

    setNotice(
      error ? error.message : "Application submitted."
    );
  }

  // Upload and extract PDF resume
  async function handleResumeUpload(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setNotice("Please select a PDF file.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setNotice("PDF size must be below 5 MB.");
      e.target.value = "";
      return;
    }

    setUploadingResume(true);
    setNotice("");

    try {
      const formData = new FormData();

      formData.append("file", file);

      const response = await fetch(
        `${API}/api/resume/upload`,
        {
          method: "POST",
          body: formData
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.detail || "Resume upload failed."
        );
      }

      if (!result.extracted_text?.trim()) {
        throw new Error(
          "No readable text was found in this PDF."
        );
      }

      setResumeText(result.extracted_text);
      setUploadedFileName(result.filename || file.name);
      setAnalysis(null);

      setNotice(
        "Resume uploaded and text extracted successfully!"
      );
    } catch (err) {
      console.error("Resume upload error:", err);
      setNotice(err.message || "Unable to upload resume.");
    } finally {
      setUploadingResume(false);
      e.target.value = "";
    }
  }

  // Analyze resume against job description
  async function analyzeResume(e) {
    e.preventDefault();

    setLoading(true);
    setAnalysis(null);
    setNotice("");

    try {
      const res = await fetch(
        `${API}/api/ml/resume-match`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            resume_text: resumeText,
            job_description: jobText
          })
        }
      );

      const json = await res.json();

      if (!res.ok) {
        throw new Error(
          json.detail || "Resume analysis failed."
        );
      }

      setAnalysis(json);
    } catch (err) {
      setNotice(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Placement prediction
  async function predictPlacement(e) {
    e.preventDefault();

    setLoading(true);
    setPrediction(null);

    const fd = new FormData(e.currentTarget);

    try {
      const payload = {
        cgpa: Number(fd.get("cgpa")),
        aptitude_score: Number(fd.get("aptitude")),
        coding_score: Number(fd.get("coding")),
        projects: Number(fd.get("projects")),
        internships: Number(fd.get("internships"))
      };

      const res = await fetch(
        `${API}/api/ml/placement-predict`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      const json = await res.json();

      if (!res.ok) {
        throw new Error(
          json.detail || "Prediction failed."
        );
      }

      setPrediction(json);
    } catch (err) {
      setNotice(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Sign out
  async function signOut() {
    try {
      await logoutUser();
      setNotice("Signed out.");
    } catch (err) {
      setNotice(err.message);
    }
  }

  // Login screen
  if (!user) {
    return (
      <div className="auth-shell">
        <div className="auth-card">

          <div className="brand">
            <div className="brand-icon">
              <GraduationCap />
            </div>

            <span>
              PlacePrep<span className="accent"> AI</span>
            </span>
          </div>

          <div className="eyebrow">
            YOUR CAREER, INTELLIGENTLY PREPARED
          </div>

          <h1>
            {mode === "signup"
              ? "Create your account"
              : "Welcome back"}
          </h1>

          <p className="muted">
            A smarter workspace for placement preparation.
          </p>

          <form
            onSubmit={submitAuth}
            className="form-stack"
          >
            {mode === "signup" && (
              <label>
                Full name

                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value
                    })
                  }
                  placeholder="Your full name"
                />
              </label>
            )}

            <label>
              Email address

              <input
                required
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm({
                    ...form,
                    email: e.target.value
                  })
                }
                placeholder="you@example.com"
              />
            </label>

            <label>
              Password

              <input
                required
                minLength="6"
                type="password"
                value={form.password}
                onChange={(e) =>
                  setForm({
                    ...form,
                    password: e.target.value
                  })
                }
                placeholder="At least 6 characters"
              />
            </label>

            <button
              className="primary full"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : mode === "signup"
                ? "Create account"
                : "Sign in"}
            </button>
          </form>

          {notice && (
            <div className="notice">{notice}</div>
          )}

          <p className="switch">
            {mode === "signup"
              ? "Already have an account?"
              : "New to PlacePrep AI?"}

            {" "}

            <button
              className="text-button"
              onClick={() => {
                setMode(
                  mode === "signup" ? "login" : "signup"
                );
                setNotice("");
              }}
            >
              {mode === "signup"
                ? "Sign in"
                : "Create account"}
            </button>
          </p>

          <p className="tiny">
            Public registration creates student accounts.
            Coordinator access is assigned by an administrator.
          </p>

        </div>
      </div>
    );
  }

  // Navigation
  const nav = [
    ["Overview", LayoutDashboard],
    ["Placement Drives", BriefcaseBusiness],
    ["Resume Analyzer", FileText],
    ["Placement Predictor", Sparkles],
    ["Mock Interview", Mic]
  ];

  return (
    <div className="app-shell">

      {/* Sidebar */}
      <aside
        className={`sidebar ${mobileMenu ? "show" : ""}`}
      >
        <div className="brand">

          <div className="brand-icon">
            <GraduationCap />
          </div>

          <span>
            PlacePrep<span className="accent"> AI</span>
          </span>

          <button
            className="close-menu"
            onClick={() => setMobileMenu(false)}
          >
            <X />
          </button>

        </div>

        <div className="nav-label">
          WORKSPACE
        </div>

        {nav.map(([label, Icon]) => (
          <button
            key={label}
            className={`nav-item ${
              active === label ? "selected" : ""
            }`}
            onClick={() => {
              setActive(label);
              setMobileMenu(false);

              if (label === "Placement Drives") {
                loadDrives();
              }
            }}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}

        <div className="sidebar-bottom">

          <div className="profile-mini">

            <div className="avatar">
              {(profile?.full_name || "S")
                .slice(0, 1)
                .toUpperCase()}
            </div>

            <div>
              <strong>
                {profile?.full_name || user.email}
              </strong>

              <small>
                {profile?.role || "student"}
              </small>
            </div>

          </div>

          <button
            className="nav-item"
            onClick={signOut}
          >
            <LogOut size={18} />
            Sign out
          </button>

        </div>
      </aside>

      {/* Main content */}
      <main className="main">

        <header className="topbar">

          <button
            className="menu-button"
            onClick={() => setMobileMenu(true)}
          >
            <Menu />
          </button>

          <div>
            <div className="eyebrow">
              PLACEPREP AI / STUDENT WORKSPACE
            </div>

            <h2>{active}</h2>
          </div>

          <div className="top-user">
            ● <span>Workspace active</span>
          </div>

        </header>

        {notice && (
          <div
            className="notice dismiss"
            onClick={() => setNotice("")}
          >
            {notice} <span>×</span>
          </div>
        )}

        {/* Overview */}
        {active === "Overview" && (
          <>
            <section className="welcome panel">

              <div>
                <div className="eyebrow">
                  YOUR NEXT OPPORTUNITY STARTS HERE
                </div>

                <h1>
                  Prepare with purpose,
                  <br />

                  <span className="gradient-text">
                    get placed with confidence.
                  </span>
                </h1>

                <p className="muted">
                  Track opportunities, understand your
                  skill gaps and practice for interviews
                  in one place.
                </p>

                <button
                  className="primary"
                  onClick={() =>
                    setActive("Placement Drives")
                  }
                >
                  Explore placement drives
                </button>
              </div>

              <div className="orb">
                <Sparkles size={52} />
                <span>AI POWERED</span>
              </div>

            </section>

            <div className="section-heading">
              <div>
                <h3>Your preparation workspace</h3>

                <p className="muted">
                  Tools to help you move closer to
                  your career goals.
                </p>
              </div>
            </div>

            <div className="feature-grid">

              {[
                [
                  "Placement Drives",
                  "Explore and track open opportunities",
                  "BriefcaseBusiness"
                ],
                [
                  "Resume Analyzer",
                  "Compare your resume with a job description",
                  "FileText"
                ],
                [
                  "Placement Predictor",
                  "Explore an experimental ML estimate",
                  "Sparkles"
                ],
                [
                  "Mock Interview",
                  "Connect your Vapi assistant when ready",
                  "Mic"
                ]
              ].map(([title, desc]) => (
                <button
                  className="feature-card"
                  key={title}
                  onClick={() => setActive(title)}
                >
                  <div className="feature-icon">
                    <Sparkles />
                  </div>

                  <h3>{title}</h3>
                  <p>{desc}</p>

                  <span>Open tool →</span>
                </button>
              ))}

            </div>
          </>
        )}

        {/* Placement Drives */}
        {active === "Placement Drives" && (
          <section className="panel content-panel">

            <div className="section-heading">
              <div>
                <h3>Available opportunities</h3>

                <p className="muted">
                  Placement drives posted by your coordinator.
                </p>
              </div>

              <button
                className="secondary"
                onClick={loadDrives}
              >
                Refresh
              </button>
            </div>

            {drives.length === 0 ? (
              <p className="empty">
                No drives found yet. Once your coordinator
                posts a drive, it will appear here.
              </p>
            ) : (
              drives.map((d) => (
                <div
                  className="drive-row"
                  key={d.id}
                >
                  <div>
                    <span className="tag">
                      {d.status}
                    </span>

                    <h3>{d.company_name}</h3>
                    <p>{d.job_role}</p>

                    <small>
                      {d.package || "Package not specified"}
                      {" · "}
                      Deadline:{" "}
                      {d.application_deadline || "Not specified"}
                    </small>
                  </div>

                  <button
                    className="primary"
                    onClick={() => apply(d.id)}
                  >
                    Apply
                  </button>
                </div>
              ))
            )}

          </section>
        )}

        {/* Resume Analyzer */}
        {active === "Resume Analyzer" && (
          <section className="panel content-panel">

            <h3>AI Resume Match Analyzer</h3>

            <p className="muted">
              Upload your resume as a PDF or paste your
              resume text. Compare it with a job description
              to understand your skill overlap.
            </p>

            {/* PDF Upload */}
            <div className="resume-upload">

              <label htmlFor="resume-pdf">
                <FileText size={20} />
                Upload Your Resume (PDF)
              </label>

              <input
                id="resume-pdf"
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleResumeUpload}
                disabled={uploadingResume}
              />

              {uploadingResume && (
                <p className="muted">
                  Extracting resume text. Please wait...
                </p>
              )}

              {uploadedFileName && (
                <p className="muted">
                  Uploaded successfully: {uploadedFileName}
                </p>
              )}

              <small>
                PDF only · Maximum file size: 5 MB
              </small>

            </div>

            {/* Resume and Job Description */}
            <form
              className="two-col"
              onSubmit={analyzeResume}
            >

              <label>
                Resume text

                <textarea
                  required
                  rows="10"
                  value={resumeText}
                  onChange={(e) => {
                    setResumeText(e.target.value);
                    setAnalysis(null);
                    setUploadedFileName("");
                  }}
                  placeholder="Upload your PDF or paste your resume content here..."
                />
              </label>

              <label>
                Job description

                <textarea
                  required
                  rows="10"
                  value={jobText}
                  onChange={(e) => {
                    setJobText(e.target.value);
                    setAnalysis(null);
                  }}
                  placeholder="Paste the job description here..."
                />
              </label>

              <button
                className="primary"
                disabled={
                  loading ||
                  uploadingResume ||
                  !resumeText.trim() ||
                  !jobText.trim()
                }
              >
                {loading
                  ? "Analyzing..."
                  : "Analyze Resume Match"}
              </button>

            </form>

            {/* Analysis Results */}
            {analysis && (
              <div className="result">

                <h3>
                  Resume Similarity Score:{" "}
                  {analysis.match_score}%
                </h3>

                <p>
                  Matched skills:
                  {" "}
                  {(analysis.matched_skills || []).join(", ")
                    || "None detected"}
                </p>

                <p>
                  Missing skills:
                  {" "}
                  {(analysis.missing_skills || []).join(", ")
                    || "None detected"}
                </p>

                {analysis.recommendation && (
                  <p>
                    Recommendation:{" "}
                    {analysis.recommendation}
                  </p>
                )}

              </div>
            )}

          </section>
        )}

        {/* Placement Predictor */}
        {active === "Placement Predictor" && (
          <section className="panel content-panel">

            <h3>Experimental Placement Estimate</h3>

            <p className="muted">
              This demo model uses academic and preparation
              features. It is not a hiring decision or a guarantee.
            </p>

            <form
              className="predict-form"
              onSubmit={predictPlacement}
            >

              {[
                ["cgpa", "CGPA (0–10)", "7.5"],
                ["aptitude", "Aptitude score (0–100)", "70"],
                ["coding", "Coding score (0–100)", "65"],
                ["projects", "Number of projects", "2"],
                ["internships", "Number of internships", "1"]
              ].map(([n, l, v]) => (
                <label key={n}>
                  {l}

                  <input
                    name={n}
                    type="number"
                    min="0"
                    max={n === "cgpa" ? 10 : 100}
                    step="any"
                    defaultValue={v}
                    required
                  />
                </label>
              ))}

              <button
                className="primary"
                disabled={loading}
              >
                {loading ? "Predicting..." : "Estimate"}
              </button>

            </form>

            {prediction && (
              <div className="result">

                <h3>
                  Model estimate: {prediction.prediction}
                </h3>

                <p>
                  Estimated probability:{" "}
                  {prediction.probability}%
                </p>

                <small>{prediction.warning}</small>

              </div>
            )}

          </section>
        )}

        {/* Mock Interview */}
        {active === "Mock Interview" && (
          <section className="panel content-panel">

            <div className="feature-icon">
              <Mic />
            </div>

            <h3>AI Voice Mock Interview</h3>

            <p className="muted">
              Your Vapi assistant can be connected here
              using your own Vapi public key and assistant ID.
            </p>

            <div className="result">
              <strong>Vapi setup pending</strong>

              <p>
                See <code>docs/VAPI_SETUP.md</code>.
                This project does not include API credentials.
              </p>
            </div>

          </section>
        )}

      </main>
    </div>
  );
}

export default App;
