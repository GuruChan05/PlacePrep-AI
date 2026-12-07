import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

SKILLS = [
    "python", "java", "javascript", "typescript", "react", "node.js", "fastapi",
    "django", "sql", "postgresql", "mysql", "mongodb", "html", "css",
    "machine learning", "deep learning", "nlp", "scikit-learn", "tensorflow",
    "pytorch", "data structures", "algorithms", "git", "docker", "aws",
    "communication", "problem solving", "rest api"
]

def extract_skills(text: str):
    normalized = text.lower()
    found = []
    for skill in SKILLS:
        pattern = r"(?<![a-z0-9])" + re.escape(skill) + r"(?![a-z0-9])"
        if re.search(pattern, normalized):
            found.append(skill)
    return sorted(set(found))

def match_resume(resume_text: str, job_description: str):
    vectorizer = TfidfVectorizer(stop_words="english")
    matrix = vectorizer.fit_transform([resume_text, job_description])
    score = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0] * 100)
    resume_skills = set(extract_skills(resume_text))
    job_skills = set(extract_skills(job_description))
    return {
        "match_score": round(score, 2),
        "matched_skills": sorted(resume_skills & job_skills),
        "missing_skills": sorted(job_skills - resume_skills),
        "resume_skills": sorted(resume_skills),
        "job_skills": sorted(job_skills),
        "note": "Similarity score is a text-overlap aid, not a hiring decision."
    }
