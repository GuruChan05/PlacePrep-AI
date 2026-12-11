
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


# Canonical skill names and their accepted variations.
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
        "rest api", "rest apis", "restful api",
        "restful apis", "restful services"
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
        "artificial intelligence", "ai"
    ],
    "Natural Language Processing": [
        "natural language processing", "nlp"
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
    "CI/CD": ["ci/cd", "continuous integration", "continuous deployment"],
}


def normalize_text(text):
    """Normalize text while preserving useful technical symbols."""
    text = str(text or "").lower()
    text = text.replace("–", "-").replace("—", "-")
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def contains_alias(text, alias):
    """Match a complete skill phrase, not part of another word."""
    escaped = re.escape(alias.lower())
    pattern = (
        r"(?<![a-z0-9])"
        + escaped
        + r"(?![a-z0-9])"
    )
    return re.search(pattern, text) is not None


def extract_skills(text):
    """Extract recognized technical skills from text."""
    normalized = normalize_text(text)
    detected = []

    for skill, aliases in SKILL_ALIASES.items():
        for alias in aliases:
            if contains_alias(normalized, alias):
                detected.append(skill)
                break

    return sorted(set(detected))


def calculate_text_similarity(resume_text, job_description):
    """Calculate TF-IDF text similarity."""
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


def analyze_resume(resume_text, job_description):
    """Compare resume skills and content against job requirements."""

    if not resume_text or not job_description:
        raise ValueError("Resume text and job description are required.")

    resume_skills = extract_skills(resume_text)
    job_skills = extract_skills(job_description)

    matched_skills = sorted(
        set(resume_skills).intersection(set(job_skills))
    )

    missing_skills = sorted(
        set(job_skills).difference(set(resume_skills))
    )

    # Skill coverage is based on recognized job-description skills.
    if job_skills:
        skill_coverage = (
            len(matched_skills) / len(job_skills)
        ) * 100
    else:
        skill_coverage = 0.0

    text_similarity = calculate_text_similarity(
        resume_text,
        job_description
    )

    # Do not award a misleading high score when no skills are recognized.
    if job_skills:
        overall_match = (
            skill_coverage * 0.80
            + text_similarity * 0.20
        )
    else:
        overall_match = text_similarity

    suggestions = []

    if missing_skills:
        suggestions.append(
            "Review the missing job-related skills and develop "
            "practical experience where appropriate."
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

    if not suggestions:
        suggestions.append(
            "Add relevant academic or personal projects and explain "
            "the technologies you used."
        )

    if not job_skills:
        recommendation = (
            "Unable to assess technical skill coverage because "
            "no recognized technical skills were detected in "
            "the job description. Review the job description."
        )
    elif overall_match >= 75:
        recommendation = (
            "Strong keyword and skill alignment. Review the "
            "missing skills and improve your project evidence."
        )
    elif overall_match >= 50:
        recommendation = (
            "Moderate alignment. Improve your resume with relevant "
            "skills and project experience."
        )
    else:
        recommendation = (
            "Low alignment. Review the job requirements and "
            "strengthen relevant technical skills and experience."
        )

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
        "disclaimer": (
            "This score is an estimate based on recognized skill "
            "keywords and text similarity. It is not an ATS score, "
            "a guarantee of shortlisting, or proof of actual "
            "skill proficiency."
        )
    }
