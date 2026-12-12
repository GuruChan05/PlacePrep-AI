import InterviewAnalytics from "./InterviewAnalytics";
import VoiceInterview from "./VoiceInterview";
import { useEffect, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

import { supabase } from "./lib/supabase";
import PreparationTracker from "./PreparationTracker";
import AptitudePreparation from "./AptitudePreparation";
import DSACodingPractice from "./DSACodingPractice";
import Notifications from "./Notifications";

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
  X,
  Users,
  UserRound,
  ClipboardList,
  BarChart3,
  Target,
  Code2,
  Bell
} from "lucide-react";

const API = (
  import.meta.env.VITE_API_URL ||
  "https://placeprep-ai-rfps.onrender.com"
).replace(/\/+$/, "");

function formatApiError(detail) {
  if (detail == null) return "The server returned an unknown error.";

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === "string") return item;

        if (item && typeof item === "object") {
          const location = Array.isArray(item.loc)
            ? item.loc.join(" → ")
            : "";

          const message =
            item.msg || item.message || JSON.stringify(item);

          return location ? `${location}: ${message}` : message;
        }

        return String(item);
      })
      .join("; ");
  }

  if (typeof detail === "object") {
    if (detail.message) return formatApiError(detail.message);
    if (detail.detail) return formatApiError(detail.detail);
    if (detail.error) return formatApiError(detail.error);

    try {
      return JSON.stringify(detail);
    } catch {
      return "The server returned an unreadable error object.";
    }
  }

  return String(detail);
}

const emptyForm = {
  name: "",
  email: "",
  password: "",
  roll_number: "",
  degree: "B.E.",
  department: "",
  batch: "",
  year_of_study: "3"
};

function App() {
  const [mode, setMode] = useState("login");
  const [authRole, setAuthRole] = useState("student");

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const [active, setActive] = useState("Overview");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [form, setForm] = useState(emptyForm);

  const [drives, setDrives] = useState([]);
  const [applications, setApplications] = useState([]);
  const [students, setStudents] = useState([]);

  const [driveForm, setDriveForm] = useState({
    company_name: "",
    job_role: "",
    description: "",
    eligibility: "",
    package: "",
    application_deadline: "",
    application_form_url: ""
  });

  const [resumeText, setResumeText] = useState("");
  const [jobText, setJobText] = useState("");
  const [selectedResumeFile, setSelectedResumeFile] = useState("");
  const [resumeFileLoading, setResumeFileLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [prediction, setPrediction] = useState(null);

  // AUTH SESSION

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        setNotice(error.message);
        return;
      }

      if (mounted && data.session?.user) {
        await loadUser(data.session.user);
      }
    }

    checkSession();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        void loadUser(session.user);
      } else {
        setUser(null);
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function loadUser(current) {
    setUser(current);

    try {
      const savedProfile = await getProfile(current.id);
      setProfile(savedProfile);
    } catch (error) {
      setProfile(null);
      setNotice(
        "Your account exists, but your student profile could not be loaded. Check the Supabase profiles table."
      );
    }
  }

  // LOGIN AND REGISTRATION

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  async function submitAuth(event) {
    event.preventDefault();

    setLoading(true);
    setNotice("");

    try {
      if (mode === "signup") {
        if (authRole !== "student") {
          throw new Error(
            "Staff accounts must be created or authorized by an administrator."
          );
        }

        const studentDetails = {
          roll_number: form.roll_number,
          degree: form.degree,
          department: form.department,
          batch: form.batch,
          year_of_study: form.year_of_study
        };

        const result = await registerUser(
          form.name,
          form.email,
          form.password,
          studentDetails
        );

        if (result.session) {
          setNotice("Student account created successfully.");
        } else {
          setNotice(
            "Account created. Check your email if confirmation is enabled."
          );
        }
      } else {
        const result = await loginUser(
          form.email,
          form.password
        );

        const loggedInUser = result.user;

        if (!loggedInUser) {
          throw new Error("Login failed. Please try again.");
        }

        const savedProfile = await getProfile(loggedInUser.id);

        const actualRole =
          savedProfile.role === "coordinator"
            ? "staff"
            : "student";

        if (actualRole !== authRole) {
          await logoutUser();

          throw new Error(
            authRole === "staff"
              ? "This account does not have staff access. Contact your administrator."
              : "This is a staff account. Select Staff Login."
          );
        }

        setProfile(savedProfile);
        setUser(loggedInUser);
        setActive("Overview");
        setNotice("Welcome to PlacePrep AI.");
      }
    } catch (error) {
      setNotice(error.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    try {
      await logoutUser();

      setUser(null);
      setProfile(null);
      setActive("Overview");
      setNotice("Signed out successfully.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  // ROLE HELPERS

  const isStaff = profile?.role === "coordinator";

  // STAFF ANALYTICS CALCULATIONS

  const totalApplications = applications.length;

  const appliedApplications = applications.filter(
    (app) => (app.status || "applied").toLowerCase() === "applied"
  ).length;

  const selectedApplications = applications.filter(
    (app) => app.status?.toLowerCase() === "selected"
  ).length;

  const shortlistedApplications = applications.filter(
    (app) => app.status?.toLowerCase() === "shortlisted"
  ).length;

  const rejectedApplications = applications.filter(
    (app) => app.status?.toLowerCase() === "rejected"
  ).length;

  const placementSuccessRate =
    totalApplications > 0
      ? ((selectedApplications / totalApplications) * 100).toFixed(1)
      : "0.0";

  // DEPARTMENT-WISE STUDENT STATISTICS

  const departmentStats = students.reduce((stats, student) => {
    const department = student.department?.trim() || "Not specified";

    stats[department] = (stats[department] || 0) + 1;

    return stats;
  }, {});

  // APPLICATION STATUS STATISTICS

  const applicationStatusStats = [
    {
      label: "Applied",
      count: appliedApplications,
      color: "#64748b"
    },
    {
      label: "Shortlisted",
      count: shortlistedApplications,
      color: "#eab308"
    },
    {
      label: "Selected",
      count: selectedApplications,
      color: "#16a34a"
    },
    {
      label: "Rejected",
      count: rejectedApplications,
      color: "#ef4444"
    }
  ];

  // DRIVE-WISE APPLICATION STATISTICS

  const driveStats = drives
    .map((drive) => {
      const driveApplications = applications.filter(
        (application) => application.drive_id === drive.id
      );

      return {
        ...drive,
        applicationCount: driveApplications.length,
        selectedCount: driveApplications.filter(
          (application) =>
            application.status?.toLowerCase() === "selected"
        ).length
      };
    })
    .sort((a, b) => b.applicationCount - a.applicationCount);

  // LOAD PLACEMENT DRIVES

  async function loadDrives() {
    const { data, error } = await supabase
      .from("drives")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setNotice(error.message);
      return;
    }

    setDrives(data || []);
  }

  // LOAD STAFF DATA

  async function loadStaffData() {
    if (!isStaff) return;

    const [
      applicationResult,
      studentResult,
      driveResult
    ] = await Promise.all([
      supabase
        .from("applications")
        .select("*")
        .order("created_at", { ascending: false }),

      supabase
        .from("profiles")
        .select(`
          id,
          full_name,
          email,
          role,
          roll_number,
          department,
          degree,
          batch,
          year_of_study
        `)
        .eq("role", "student")
        .order("full_name"),

      supabase
        .from("drives")
        .select("*")
        .order("created_at", { ascending: false })
    ]);

    if (applicationResult.error) {
      setNotice(applicationResult.error.message);
    } else {
      setApplications(applicationResult.data || []);
    }

    if (studentResult.error) {
      setNotice(studentResult.error.message);
    } else {
      setStudents(studentResult.data || []);
    }

    if (driveResult.error) {
      setNotice(driveResult.error.message);
    } else {
      setDrives(driveResult.data || []);
    }
  }

  useEffect(() => {
    if (!user || !profile) return;

    loadDrives();

    if (profile.role === "coordinator") {
      loadStaffData();
    }
  }, [user, profile]);

  // STUDENT APPLICATION

  async function apply(driveId) {
    if (!user || isStaff) return;

    const { data: existing, error: checkError } =
      await supabase
        .from("applications")
        .select("id")
        .eq("student_id", user.id)
        .eq("drive_id", driveId)
        .maybeSingle();

    if (checkError) {
      setNotice(checkError.message);
      return;
    }

    if (existing) {
      setNotice("You have already applied for this drive.");
      return;
    }

    const { error } = await supabase
      .from("applications")
      .insert({
        student_id: user.id,
        drive_id: driveId,
        status: "applied"
      });

    if (error) {
      setNotice(error.message);
    } else {
      setNotice("Your application was submitted successfully.");
    }
  }

  // STAFF: CREATE PLACEMENT DRIVE

  async function createDrive(event) {
    event.preventDefault();

    if (!isStaff) {
      setNotice("You are not authorized to create placement drives.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from("drives")
        .insert({
          company_name: driveForm.company_name.trim(),
          job_role: driveForm.job_role.trim(),
          description: driveForm.description,
          eligibility: driveForm.eligibility,
          package: driveForm.package,
          application_deadline:
            driveForm.application_deadline || null,
          application_form_url: driveForm.application_form_url.trim(),
          status: "open",
          created_by: user.id
        });

      if (error) throw error;

      setDriveForm({
        company_name: "",
        job_role: "",
        description: "",
        eligibility: "",
        package: "",
        application_deadline: "",
        application_form_url: ""
      });

      setNotice("Placement drive published successfully.");

      await loadDrives();
    } catch (error) {
      setNotice(error.message);
    } finally {
      setLoading(false);
    }
  }

  // STAFF: UPDATE APPLICATION STATUS

  async function updateApplicationStatus(applicationId, status) {
    if (!isStaff) return;

    const { error } = await supabase
      .from("applications")
      .update({ status })
      .eq("id", applicationId);

    if (error) {
      setNotice(error.message);
      return;
    }

    setApplications((previous) =>
      previous.map((application) =>
        application.id === applicationId
          ? { ...application, status }
          : application
      )
    );

    setNotice("Application status updated.");
  }

  // RESUME ANALYZER

  async function handleResumePdfUpload(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setNotice("");
    setAnalysis(null);

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setNotice("Please upload a PDF file.");
      event.target.value = "";
      return;
    }

    const maxFileSize = 10 * 1024 * 1024;

    if (file.size > maxFileSize) {
      setNotice(
        "The PDF is too large. Please upload a file smaller than 10 MB."
      );
      event.target.value = "";
      return;
    }

    setResumeFileLoading(true);
    setSelectedResumeFile("");

    try {
      const arrayBuffer = await file.arrayBuffer();

      const pdf = await pdfjsLib.getDocument({
        data: arrayBuffer
      }).promise;

      const pageTexts = [];

      for (
        let pageNumber = 1;
        pageNumber <= pdf.numPages;
        pageNumber += 1
      ) {
        const page = await pdf.getPage(pageNumber);
        const textContent = await page.getTextContent();

        let pageText = "";
        let previousY = null;

        for (const item of textContent.items) {
          if (!("str" in item) || !item.str.trim()) continue;

          const currentY = item.transform?.[5];

          if (
            previousY !== null &&
            currentY !== undefined &&
            Math.abs(previousY - currentY) > 2
          ) {
            pageText += "\n";
          } else if (
            pageText &&
            !pageText.endsWith("\n")
          ) {
            pageText += " ";
          }

          pageText += item.str;
          previousY = currentY ?? previousY;
        }

        pageTexts.push(pageText);
      }

      const extractedText = pageTexts.join("\n").trim();

      if (!extractedText) {
        throw new Error(
          "No readable text was found in this PDF. Please use a text-based PDF or paste your resume manually."
        );
      }

      setResumeText(extractedText);
      setSelectedResumeFile(file.name);

      setNotice(
        "Resume PDF uploaded and text extracted successfully."
      );
    } catch (error) {
      setNotice(
        error?.message ||
        "Unable to read this PDF. Please try another PDF file."
      );

      setSelectedResumeFile("");
    } finally {
      setResumeFileLoading(false);
      event.target.value = "";
    }
  }

  async function analyzeResume(event) {
    event.preventDefault();
    setNotice("");

    if (!resumeText.trim() || !jobText.trim()) {
      setNotice(
        "Please provide both resume content and the job description."
      );
      return;
    }

    setLoading(true);
    setAnalysis(null);

    try {
      console.log("ACTUAL RESUME TEXT SENT TO API:");
      console.log(resumeText);

      const response = await fetch(
        `${API}/api/ml/resume-match`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            resume_text: resumeText.trim(),
            job_description: jobText.trim()
          })
        }
      );

      const responseText = await response.text();

      let result = {};

      if (responseText) {
        try {
          result = JSON.parse(responseText);
        } catch {
          result = { detail: responseText };
        }
      }

      console.log("Resume API status:", response.status);
      console.log("Resume API response:", result);

      if (!response.ok) {
        const detail =
          result.detail || result.message || result.error || result;

        throw new Error(
          formatApiError(detail) ||
          `Resume analysis failed (HTTP ${response.status}).`
        );
      }

      if (!result || typeof result !== "object") {
        throw new Error(
          "The backend returned an unexpected response."
        );
      }

      setAnalysis(result);
    } catch (error) {
      console.error("Resume analysis error:", error);

      setNotice(
        formatApiError(error?.message || error) ||
        "Unable to analyze the resume. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // PLACEMENT PREDICTOR

  async function predictPlacement(event) {
    event.preventDefault();

    setLoading(true);
    setPrediction(null);

    const data = new FormData(event.currentTarget);

    try {
      const payload = {
        cgpa: Number(data.get("cgpa")),
        aptitude_score: Number(data.get("aptitude")),
        coding_score: Number(data.get("coding")),
        projects: Number(data.get("projects")),
        internships: Number(data.get("internships"))
      };

      const response = await fetch(
        `${API}/api/ml/placement-predict`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Placement prediction failed."
        );
      }

      setPrediction(result);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setLoading(false);
    }
  }

  // STUDENT AUTH SCREEN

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
              ? "Create your student account"
              : "Welcome back"}
          </h1>

          <p className="muted">
            A smarter workspace for placement preparation.
          </p>

          <div className="role-selector">
            <button
              type="button"
              className={
                authRole === "student"
                  ? "role-option active"
                  : "role-option"
              }
              onClick={() => {
                setAuthRole("student");
                setNotice("");
              }}
            >
              <GraduationCap size={20} />
              Student
            </button>

            <button
              type="button"
              className={
                authRole === "staff"
                  ? "role-option active"
                  : "role-option"
              }
              onClick={() => {
                setAuthRole("staff");
                setMode("login");
                setNotice("");
              }}
            >
              <BriefcaseBusiness size={20} />
              Staff
            </button>
          </div>

          <form onSubmit={submitAuth} className="form-stack">
            {mode === "signup" && authRole === "student" && (
              <>
                <label>
                  Full name
                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      updateForm("name", event.target.value)
                    }
                    placeholder="Enter your full name"
                  />
                </label>

                <label>
                  Roll number
                  <input
                    required
                    value={form.roll_number}
                    onChange={(event) =>
                      updateForm("roll_number", event.target.value)
                    }
                    placeholder="Example: 22CS001"
                  />
                </label>

                <div className="field-grid">
                  <label>
                    Degree
                    <select
                      required
                      value={form.degree}
                      onChange={(event) =>
                        updateForm("degree", event.target.value)
                      }
                    >
                      <option value="B.E.">B.E.</option>
                      <option value="B.Tech">B.Tech</option>
                      <option value="B.Sc">B.Sc</option>
                      <option value="BCA">BCA</option>
                      <option value="M.E.">M.E.</option>
                      <option value="M.Tech">M.Tech</option>
                      <option value="MCA">MCA</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>

                  <label>
                    Year of study
                    <select
                      required
                      value={form.year_of_study}
                      onChange={(event) =>
                        updateForm("year_of_study", event.target.value)
                      }
                    >
                      <option value="1">1st Year</option>
                      <option value="2">2nd Year</option>
                      <option value="3">3rd Year</option>
                      <option value="4">4th Year</option>
                      <option value="5">5th Year</option>
                    </select>
                  </label>
                </div>

                <label>
                  Department
                  <input
                    required
                    value={form.department}
                    onChange={(event) =>
                      updateForm("department", event.target.value)
                    }
                    placeholder="Example: Computer Science and Engineering"
                  />
                </label>

                <label>
                  Batch
                  <input
                    required
                    value={form.batch}
                    onChange={(event) =>
                      updateForm("batch", event.target.value)
                    }
                    placeholder="Example: 2024-2028"
                  />
                </label>
              </>
            )}

            <label>
              Email address
              <input
                required
                type="email"
                value={form.email}
                onChange={(event) =>
                  updateForm("email", event.target.value)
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
                onChange={(event) =>
                  updateForm("password", event.target.value)
                }
                placeholder="At least 6 characters"
              />
            </label>

            <button className="primary full" disabled={loading}>
              {loading
                ? "Please wait..."
                : mode === "signup"
                  ? "Create student account"
                  : authRole === "staff"
                    ? "Staff sign in"
                    : "Student sign in"}
            </button>
          </form>

          {notice && <div className="notice">{notice}</div>}

          {authRole === "student" && (
            <p className="switch">
              {mode === "signup"
                ? "Already have an account?"
                : "New to PlacePrep AI?"}

              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setMode(
                    mode === "signup" ? "login" : "signup"
                  );
                  setNotice("");
                }}
              >
                {mode === "signup" ? "Sign in" : "Create account"}
              </button>
            </p>
          )}

          {authRole === "staff" && (
            <p className="tiny">
              Staff access is provided by the placement administrator.
              Public student registration cannot create staff accounts.
            </p>
          )}
        </div>
      </div>
    );
  }

  // PROFILE LOADING

  if (!profile) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <h2>Loading your profile...</h2>

          <p className="muted">
            If this takes too long, check your Supabase profiles table.
          </p>

          <button className="secondary" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>
    );
  }

  // ROLE-BASED NAVIGATION

  const studentNav = [
    ["Overview", LayoutDashboard],
    ["Placement Drives", BriefcaseBusiness],
    ["Notifications", Bell],
    ["My Profile", UserRound],
    ["Resume Analyzer", FileText],
    ["Placement Predictor", Sparkles],
    ["Mock Interview", Mic],
    ["Interview Analytics", BarChart3],
    ["Preparation Tracker", Target],
    ["Aptitude Preparation", GraduationCap],
    ["DSA Coding Practice", Code2]
  ];

  const staffNav = [
    ["Overview", LayoutDashboard],
    ["Manage Drives", BriefcaseBusiness],
    ["Applications", ClipboardList],
    ["Students", Users]
  ];

  const nav = isStaff ? staffNav : studentNav;

  // MAIN DASHBOARD

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "show" : ""}`}>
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
          {isStaff ? "STAFF WORKSPACE" : "STUDENT WORKSPACE"}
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

              if (
                label === "Placement Drives" ||
                label === "Manage Drives"
              ) {
                loadDrives();
              }

              if (
                label === "Applications" ||
                label === "Students"
              ) {
                loadStaffData();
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
              {(profile.full_name || "U")
                .slice(0, 1)
                .toUpperCase()}
            </div>

            <div>
              <strong>{profile.full_name || user.email}</strong>
              <small>
                {isStaff ? "Staff / Coordinator" : "Student"}
              </small>
            </div>
          </div>

          <button className="nav-item" onClick={signOut}>
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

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
              PLACEPREP AI / {isStaff ? "STAFF" : "STUDENT"} WORKSPACE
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
            {notice}
            <span>×</span>
          </div>
        )}

        {/* OVERVIEW */}

        {active === "Overview" && (
          <>
            <section className="welcome panel">
              <div>
                <div className="eyebrow">
                  {isStaff
                    ? "PLACEMENT MANAGEMENT WORKSPACE"
                    : "YOUR NEXT OPPORTUNITY STARTS HERE"}
                </div>

                <h1>
                  {isStaff
                    ? "Manage placements,"
                    : "Prepare with purpose,"}
                  <br />

                  <span className="gradient-text">
                    {isStaff
                      ? "empower student careers."
                      : "get placed with confidence."}
                  </span>
                </h1>

                <p className="muted">
                  {isStaff
                    ? "Publish placement drives, monitor applications and support students."
                    : "Track opportunities, understand your skill gaps and practice for interviews in one place."}
                </p>

                <button
                  className="primary"
                  onClick={() =>
                    setActive(
                      isStaff ? "Manage Drives" : "Placement Drives"
                    )
                  }
                >
                  {isStaff
                    ? "Manage placement drives"
                    : "Explore placement drives"}
                </button>
              </div>

              <div className="orb">
                <Sparkles size={52} />
                <span>AI POWERED</span>
              </div>
            </section>

            {isStaff ? (
              <>
                {/* STAFF STATISTICS */}

                <div className="dashboard-stats">
                  <div className="panel stat-card">
                    <BriefcaseBusiness />
                    <span>Total drives</span>
                    <strong>{drives.length}</strong>
                  </div>

                  <div className="panel stat-card">
                    <ClipboardList />
                    <span>Total applications</span>
                    <strong>{totalApplications}</strong>
                  </div>

                  <div className="panel stat-card">
                    <Users />
                    <span>Registered students</span>
                    <strong>{students.length}</strong>
                  </div>

                  <div className="panel stat-card">
                    <GraduationCap />
                    <span>Selected applications</span>
                    <strong>{selectedApplications}</strong>
                  </div>

                  <div className="panel stat-card">
                    <Target />
                    <span>Shortlisted applications</span>
                    <strong>{shortlistedApplications}</strong>
                  </div>

                  <div className="panel stat-card">
                    <X />
                    <span>Rejected applications</span>
                    <strong>{rejectedApplications}</strong>
                  </div>

                  <div className="panel stat-card">
                    <BarChart3 />
                    <span>Placement success rate</span>
                    <strong>{placementSuccessRate}%</strong>
                  </div>
                </div>

                {/* ANALYTICS REFRESH */}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginTop: "20px"
                  }}
                >
                  <button
                    className="secondary"
                    onClick={loadStaffData}
                  >
                    Refresh Analytics
                  </button>
                </div>

                {/* APPLICATION STATUS AND DEPARTMENT ANALYTICS */}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: "20px",
                    marginTop: "20px"
                  }}
                >
                  {/* APPLICATION STATUS DISTRIBUTION */}

                  <section className="panel content-panel">
                    <h3>Application Status Distribution</h3>

                    <p className="muted">
                      Current status of applications recorded in PlacePrep AI.
                    </p>

                    {totalApplications === 0 ? (
                      <p className="empty">
                        No application data available yet.
                      </p>
                    ) : (
                      <div
                        style={{
                          display: "grid",
                          gap: "20px",
                          marginTop: "20px"
                        }}
                      >
                        {applicationStatusStats.map((item) => {
                          const percentage =
                            (item.count / totalApplications) * 100;

                          return (
                            <div key={item.label}>
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  gap: "10px",
                                  marginBottom: "8px"
                                }}
                              >
                                <strong>{item.label}</strong>

                                <span className="muted">
                                  {item.count} ({percentage.toFixed(1)}%)
                                </span>
                              </div>

                              <div
                                style={{
                                  height: "10px",
                                  background: "rgba(128,128,128,0.18)",
                                  borderRadius: "20px",
                                  overflow: "hidden"
                                }}
                              >
                                <div
                                  style={{
                                    width: `${percentage}%`,
                                    height: "100%",
                                    background: item.color,
                                    borderRadius: "20px",
                                    transition: "width 0.4s ease"
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* DEPARTMENT-WISE STUDENT DISTRIBUTION */}

                  <section className="panel content-panel">
                    <h3>Department-wise Student Distribution</h3>

                    <p className="muted">
                      Registered students grouped by department.
                    </p>

                    {Object.keys(departmentStats).length === 0 ? (
                      <p className="empty">
                        No student data available yet.
                      </p>
                    ) : (
                      <div
                        style={{
                          display: "grid",
                          gap: "20px",
                          marginTop: "20px"
                        }}
                      >
                        {Object.entries(departmentStats)
                          .sort((a, b) => b[1] - a[1])
                          .map(([department, count]) => {
                            const percentage =
                              students.length > 0
                                ? (count / students.length) * 100
                                : 0;

                            return (
                              <div key={department}>
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    gap: "10px",
                                    flexWrap: "wrap",
                                    marginBottom: "8px"
                                  }}
                                >
                                  <strong>{department}</strong>

                                  <span className="muted">
                                    {count} students (
                                    {percentage.toFixed(1)}%)
                                  </span>
                                </div>

                                <div
                                  style={{
                                    width: "100%",
                                    height: "10px",
                                    background: "rgba(128,128,128,0.18)",
                                    borderRadius: "20px",
                                    overflow: "hidden"
                                  }}
                                >
                                  <div
                                    style={{
                                      width: `${percentage}%`,
                                      height: "100%",
                                      background:
                                        "linear-gradient(90deg, #6366f1, #8b5cf6)",
                                      borderRadius: "20px",
                                      transition: "width 0.4s ease"
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </section>
                </div>

                {/* DRIVE-WISE APPLICATION ANALYTICS */}

                <section
                  className="panel content-panel"
                  style={{ marginTop: "20px" }}
                >
                  <h3>Drive-wise Application Analytics</h3>

                  <p className="muted">
                    Compare applications and selected candidates across published drives.
                  </p>

                  {driveStats.length === 0 ? (
                    <p className="empty">
                      No placement drives available yet.
                    </p>
                  ) : (
                    <div className="table-scroll">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Company</th>
                            <th>Job Role</th>
                            <th>Total Applications</th>
                            <th>Selected</th>
                            <th>Application Share</th>
                          </tr>
                        </thead>

                        <tbody>
                          {driveStats.map((drive) => {
                            const percentage =
                              totalApplications > 0
                                ? (drive.applicationCount /
                                    totalApplications) *
                                  100
                                : 0;

                            return (
                              <tr key={drive.id}>
                                <td>
                                  <strong>{drive.company_name}</strong>
                                </td>

                                <td>
                                  {drive.job_role || "Not specified"}
                                </td>

                                <td>{drive.applicationCount}</td>

                                <td>{drive.selectedCount}</td>

                                <td>
                                  <div style={{ minWidth: "100px" }}>
                                    <strong>
                                      {percentage.toFixed(1)}%
                                    </strong>

                                    <div
                                      style={{
                                        height: "7px",
                                        background:
                                          "rgba(128,128,128,0.18)",
                                        borderRadius: "20px",
                                        overflow: "hidden",
                                        marginTop: "6px"
                                      }}
                                    >
                                      <div
                                        style={{
                                          width: `${percentage}%`,
                                          height: "100%",
                                          background: "#6366f1",
                                          borderRadius: "20px"
                                        }}
                                      />
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            ) : (
              <div className="panel content-panel">
                <h3>Welcome, {profile.full_name}</h3>

                <p className="muted">
                  Your academic details are saved in your student profile.
                </p>

                <button
                  className="secondary"
                  onClick={() => setActive("My Profile")}
                >
                  View my profile
                </button>
              </div>
            )}
          </>
        )}

        {/* STUDENT PROFILE */}

        {active === "My Profile" && !isStaff && (
          <section className="panel content-panel">
            <div className="section-heading">
              <div>
                <h3>My student profile</h3>

                <p className="muted">
                  Your personal and academic information.
                </p>
              </div>

              <span className="tag">Student</span>
            </div>

            <div className="profile-grid">
              <div>
                <span>Full name</span>
                <strong>{profile.full_name || "Not provided"}</strong>
              </div>

              <div>
                <span>Roll number</span>
                <strong>{profile.roll_number || "Not provided"}</strong>
              </div>

              <div>
                <span>Email</span>
                <strong>{profile.email || user.email}</strong>
              </div>

              <div>
                <span>Degree</span>
                <strong>{profile.degree || "Not provided"}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{profile.department || "Not provided"}</strong>
              </div>

              <div>
                <span>Batch</span>
                <strong>{profile.batch || "Not provided"}</strong>
              </div>

              <div>
                <span>Year of study</span>
                <strong>
                  {profile.year_of_study
                    ? `${profile.year_of_study} Year`
                    : "Not provided"}
                </strong>
              </div>

              <div>
                <span>Account role</span>
                <strong>Student</strong>
              </div>
            </div>
          </section>
        )}

        {/* STUDENT PLACEMENT DRIVES */}

        {active === "Placement Drives" && !isStaff && (
          <section className="panel content-panel">
            <div className="section-heading">
              <div>
                <h3>Available placement opportunities</h3>

                <p className="muted">
                  Drives published by your placement coordinator.
                </p>
              </div>

              <button className="secondary" onClick={loadDrives}>
                Refresh
              </button>
            </div>

            {drives.length === 0 ? (
              <p className="empty">
                No placement drives found yet.
              </p>
            ) : (
              drives.map((drive) => (
                <div className="drive-row" key={drive.id}>
                  <div>
                    <span className="tag">{drive.status}</span>

                    <h3>{drive.company_name}</h3>

                    <p>{drive.job_role}</p>

                    <small>
                      {drive.package || "Package not specified"}
                      {" · "}
                      Deadline:{" "}
                      {drive.application_deadline || "Not specified"}
                    </small>

                    {drive.description && (
                      <p>{drive.description}</p>
                    )}
                  </div>

                  {drive.status === "open" &&
                  drive.application_form_url ? (
                    <a
                      className="primary"
                      href={drive.application_form_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Apply Now
                    </a>
                  ) : (
                    <button
                      className="secondary"
                      type="button"
                      disabled
                    >
                      {drive.status !== "open"
                        ? "Drive Closed"
                        : "Form Not Available"}
                    </button>
                  )}
                </div>
              ))
            )}
          </section>
        )}

        {/* STAFF: MANAGE DRIVES */}

        {active === "Manage Drives" && isStaff && (
          <section className="panel content-panel">
            <h3>Publish a placement drive</h3>

            <p className="muted">
              Add a company opportunity for students.
            </p>

            <form className="form-stack" onSubmit={createDrive}>
              <label>
                Company name
                <input
                  required
                  value={driveForm.company_name}
                  onChange={(event) =>
                    setDriveForm({
                      ...driveForm,
                      company_name: event.target.value
                    })
                  }
                  placeholder="Example: Infosys"
                />
              </label>

              <label>
                Job role
                <input
                  required
                  value={driveForm.job_role}
                  onChange={(event) =>
                    setDriveForm({
                      ...driveForm,
                      job_role: event.target.value
                    })
                  }
                  placeholder="Example: Software Engineer"
                />
              </label>

              <label>
                Job description
                <textarea
                  rows="4"
                  value={driveForm.description}
                  onChange={(event) =>
                    setDriveForm({
                      ...driveForm,
                      description: event.target.value
                    })
                  }
                  placeholder="Enter job description"
                />
              </label>

              <label>
                Eligibility criteria
                <textarea
                  rows="3"
                  value={driveForm.eligibility}
                  onChange={(event) =>
                    setDriveForm({
                      ...driveForm,
                      eligibility: event.target.value
                    })
                  }
                  placeholder="Example: CGPA 7.0 and above"
                />
              </label>

              <div className="field-grid">
                <label>
                  Package
                  <input
                    value={driveForm.package}
                    onChange={(event) =>
                      setDriveForm({
                        ...driveForm,
                        package: event.target.value
                      })
                    }
                    placeholder="Example: 6 LPA"
                  />
                </label>

                <label>
                  Google Form Application Link
                  <input
                    required
                    type="url"
                    value={driveForm.application_form_url}
                    onChange={(event) =>
                      setDriveForm({
                        ...driveForm,
                        application_form_url: event.target.value
                      })
                    }
                    placeholder="https://docs.google.com/forms/d/e/..."
                  />

                  <small>
                    Paste the company's Google Form link. Its responses
                    should be connected to a Google Sheet.
                  </small>
                </label>

                <label>
                  Application deadline
                  <input
                    type="date"
                    value={driveForm.application_deadline}
                    onChange={(event) =>
                      setDriveForm({
                        ...driveForm,
                        application_deadline: event.target.value
                      })
                    }
                  />
                </label>
              </div>

              <button className="primary" disabled={loading}>
                {loading ? "Publishing..." : "Publish drive"}
              </button>
            </form>

            <div className="section-heading">
              <h3>Published drives</h3>

              <button className="secondary" onClick={loadDrives}>
                Refresh
              </button>
            </div>

            {drives.map((drive) => (
              <div className="drive-row" key={drive.id}>
                <div>
                  <span className="tag">{drive.status}</span>

                  <h3>{drive.company_name}</h3>

                  <p>{drive.job_role}</p>

                  <small>
                    {drive.application_form_url
                      ? "Google Form linked"
                      : "No application form linked"}
                  </small>

                  {drive.application_form_url && (
                    <p>
                      <a
                        href={drive.application_form_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open application form
                      </a>
                    </p>
                  )}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* STAFF: APPLICATIONS */}

        {active === "Applications" && isStaff && (
          <section className="panel content-panel">
            <div className="section-heading">
              <div>
                <h3>Student applications</h3>

                <p className="muted">
                  View student and company details, check the current
                  application status, and update each student's progress.
                </p>
              </div>

              <button
                className="secondary"
                onClick={loadStaffData}
              >
                Refresh
              </button>
            </div>

            {applications.length === 0 ? (
              <p className="empty">
                No applications have been submitted through PlacePrep AI yet.
              </p>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Company / Role</th>
                      <th>Applied On</th>
                      <th>Current Status</th>
                      <th>Update Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {applications.map((application) => {
                      const student = students.find(
                        (item) =>
                          item.id === application.student_id
                      );

                      const drive = drives.find(
                        (item) => item.id === application.drive_id
                      );

                      const appliedDate =
                        application.applied_at ||
                        application.created_at;

                      return (
                        <tr key={application.id}>
                          <td>
                            <strong>
                              {student?.full_name ||
                                "Student profile unavailable"}
                            </strong>

                            {student?.email && (
                              <div className="muted">
                                {student.email}
                              </div>
                            )}
                          </td>

                          <td>
                            <strong>
                              {drive?.company_name || "Drive unavailable"}
                            </strong>

                            {drive?.job_role && (
                              <div className="muted">
                                {drive.job_role}
                              </div>
                            )}
                          </td>

                          <td>
                            {appliedDate
                              ? new Date(appliedDate).toLocaleDateString()
                              : "—"}
                          </td>

                          <td>
                            <span className="tag">
                              {(application.status || "applied")
                                .charAt(0)
                                .toUpperCase() +
                                (application.status || "applied").slice(1)}
                            </span>
                          </td>

                          <td>
                            <select
                              value={application.status || "applied"}
                              onChange={(event) =>
                                updateApplicationStatus(
                                  application.id,
                                  event.target.value
                                )
                              }
                              aria-label={`Update status for ${
                                student?.full_name || "student application"
                              }`}
                            >
                              <option value="applied">Applied</option>
                              <option value="shortlisted">
                                Shortlisted
                              </option>
                              <option value="selected">Selected</option>
                              <option value="rejected">Rejected</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* STAFF: STUDENT LIST */}

        {active === "Students" && isStaff && (
          <section className="panel content-panel">
            <div className="section-heading">
              <div>
                <h3>Registered students</h3>

                <p className="muted">
                  View student academic information.
                </p>
              </div>

              <button
                className="secondary"
                onClick={loadStaffData}
              >
                Refresh
              </button>
            </div>

            {students.length === 0 ? (
              <p className="empty">
                No student profiles found.
              </p>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Roll number</th>
                      <th>Department</th>
                      <th>Degree</th>
                      <th>Batch</th>
                    </tr>
                  </thead>

                  <tbody>
                    {students.map((student) => (
                      <tr key={student.id}>
                        <td>{student.full_name}</td>
                        <td>{student.roll_number || "-"}</td>
                        <td>{student.department || "-"}</td>
                        <td>{student.degree || "-"}</td>
                        <td>{student.batch || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* RESUME ANALYZER */}

        {active === "Resume Analyzer" && !isStaff && (
          <section className="panel content-panel">
            <h3>Resume match analyzer</h3>

            <p className="muted">
              Compare your resume with a job description.
            </p>

            <form className="two-col" onSubmit={analyzeResume}>
              <label>
                Upload resume PDF

                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleResumePdfUpload}
                  disabled={resumeFileLoading || loading}
                />

                <small className="muted">
                  PDF only, maximum file size 10 MB. Text-based PDFs are supported.
                </small>

                {resumeFileLoading && (
                  <p className="muted">
                    Reading PDF and extracting text...
                  </p>
                )}

                {selectedResumeFile && (
                  <p className="muted">
                    Uploaded: {selectedResumeFile}
                  </p>
                )}

                <span>
                  Resume text (you can edit the extracted text)
                </span>

                <textarea
                  required
                  rows="8"
                  value={resumeText}
                  onChange={(event) =>
                    setResumeText(event.target.value)
                  }
                  placeholder="Upload a PDF above or paste your resume content here..."
                />
              </label>

              <label>
                Job description

                <textarea
                  required
                  rows="8"
                  value={jobText}
                  onChange={(event) =>
                    setJobText(event.target.value)
                  }
                  placeholder="Paste the job description..."
                />
              </label>

              <button className="primary" disabled={loading}>
                {loading ? "Analyzing..." : "Analyze match"}
              </button>
            </form>

            {analysis && (
              <div className="result resume-analysis-report">
                <div className="resume-report-heading">
                  <div>
                    <p className="eyebrow">
                      PLACEPREP AI · RESUME INTELLIGENCE
                    </p>

                    <h2>Resume Analysis Report</h2>

                    <p className="muted">
                      A detailed comparison of your resume with the job description.
                    </p>
                  </div>

                  <div className="resume-overall-score">
                    <span>Overall match</span>

                    <strong>
                      {Number(analysis.match_score ?? 0).toFixed(1)}%
                    </strong>
                  </div>
                </div>

                <div className="analysis-score-grid">
                  <div className="analysis-score-card">
                    <span>Technical skill coverage</span>

                    <strong>
                      {Number(
                        analysis.skill_coverage ??
                        analysis.skill_match_percentage ??
                        0
                      ).toFixed(1)}%
                    </strong>
                  </div>

                  <div className="analysis-score-card">
                    <span>Text similarity</span>

                    <strong>
                      {Number(analysis.text_similarity ?? 0).toFixed(1)}%
                    </strong>
                  </div>

                  <div className="analysis-score-card">
                    <span>Matched skills</span>

                    <strong>
                      {(analysis.matched_skills || []).length}
                    </strong>
                  </div>
                </div>

                <div className="analysis-section">
                  <h3>Matched technical skills</h3>

                  {(analysis.matched_skills || []).length > 0 ? (
                    <div className="skill-list">
                      {analysis.matched_skills.map((skill) => (
                        <span
                          className="skill-tag matched"
                          key={skill}
                        >
                          ✓ {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">
                      No recognized technical skills were found in both texts.
                    </p>
                  )}
                </div>

                <div className="analysis-section">
                  <h3>Skills to review</h3>

                  {(analysis.missing_skills || []).length > 0 ? (
                    <div className="skill-list">
                      {analysis.missing_skills.map((skill) => (
                        <span
                          className="skill-tag missing"
                          key={skill}
                        >
                          ＋ {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">
                      No missing skills were identified from the analyzer's recognized skill list.
                    </p>
                  )}

                  <p className="tiny">
                    These are suggestions to review, not proof that you lack these skills.
                  </p>
                </div>

                <div className="analysis-two-column">
                  <div className="analysis-section">
                    <h3>Skills detected in your resume</h3>

                    {(analysis.resume_detected_skills || []).length > 0 ? (
                      <div className="skill-list">
                        {analysis.resume_detected_skills.map((skill) => (
                          <span className="skill-tag" key={skill}>
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="muted">
                        No recognized skills detected.
                      </p>
                    )}
                  </div>

                  <div className="analysis-section">
                    <h3>Skills detected in the job description</h3>

                    {(analysis.job_detected_skills || []).length > 0 ? (
                      <div className="skill-list">
                        {analysis.job_detected_skills.map((skill) => (
                          <span className="skill-tag" key={skill}>
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="muted">
                        No recognized skills detected.
                      </p>
                    )}
                  </div>
                </div>

                {analysis.job_role_analysis && (
                  <div className="analysis-section">
                    <h3>Job role compatibility</h3>

                    <div className="analysis-score-grid">
                      <div className="analysis-score-card">
                        <span>Detected role</span>

                        <strong>
                          {analysis.job_role_analysis.detected_job_role ||
                            "Not identified"}
                        </strong>
                      </div>

                      <div className="analysis-score-card">
                        <span>Role skill match</span>

                        <strong>
                          {Number(
                            analysis.job_role_analysis.role_match_percentage ?? 0
                          ).toFixed(1)}%
                        </strong>
                      </div>

                      <div className="analysis-score-card">
                        <span>Role alignment</span>

                        <strong>
                          {analysis.job_role_analysis.role_match_status ||
                            "Not available"}
                        </strong>
                      </div>
                    </div>

                    <p className="muted">
                      {analysis.job_role_analysis.matched_role_skill_count ?? 0}
                      {" "}of{" "}
                      {analysis.job_role_analysis.required_role_skill_count ?? 0}
                      {" "}role-related skills matched.
                    </p>

                    {Array.isArray(
                      analysis.job_role_analysis.matched_role_skills
                    ) &&
                      analysis.job_role_analysis.matched_role_skills.length > 0 && (
                        <>
                          <h4>Matched role skills</h4>

                          <div className="skill-list">
                            {analysis.job_role_analysis.matched_role_skills.map(
                              (skill) => (
                                <span
                                  className="skill-tag matched"
                                  key={skill}
                                >
                                  ✓ {skill}
                                </span>
                              )
                            )}
                          </div>
                        </>
                      )}

                    {Array.isArray(
                      analysis.job_role_analysis.missing_role_skills
                    ) &&
                      analysis.job_role_analysis.missing_role_skills.length > 0 && (
                        <>
                          <h4>Role skills to review</h4>

                          <div className="skill-list">
                            {analysis.job_role_analysis.missing_role_skills.map(
                              (skill) => (
                                <span
                                  className="skill-tag missing"
                                  key={skill}
                                >
                                  ＋ {skill}
                                </span>
                              )
                            )}
                          </div>
                        </>
                      )}
                  </div>
                )}

                {(analysis.project_analysis ||
                  analysis.project_details) && (
                  <div className="analysis-section">
                    <h3>Project evidence</h3>

                    <p className="muted">
                      {analysis.project_analysis?.section_found
                        ? "A project section was detected in your resume."
                        : "No project section was detected."}

                      {" "}
                      {analysis.project_analysis?.evidence_count ?? 0}
                      {" "}evidence item(s) found.
                    </p>

                    {(analysis.project_analysis?.evidence || []).length > 0 ? (
                      <ul className="analysis-suggestions">
                        {analysis.project_analysis.evidence.map(
                          (item, index) => (
                            <li key={`project-${index}`}>{item}</li>
                          )
                        )}
                      </ul>
                    ) : (
                      <p className="muted">
                        No project evidence extracted.
                      </p>
                    )}
                  </div>
                )}

                {(analysis.experience_analysis ||
                  analysis.experience_details) && (
                  <div className="analysis-section">
                    <h3>Experience evidence</h3>

                    <p className="muted">
                      {analysis.experience_analysis?.section_found
                        ? "An experience or internship section was detected."
                        : "No experience section was detected."}

                      {" "}
                      {analysis.experience_analysis?.evidence_count ?? 0}
                      {" "}evidence item(s) found.
                    </p>

                    {(analysis.experience_analysis?.evidence || []).length > 0 ? (
                      <ul className="analysis-suggestions">
                        {analysis.experience_analysis.evidence.map(
                          (item, index) => (
                            <li key={`experience-${index}`}>{item}</li>
                          )
                        )}
                      </ul>
                    ) : (
                      <p className="muted">
                        No experience evidence extracted.
                      </p>
                    )}
                  </div>
                )}

                {analysis.education_analysis && (
                  <div className="analysis-section">
                    <h3>Education analysis</h3>

                    <p>
                      <strong>Qualification status:</strong>{" "}
                      {analysis.education_analysis.qualification_status ||
                        "Not available"}
                    </p>

                    <div className="analysis-two-column">
                      <div>
                        <h4>Detected degrees</h4>

                        {(analysis.education_analysis.degrees || []).length > 0 ? (
                          <ul>
                            {analysis.education_analysis.degrees.map(
                              (item) => (
                                <li key={item}>{item}</li>
                              )
                            )}
                          </ul>
                        ) : (
                          <p className="muted">No degree detected.</p>
                        )}
                      </div>

                      <div>
                        <h4>Departments</h4>

                        {(analysis.education_analysis.departments || []).length > 0 ? (
                          <ul>
                            {analysis.education_analysis.departments.map(
                              (item) => (
                                <li key={item}>{item}</li>
                              )
                            )}
                          </ul>
                        ) : (
                          <p className="muted">
                            No department detected.
                          </p>
                        )}
                      </div>
                    </div>

                    {(analysis.education_analysis.graduation_years || [])
                      .length > 0 && (
                      <p>
                        <strong>Graduation year(s):</strong>{" "}
                        {analysis.education_analysis.graduation_years.join(", ")}
                      </p>
                    )}

                    {(analysis.education_analysis.matching_degrees || [])
                      .length > 0 && (
                      <p>
                        <strong>Matching required degrees:</strong>{" "}
                        {analysis.education_analysis.matching_degrees.join(", ")}
                      </p>
                    )}
                  </div>
                )}

                {analysis.certification_analysis && (
                  <div className="analysis-section">
                    <h3>Certification analysis</h3>

                    <div className="analysis-score-grid">
                      <div className="analysis-score-card">
                        <span>Detected items</span>

                        <strong>
                          {analysis.certification_analysis.certification_count ??
                            (analysis.certification_analysis.detected_certifications || [])
                              .length}
                        </strong>
                      </div>

                      <div className="analysis-score-card">
                        <span>Job-relevant items</span>

                        <strong>
                          {analysis.certification_analysis.relevant_count ??
                            (analysis.certification_analysis.job_relevant_certifications || [])
                              .length}
                        </strong>
                      </div>
                    </div>

                    <p>
                      <strong>
                        Detected certifications / keywords:
                      </strong>
                    </p>

                    {(analysis.certification_analysis.detected_certifications || [])
                      .length > 0 ? (
                      <div className="skill-list">
                        {analysis.certification_analysis.detected_certifications.map(
                          (item) => (
                            <span className="skill-tag" key={item}>
                              {item}
                            </span>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="muted">
                        No certification items detected.
                      </p>
                    )}

                    {(analysis.certification_analysis.job_relevant_certifications || [])
                      .length > 0 && (
                      <>
                        <p>
                          <strong>Relevant to this job:</strong>
                        </p>

                        <div className="skill-list">
                          {analysis.certification_analysis.job_relevant_certifications.map(
                            (item) => (
                              <span
                                className="skill-tag matched"
                                key={item}
                              >
                                {item}
                              </span>
                            )
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {analysis.score_breakdown && (
                  <div className="analysis-section">
                    <h3>How your score was calculated</h3>

                    <div className="analysis-score-grid">
                      <div className="analysis-score-card">
                        <span>
                          Skill contribution (
                          {analysis.score_breakdown.skill_weight ?? 0}%)
                        </span>

                        <strong>
                          {Number(
                            analysis.score_breakdown.skill_contribution ?? 0
                          ).toFixed(2)}
                        </strong>
                      </div>

                      <div className="analysis-score-card">
                        <span>
                          Text contribution (
                          {analysis.score_breakdown.similarity_weight ?? 0}%)
                        </span>

                        <strong>
                          {Number(
                            analysis.score_breakdown.similarity_contribution ?? 0
                          ).toFixed(2)}
                        </strong>
                      </div>

                      <div className="analysis-score-card">
                        <span>Final score</span>

                        <strong>
                          {Number(
                            analysis.score_breakdown.final_score ??
                            analysis.match_score ??
                            0
                          ).toFixed(2)}%
                        </strong>
                      </div>
                    </div>

                    <p className="tiny">
                      The displayed score follows the weighting method used by the backend analysis.
                    </p>
                  </div>
                )}

                <div className="analysis-section analysis-recommendation">
                  <h3>Overall recommendation</h3>

                  <p>
                    {analysis.recommendation ||
                      "Review the matched and missing skills before applying."}
                  </p>
                </div>

                <div className="analysis-section">
                  <h3>Improvement suggestions</h3>

                  {(analysis.suggestions ||
                    analysis.improvement_suggestions ||
                    []).length > 0 ? (
                    <ul className="analysis-suggestions">
                      {(analysis.suggestions ||
                        analysis.improvement_suggestions ||
                        []).map((suggestion, index) => (
                        <li key={`${index}-${suggestion}`}>
                          {suggestion}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">
                      No additional suggestions were returned.
                    </p>
                  )}
                </div>

                <p className="analysis-disclaimer">
                  {analysis.disclaimer ||
                    "This score is an estimate based on recognized skill keywords and text similarity. It is not an ATS score, a guarantee of shortlisting, or proof of actual skill proficiency. Review the job requirements and ensure your resume accurately represents your experience."}
                </p>

                {analysis.analysis_version && (
                  <p className="tiny">
                    Analysis version: {analysis.analysis_version}
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {/* PLACEMENT PREDICTOR */}

        {active === "Placement Predictor" && !isStaff && (
          <section className="panel content-panel">
            <h3>Experimental placement estimate</h3>

            <p className="muted">
              This demo model uses academic and preparation features.
              It is not a hiring decision or a guarantee.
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
              ].map(([name, label, value]) => (
                <label key={name}>
                  {label}

                  <input
                    name={name}
                    type="number"
                    min="0"
                    max={name === "cgpa" ? 10 : 100}
                    step="any"
                    defaultValue={value}
                    required
                  />
                </label>
              ))}

              <button className="primary" disabled={loading}>
                {loading ? "Calculating..." : "Estimate"}
              </button>
            </form>

            {prediction && (
              <div className="result">
                <h3>
                  Model estimate: {prediction.prediction}
                </h3>

                <p>
                  Estimated probability: {prediction.probability}%
                </p>

                <small>{prediction.warning}</small>
              </div>
            )}
          </section>
        )}

        {/* MOCK INTERVIEW */}

        {active === "Mock Interview" && !isStaff && (
          <VoiceInterview />
        )}

        {/* INTERVIEW ANALYTICS */}

        {active === "Interview Analytics" && !isStaff && (
          <InterviewAnalytics />
        )}

        {/* PREPARATION TRACKER */}

        {active === "Preparation Tracker" && !isStaff && (
          <PreparationTracker />
        )}

        {/* APTITUDE PREPARATION */}

        {active === "Aptitude Preparation" && !isStaff && (
          <AptitudePreparation />
        )}

        {/* DSA CODING PRACTICE */}

        {active === "DSA Coding Practice" && !isStaff && (
          <DSACodingPractice />
        )}

        {/* NOTIFICATIONS */}

        {active === "Notifications" && !isStaff && (
          <Notifications />
        )}
      </main>
    </div>
  );
}

export default App;