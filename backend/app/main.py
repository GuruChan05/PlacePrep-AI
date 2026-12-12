import json
import ollama
from pathlib import Path
from io import BytesIO
import re
import httpx

import joblib
import numpy as np

from app.ml.resume_analyzer import analyze_resume
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel, Field
from pypdf import PdfReader

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


# --------------------------------------------------
# APPLICATION CONFIGURATION
# --------------------------------------------------

app = FastAPI(
    title="PlacePrep AI API",
    description="Placement preparation and ML backend",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://place-prep-ai-alpha.vercel.app",
        "https://place-prep-ai-git-main-ajahguru11-7198-projects.vercel.app",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# MODEL CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = (
    BASE_DIR / "ml" / "artifacts" / "placement_model.joblib"
)

placement_model = None
model_load_error = None

if MODEL_PATH.exists():
    try:
        placement_model = joblib.load(MODEL_PATH)
        print("Trained Random Forest model loaded successfully!")

    except Exception as error:
        model_load_error = str(error)
        print("Could not load trained model:", error)
        print("Using fallback placement estimate.")

else:
    print("Trained model not found.")
    print("Using fallback placement estimate.")


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class ResumeMatchRequest(BaseModel):
    resume_text: str = Field(min_length=10)
    job_description: str = Field(min_length=10)


class PlacementRequest(BaseModel):
    cgpa: float = Field(ge=0, le=10)
    aptitude_score: float = Field(ge=0, le=100)
    coding_score: float = Field(ge=0, le=100)
    projects: float = Field(ge=0, le=100)
    internships: float = Field(ge=0, le=100)


# --------------------------------------------------
# HOME AND HEALTH
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to PlacePrep AI API",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model_loaded": placement_model is not None,
        "model_path": str(MODEL_PATH),
        "model_error": model_load_error
    }


# --------------------------------------------------
# RESUME MATCHING
# --------------------------------------------------


from app.ml.resume_analyzer import analyze_resume


@app.post("/api/ml/resume-match")
def resume_match(payload: ResumeMatchRequest):
    try:
        return analyze_resume(
            payload.resume_text,
            payload.job_description
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Resume analysis failed."
        )


# --------------------------------------------------
# PLACEMENT PREDICTION
# --------------------------------------------------

def fallback_prediction(request):

    # Simple baseline estimate.
    # This is NOT a trained ML prediction.

    score = (
        (request.cgpa / 10) * 30
        + (request.aptitude_score / 100) * 20
        + (request.coding_score / 100) * 25
        + (min(request.projects, 5) / 5) * 15
        + (min(request.internships, 3) / 3) * 10
    )

    probability = round(score, 2)

    prediction = (
        "Likely to be placed"
        if probability >= 60
        else "Needs improvement"
    )

    return {
        "prediction": prediction,
        "probability": probability,
        "model": "Baseline estimate",
        "warning": (
            "The trained Random Forest model could not be loaded. "
            "This is a simple demonstration estimate, not a trained ML prediction."
        )
    }


@app.post("/api/ml/placement-predict")
def placement_predict(request: PlacementRequest):

    features = np.array([[
        request.cgpa,
        request.aptitude_score,
        request.coding_score,
        request.projects,
        request.internships
    ]], dtype=float)

    # Use trained Random Forest when available
    if placement_model is not None:

        try:
            predicted_class = int(
                placement_model.predict(features)[0]
            )

            probabilities = placement_model.predict_proba(features)[0]

            classes = list(placement_model.classes_)
            positive_index = classes.index(1)

            probability = round(
                float(probabilities[positive_index]) * 100,
                2
            )

            prediction = (
                "Likely to be placed"
                if predicted_class == 1
                else "Needs improvement"
            )

            return {
                "prediction": prediction,
                "probability": probability,
                "model": "Random Forest",
                "warning": (
                    "Experimental prediction based on synthetic training data. "
                    "This is not a guarantee of placement."
                )
            }

        except Exception as error:
            print("Prediction error:", error)

    return fallback_prediction(request)


# --------------------------------------------------
# PDF RESUME EXTRACTION
# --------------------------------------------------

def extract_resume_text(pdf_content):

    try:
        reader = PdfReader(BytesIO(pdf_content))

        if reader.is_encrypted:
            raise ValueError("Password-protected PDFs are not supported.")

        extracted_text = []

        for page in reader.pages:
            page_text = page.extract_text() or ""
            extracted_text.append(page_text)

        text = "\n".join(extracted_text).strip()

        if not text:
            raise ValueError(
                "No readable text found. The PDF may contain scanned images."
            )

        return text

    except Exception as error:
        raise ValueError(str(error))


@app.post("/api/resume/upload")
async def upload_resume(file: UploadFile = File(...)):

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Please select a PDF file."
        )

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )

    content = await file.read(5 * 1024 * 1024 + 1)

    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="PDF size must not exceed 5 MB."
        )

    if not content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    try:
        extracted_text = extract_resume_text(content)

        return {
            "success": True,
            "filename": file.filename,
            "extracted_text": extracted_text,
            "character_count": len(extracted_text)
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    finally:
        await file.close()

# --------------------------------------------------
# AI MOCK INTERVIEW EVALUATION - OLLAMA
# --------------------------------------------------

class InterviewEvaluationRequest(BaseModel):
    job_role: str = Field(min_length=2, max_length=150)
    programming_language: str = Field(
        default="Not specified",
        max_length=100
    )
    difficulty: str = Field(default="Medium", max_length=30)
    transcript: list[dict] = Field(min_length=2, max_length=100)


@app.post("/api/interviews/evaluate")
def evaluate_interview(request: InterviewEvaluationRequest):

    conversation = []

    for message in request.transcript:
        role = str(message.get("role", "unknown"))

        content = (
            message.get("transcript")
            or message.get("content")
            or message.get("text")
            or ""
        )

        if content:
            conversation.append(f"{role.upper()}: {content}")

    transcript_text = "\n".join(conversation)

    if len(transcript_text.strip()) < 30:
        raise HTTPException(
            status_code=400,
            detail="Interview transcript is too short."
        )

    if len(transcript_text) > 30000:
        raise HTTPException(
            status_code=413,
            detail="Interview transcript is too long."
        )

    prompt = f"""
You are an expert technical interviewer and placement coach.

Evaluate this student's mock interview fairly.

Job Role: {request.job_role}
Programming Language: {request.programming_language}
Difficulty: {request.difficulty}

INTERVIEW TRANSCRIPT:
{transcript_text}

Return ONLY valid JSON using this structure:

{{
    "technical_score": 0,
    "problem_solving_score": 0,
    "communication_score": 0,
    "answer_quality_score": 0,
    "overall_score": 0,
    "performance_level": "Needs Improvement",
    "strengths": [],
    "weaknesses": [],
    "development_tips": [],
    "recommended_topics": [],
    "practice_plan": [],
    "per_question_feedback": [
        {{
            "question": "",
            "candidate_answer": "",
            "score": 0,
            "feedback": "",
            "improved_answer": "",
            "key_concepts": []
        }}
    ],
    "summary": ""
}}

RULES:
1. Score all categories from 0 to 100.
2. Evaluate only answers actually given.
3. Never invent questions or answers.
4. Give individual feedback for each answer.
5. Explain mistakes and missing concepts.
6. Give practical improvement suggestions.
7. If evidence is insufficient, say so instead of guessing.
8. Keep feedback encouraging and specific.
"""

    try:
        response = ollama.chat(
            model="llama3.2:3b",
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            format="json",
            options={
                "temperature": 0.2
            }
        )

        raw_result = response.message.content

        evaluation = json.loads(raw_result)

        score_fields = [
            "technical_score",
            "problem_solving_score",
            "communication_score",
            "answer_quality_score",
            "overall_score"
        ]

        for field in score_fields:
            score = float(evaluation[field])

            if not 0 <= score <= 100:
                raise ValueError(f"Invalid score: {field}")

            evaluation[field] = round(score, 2)

        return {
            "success": True,
            "model": "llama3.2:3b",
            "job_role": request.job_role,
            "evaluation": evaluation
        }

    
    except HTTPException:
        raise

    except Exception as e:
        import traceback

        print("OLLAMA EVALUATION ERROR:", repr(e))
        traceback.print_exc()

        raise HTTPException(
            status_code=502,
            detail=f"Interview evaluation failed: {str(e)}"
        )

    
# --------------------------------------------------
# DSA CODE EXECUTION
# --------------------------------------------------

class CodeExecutionRequest(BaseModel):
    language: str = Field(pattern="^(java|python)$")
    code: str = Field(min_length=1, max_length=20000)
    stdin: str = Field(default="", max_length=5000)


@app.post("/api/code/execute")
async def execute_code(request: CodeExecutionRequest):

    code = request.code.strip()

    if not code:
        raise HTTPException(
            status_code=400,
            detail="Please write some code before running."
        )

    if request.language == "java":
        filename = "Main.java"
    else:
        filename = "main.py"

    payload = {
        "language": request.language,
        "version": "*",
        "files": [
            {
                "name": filename,
                "content": code
            }
        ],
        "stdin": request.stdin,
        "args": [],
        "compile_timeout": 10000,
        "run_timeout": 3000,
        "compile_memory_limit": -1,
        "run_memory_limit": -1
    }

    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(20.0)
        ) as client:

            response = await client.post(
                "https://emkc.org/api/v2/piston/execute",
                json=payload
            )

            response.raise_for_status()
            result = response.json()

        compile_result = result.get("compile") or {}
        run_result = result.get("run") or {}

        compile_output = compile_result.get("output", "")
        stdout = run_result.get("stdout", "")
        stderr = run_result.get("stderr", "")

        compile_success = (
            not compile_result
            or compile_result.get("code", 0) == 0
        )

        execution_success = (
            compile_success
            and run_result.get("code", 0) == 0
            and not run_result.get("signal")
        )

        return {
            "success": execution_success,
            "language": result.get("language", request.language),
            "output": stdout,
            "error": stderr,
            "compile_output": compile_output,
            "exit_code": run_result.get("code"),
            "status": (
                "Accepted"
                if execution_success
                else "Compilation Error"
                if not compile_success
                else "Runtime Error"
            )
        }

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="Code execution timed out. Please try again."
        )

    except httpx.HTTPStatusError as error:
        print("CODE EXECUTION SERVICE ERROR:", error)
        raise HTTPException(
            status_code=502,
            detail="The code execution service is currently unavailable."
        )

    except Exception as error:
        print("CODE EXECUTION ERROR:", repr(error))
        raise HTTPException(
            status_code=502,
            detail="Unable to execute code right now."
        )

