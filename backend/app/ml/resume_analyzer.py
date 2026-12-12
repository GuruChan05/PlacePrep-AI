
import re

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.ml.education_analyzer import (
    analyze_education,
    analyze_certifications
)

from app.ml.job_role_matcher import analyze_job_role


# =====================================================
# 1. TECHNICAL SKILL DATABASE
# =====================================================

SKILL_ALIASES = {
    "Python": ["python"],
    "Java": ["java"],
    "JavaScript": ["javascript", "js"],
    "TypeScript": ["typescript"],
    "C": ["c language"],
    "C++": ["c++", "cpp"],
    "C#": ["c#", "c sharp"],
    "HTML": ["html"],
    "CSS": ["css"],
    "React": ["react", "reactjs", "react.js"],
    "Node.js": ["node.js", "nodejs", "node js"],
    "Express.js": ["express.js", "expressjs", "express js"],
    "FastAPI": ["fastapi", "fast api"],
    "Django": ["django"],
    "Flask": ["flask"],
    "Spring Boot": ["spring boot", "springboot"],

    "REST API": [
        "rest api",
        "rest apis",
        "restful api",
        "restful apis",
        "restful services"
    ],

    "GraphQL": ["graphql"],
    "SQL": ["sql", "structured query language"],
    "MySQL": ["mysql"],
    "PostgreSQL": ["postgresql", "postgres"],
    "MongoDB": ["mongodb", "mongo db"],
    "SQLite": ["sqlite"],
    "Oracle Database": ["oracle database", "oracle db"],
    "Machine Learning": ["machine learning", "ml"],
    "Deep Learning": ["deep learning"],

    "Artificial Intelligence": [
        "artificial intelligence",
        "ai"
    ],

    "Natural Language Processing": [
        "natural language processing",
        "nlp"
    ],

    "TensorFlow": ["tensorflow"],
    "PyTorch": ["pytorch"],
    "Scikit-learn": ["scikit-learn", "sklearn"],
    "Pandas": ["pandas"],
    "NumPy": ["numpy"],
    "Git": ["git", "github", "gitlab"],
    "Docker": ["docker"],
    "Kubernetes": ["kubernetes", "k8s"],
    "AWS": ["aws", "amazon web services"],
    "Azure": ["azure", "microsoft azure"],
    "Google Cloud": ["google cloud", "gcp"],
    "Linux": ["linux"],
    "Operating Systems": ["operating systems", "os"],
    "Data Structures": ["data structures", "dsa"],
    "Algorithms": ["algorithms"],
    "Computer Networks": ["computer networks", "networking"],
    "OOP": ["object oriented programming", "oops", "oop"],
    "DBMS": ["dbms", "database management systems"],
    "Excel": ["excel", "microsoft excel"],
    "Power BI": ["power bi"],
    "Tableau": ["tableau"],
    "Figma": ["figma"],
    "Postman": ["postman"],
    "Jenkins": ["jenkins"],

    "CI/CD": [
        "ci/cd",
        "continuous integration",
        "continuous deployment"
    ],
}


# =====================================================
# 2. TEXT NORMALIZATION AND SKILL EXTRACTION
# =====================================================

def normalize_text(text):
    text = str(text or "").lower()
    text = text.replace("–", "-").replace("—", "-")
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def contains_alias(text, alias):
    escaped = re.escape(alias.lower())

    pattern = (
        r"(?<![a-z0-9])"
        + escaped
        + r"(?![a-z0-9])"
    )

    return re.search(pattern, text) is not None


def extract_skills(text):
    normalized = normalize_text(text)
    detected = []

    for skill, aliases in SKILL_ALIASES.items():
        for alias in aliases:
            if contains_alias(normalized, alias):
                detected.append(skill)
                break

    return sorted(set(detected))


# =====================================================
# 3. TEXT SIMILARITY
# =====================================================

def calculate_text_similarity(resume_text, job_description):
    try:
        documents = [
            normalize_text(resume_text),
            normalize_text(job_description)
        ]

        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2)
        )

        matrix = vectorizer.fit_transform(documents)

        similarity = cosine_similarity(
            matrix[0:1],
            matrix[1:2]
        )[0][0]

        return round(float(similarity) * 100, 2)

    except ValueError:
        return 0.0


# =====================================================
# 4. RESUME SECTION EXTRACTION
# =====================================================


def extract_resume_section(text, section_names):

    lines = [
        line.strip()
        for line in text.splitlines()
        if line.strip()
    ]

    normalize_heading = lambda value: re.sub(
        r"[^a-z0-9 ]",
        "",
        value.lower()
    ).strip()

    target_names = {
        normalize_heading(name)
        for name in section_names
    }

    all_headings = {
        "education",
        "skills",
        "technical skills",
        "projects",
        "personal projects",
        "academic projects",
        "project experience",
        "internship",
        "internships",
        "experience",
        "work experience",
        "professional experience",
        "certifications",
        "achievements",
        "responsibilities",
        "summary",
        "profile",
        "objective",
        "career objective",
        "additional information"
    }

    normalized_all_headings = {
        normalize_heading(name)
        for name in all_headings
    }

    found_section = False
    collected = []

    for line in lines:

        heading = normalize_heading(line)

        # Also handle headings followed by a colon or other symbols.
        heading = re.sub(r"\s+", " ", heading)

        if heading in target_names:
            found_section = True
            continue

        if heading in normalized_all_headings:

            if found_section:
                break

            continue

        if found_section:
            collected.append(line)

    return "\n".join(collected)


def extract_evidence(text, keywords):

    results = []

    for line in text.splitlines():

        cleaned = line.strip()

        if len(cleaned) < 10:
            continue

        normalized = cleaned.lower()

        if any(
            keyword.lower() in normalized
            for keyword in keywords
        ):
            results.append(cleaned)

    return results[:8]



# =====================================================
# 6. PROJECT ANALYSIS
# =====================================================

def analyze_projects(resume_text):

    project_section = extract_resume_section(
        resume_text,
        [
            "projects",
            "personal projects",
            "academic projects",
            "project experience"
        ]
    )

    project_keywords = [
        "developed",
        "built",
        "designed",
        "implemented",
        "created",
        "web application",
        "mobile application",
        "machine learning",
        "automation",
        "system",
        "platform",
        "project"
    ]

    evidence = extract_evidence(
        project_section,
        project_keywords
    )

    return {
        "section_found": bool(project_section.strip()),
        "evidence_count": len(evidence),
        "evidence": evidence
    }


# =====================================================
# 7. EXPERIENCE ANALYSIS
# =====================================================

def analyze_experience(resume_text):

    experience_section = extract_resume_section(
        resume_text,
        [
            "experience",
            "work experience",
            "professional experience",
            "internship",
            "internships"
        ]
    )

    experience_keywords = [
        "intern",
        "internship",
        "worked",
        "developed",
        "contributed",
        "responsible",
        "implemented",
        "maintained",
        "collaborated",
        "company",
        "organization"
    ]

    evidence = extract_evidence(
        experience_section,
        experience_keywords
    )

    return {
        "section_found": bool(experience_section.strip()),
        "evidence_count": len(evidence),
        "evidence": evidence
    }


# =====================================================
# 8. SCORE BREAKDOWN
# =====================================================

def calculate_score_breakdown(
    skill_coverage,
    text_similarity,
    overall_match,
    has_job_skills
):

    if has_job_skills:

        skill_weight = 80
        similarity_weight = 20

        skill_contribution = round(
            skill_coverage * 0.80,
            2
        )

        similarity_contribution = round(
            text_similarity * 0.20,
            2
        )

    else:

        # Existing fallback:
        # When no job skills are detected,
        # the final score uses text similarity alone.

        skill_weight = 0
        similarity_weight = 100

        skill_contribution = 0.0
        similarity_contribution = round(
            text_similarity,
            2
        )

    return {
        "skill_weight": skill_weight,
        "similarity_weight": similarity_weight,
        "skill_contribution": skill_contribution,
        "similarity_contribution": similarity_contribution,
        "final_score": round(overall_match, 2)
    }


# =====================================================
# 9. MAIN RESUME ANALYSIS
# =====================================================

def analyze_resume(resume_text, job_description):

    if not resume_text or not job_description:
        raise ValueError(
            "Resume text and job description are required."
        )

    # ---------------------------------------------
    # Extract technical skills
    # ---------------------------------------------

    resume_skills = extract_skills(resume_text)

    job_skills = extract_skills(job_description)

    # ---------------------------------------------
    # Compare skills
    # ---------------------------------------------

    matched_skills = sorted(
        set(resume_skills).intersection(
            set(job_skills)
        )
    )

    missing_skills = sorted(
        set(job_skills).difference(
            set(resume_skills)
        )
    )

    # ---------------------------------------------
    # Calculate skill coverage
    # ---------------------------------------------

    if job_skills:

        skill_coverage = (
            len(matched_skills) / len(job_skills)
        ) * 100

    else:

        skill_coverage = 0.0

    # ---------------------------------------------
    # Calculate text similarity
    # ---------------------------------------------

    text_similarity = calculate_text_similarity(
        resume_text,
        job_description
    )

    # ---------------------------------------------
    # Existing 80:20 scoring formula
    # ---------------------------------------------

    if job_skills:

        overall_match = (
            skill_coverage * 0.80
            + text_similarity * 0.20
        )

    else:

        overall_match = text_similarity

    # ---------------------------------------------
    # Analyze projects and experience
    # ---------------------------------------------

    project_analysis = analyze_projects(
        resume_text
    )

    experience_analysis = analyze_experience(
        resume_text
    )

    # ---------------------------------------------
    # Education analysis
    # ---------------------------------------------

    education_analysis = analyze_education(
        resume_text,
        job_description
    )

    # ---------------------------------------------
    # Certification analysis
    # ---------------------------------------------

    certification_analysis = analyze_certifications(
        resume_text,
        job_description
    )

    # ---------------------------------------------
    # Intelligent job-role analysis
    # ---------------------------------------------

    job_role_analysis = analyze_job_role(
        resume_text,
        job_description
    )

    # ---------------------------------------------
    # Stage 5: Score breakdown
    # ---------------------------------------------

    score_breakdown = calculate_score_breakdown(
        skill_coverage=skill_coverage,
        text_similarity=text_similarity,
        overall_match=overall_match,
        has_job_skills=bool(job_skills)
    )

    # ---------------------------------------------
    # Generate suggestions
    # ---------------------------------------------

    suggestions = []

    if missing_skills:

        suggestions.append(
            "Review the missing job-related skills "
            "and develop practical experience where appropriate."
        )

    if text_similarity < 40:

        suggestions.append(
            "Improve the relevance of your resume by describing "
            "projects and experience related to the job description."
        )

    if not resume_skills:

        suggestions.append(
            "Add clearly written technical skills and relevant "
            "project experience to your resume."
        )

    if not project_analysis["section_found"]:

        suggestions.append(
            "Add a Projects section describing your academic "
            "or personal projects."
        )

    if not experience_analysis["section_found"]:

        suggestions.append(
            "Add internship or work experience details if applicable."
        )

    if not suggestions:

        suggestions.append(
            "Add relevant academic or personal projects and explain "
            "the technologies you used."
        )

    # ---------------------------------------------
    # Generate recommendation
    # ---------------------------------------------

    if not job_skills:

        recommendation = (
            "Unable to assess technical skill coverage because "
            "no recognized technical skills were detected "
            "in the job description."
        )

    elif overall_match >= 75:

        recommendation = (
            "Strong keyword and skill alignment. Review the "
            "missing skills and improve your project evidence."
        )

    elif overall_match >= 50:

        recommendation = (
            "Moderate alignment. Improve your resume with "
            "relevant skills and project experience."
        )

    else:

        recommendation = (
            "Low alignment. Review the job requirements and "
            "strengthen relevant technical skills and experience."
        )

    # ---------------------------------------------
    # Final API response
    # ---------------------------------------------

    return {

        "match_score": round(overall_match, 2),

        "skill_coverage": round(skill_coverage, 2),

        "text_similarity": round(text_similarity, 2),

        "matched_skills": matched_skills,

        "missing_skills": missing_skills,

        "resume_detected_skills": resume_skills,

        "job_detected_skills": job_skills,

        "recommendation": recommendation,

        "suggestions": suggestions,

        "project_analysis": project_analysis,

        "education_analysis": education_analysis,

        "certification_analysis": certification_analysis,

        "experience_analysis": experience_analysis,

        "job_role_analysis": job_role_analysis,

        "score_breakdown": score_breakdown,

        "analysis_version": "2.1",

        "disclaimer": (
            "This score is an estimate based on recognized skill "
            "keywords and text similarity. It is not an ATS score, "
            "a guarantee of shortlisting, or proof of actual "
            "skill proficiency."
        )
    }
