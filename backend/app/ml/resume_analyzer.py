
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


# Technical skills and their common variations.
SKILL_ALIASES = {
    "Python": ["python"],
    "Java": ["java"],
    "JavaScript": ["javascript", "js"],
    "TypeScript": ["typescript", "ts"],
    "C": ["c programming", "c language"],
    "C++": ["c++", "cpp"],
    "C#": ["c#", "c sharp"],
    "HTML": ["html", "html5"],
    "CSS": ["css", "css3"],
    "React": ["react", "react.js", "reactjs"],
    "Node.js": ["node.js", "nodejs"],
    "Express.js": ["express.js", "express"],
    "FastAPI": ["fastapi"],
    "Django": ["django"],
    "Flask": ["flask"],
    "Spring Boot": ["spring boot"],
    "SQL": ["sql"],
    "MySQL": ["mysql"],
    "PostgreSQL": ["postgresql", "postgres"],
    "MongoDB": ["mongodb", "mongo db"],
    "Supabase": ["supabase"],
    "Firebase": ["firebase"],
    "REST API": ["rest api", "restful api", "rest apis"],
    "Git": ["git"],
    "GitHub": ["github"],
    "Docker": ["docker"],
    "Kubernetes": ["kubernetes"],
    "AWS": ["aws", "amazon web services"],
    "Azure": ["azure", "microsoft azure"],
    "Google Cloud": ["google cloud", "gcp"],
    "Machine Learning": ["machine learning", "ml"],
    "Deep Learning": ["deep learning"],
    "Artificial Intelligence": ["artificial intelligence", "ai"],
    "Natural Language Processing": [
        "natural language processing", "nlp"
    ],
    "TensorFlow": ["tensorflow"],
    "PyTorch": ["pytorch"],
    "Scikit-learn": ["scikit-learn", "sklearn"],
    "Pandas": ["pandas"],
    "NumPy": ["numpy"],
    "Data Structures": ["data structures", "dsa"],
    "Algorithms": ["algorithms"],
    "Object-Oriented Programming": [
        "object oriented programming", "oops", "oop"
    ],
    "Operating Systems": ["operating systems", "os"],
    "Computer Networks": ["computer networks", "networking"],
    "DBMS": ["dbms", "database management system"],
    "Cybersecurity": ["cybersecurity", "cyber security"],
    "Linux": ["linux"],
    "Power BI": ["power bi"],
    "Tableau": ["tableau"],
    "Excel": ["excel", "microsoft excel"],
    "Figma": ["figma"],
    "PHP": ["php"],
    "WordPress": ["wordpress"],
    "Redis": ["redis"],
    "GraphQL": ["graphql"],
    "Next.js": ["next.js", "nextjs"],
    "Angular": ["angular"],
    "Vue.js": ["vue.js", "vuejs"],
    "Vite": ["vite"],
    "Tailwind CSS": ["tailwind css", "tailwind"],
}


def normalize_text(text):
    return re.sub(r"\s+", " ", text.lower()).strip()


def contains_skill(text, alias):
    """
    Match a skill as a separate term rather than
    matching it accidentally inside another word.
    """
    pattern = r"(?<![a-zA-Z0-9])" + re.escape(alias.lower()) + r"(?![a-zA-Z0-9])"
    return re.search(pattern, text) is not None


def extract_skills(text):
    normalized = normalize_text(text)
    found = []

    for skill, aliases in SKILL_ALIASES.items():
        if any(contains_skill(normalized, alias) for alias in aliases):
            found.append(skill)

    return sorted(found)


def calculate_text_similarity(resume, job_description):
    try:
        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            sublinear_tf=True
        )

        vectors = vectorizer.fit_transform([
            resume,
            job_description
        ])

        return float(
            cosine_similarity(vectors[0:1], vectors[1:2])[0][0]
        ) * 100

    except ValueError:
        return 0.0


def analyze_resume(resume_text, job_description):
    resume = normalize_text(resume_text)
    job = normalize_text(job_description)

    if not resume or not job:
        raise ValueError("Resume and job description cannot be empty.")

    resume_skills = extract_skills(resume)
    job_skills = extract_skills(job)

    matched_skills = sorted(
        set(resume_skills).intersection(job_skills)
    )

    missing_skills = sorted(
        set(job_skills) - set(resume_skills)
    )

    if job_skills:
        skill_score = (
            len(matched_skills) / len(job_skills)
        ) * 100
    else:
        skill_score = 0.0

    text_similarity = calculate_text_similarity(
        resume,
        job
    )

    if job_skills:
        # Technical skill coverage has greater importance
        # than general text similarity.
        final_score = (
            skill_score * 0.80
            + text_similarity * 0.20
        )
    else:
        # If the job description contains no recognized
        # technical skills, do not pretend skill coverage
        # was evaluated.
        final_score = text_similarity

    final_score = round(final_score, 2)
    skill_score = round(skill_score, 2)
    text_similarity = round(text_similarity, 2)

    recommendations = []

    if missing_skills:
        recommendations.append(
            "Consider developing and demonstrating these job-related skills: "
            + ", ".join(missing_skills[:10])
            + "."
        )

    if not resume_skills:
        recommendations.append(
            "No recognized technical skills were detected. "
            "Make sure your resume clearly lists your technical skills."
        )

    if "project" not in resume:
        recommendations.append(
            "Add relevant academic or personal projects "
            "and explain the technologies you used."
        )

    if "internship" not in resume and "experience" not in resume:
        recommendations.append(
            "If applicable, include internship or practical experience."
        )

    if not recommendations:
        recommendations.append(
            "Your resume includes the recognized technical skills "
            "from this job description. Improve it further by adding "
            "specific project results and practical examples."
        )

    if final_score >= 75:
        recommendation = "Strong keyword and skill alignment. Review the missing skills and improve your project evidence."
    elif final_score >= 50:
        recommendation = "Moderate alignment. Work on the missing technical skills and add more relevant project details."
    else:
        recommendation = "Low alignment. Consider improving the relevant technical skills and tailoring your resume to this role."

    return {
        "match_score": final_score,
        "skill_match_percentage": skill_score,
        "text_similarity": text_similarity,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "resume_detected_skills": resume_skills,
        "job_detected_skills": job_skills,
        "recommendation": recommendation,
        "improvement_suggestions": recommendations,
        "analysis_method": "Technical skill extraction + weighted TF-IDF similarity"
    }
