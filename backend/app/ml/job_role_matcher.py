
import re


ROLE_PROFILES = {
    "Python Developer": [
        "python", "django", "flask", "fastapi",
        "rest api", "backend", "sql", "postgresql",
        "mysql", "mongodb", "pytest"
    ],
    "Java Developer": [
        "java", "spring boot", "spring", "hibernate",
        "jdbc", "maven", "rest api", "sql",
        "oops", "junit"
    ],
    "Frontend Developer": [
        "html", "css", "javascript", "react",
        "angular", "vue", "responsive design",
        "frontend", "ui", "typescript"
    ],
    "Full Stack Developer": [
        "html", "css", "javascript", "react",
        "node.js", "express", "python", "java",
        "frontend", "backend", "rest api", "sql"
    ],
    "Backend Developer": [
        "python", "java", "node.js", "express",
        "django", "fastapi", "spring boot",
        "rest api", "sql", "postgresql", "mongodb"
    ],
    "Data Analyst": [
        "sql", "excel", "power bi", "tableau",
        "python", "pandas", "numpy",
        "data visualization", "statistics"
    ],
    "Data Scientist": [
        "python", "machine learning", "statistics",
        "pandas", "numpy", "scikit-learn",
        "tensorflow", "pytorch", "data analysis"
    ],
    "Machine Learning Engineer": [
        "python", "machine learning", "deep learning",
        "tensorflow", "pytorch", "scikit-learn",
        "numpy", "pandas", "model deployment",
        "artificial intelligence"
    ],
    "DevOps Engineer": [
        "linux", "docker", "kubernetes", "jenkins",
        "ci/cd", "git", "aws", "azure",
        "cloud computing", "terraform"
    ],
    "Cloud Engineer": [
        "aws", "azure", "google cloud",
        "cloud computing", "docker", "kubernetes",
        "linux", "networking", "terraform"
    ],
    "QA Engineer": [
        "manual testing", "automation testing",
        "selenium", "cypress", "playwright",
        "pytest", "junit", "test cases",
        "software testing"
    ]
}


ROLE_PHRASES = {
    "Python Developer": [
        "python developer", "python development"
    ],
    "Java Developer": [
        "java developer", "java development"
    ],
    "Frontend Developer": [
        "frontend developer", "front end developer"
    ],
    "Full Stack Developer": [
        "full stack developer", "full-stack developer"
    ],
    "Backend Developer": [
        "backend developer", "back end developer"
    ],
    "Data Analyst": [
        "data analyst", "data analytics"
    ],
    "Data Scientist": [
        "data scientist", "data science"
    ],
    "Machine Learning Engineer": [
        "machine learning engineer", "ml engineer"
    ],
    "DevOps Engineer": [
        "devops engineer", "devops"
    ],
    "Cloud Engineer": [
        "cloud engineer", "cloud computing engineer"
    ],
    "QA Engineer": [
        "qa engineer", "quality assurance engineer",
        "software tester"
    ]
}


def normalize_text(text):
    return re.sub(r"\s+", " ", (text or "").lower()).strip()


def contains_keyword(text, keyword):
    pattern = (
        r"(?<![a-z0-9])"
        + re.escape(keyword.lower())
        + r"(?![a-z0-9])"
    )
    return re.search(pattern, text) is not None


def identify_job_role(job_description):
    job_text = normalize_text(job_description)

    # First check explicit job titles.
    for role, phrases in ROLE_PHRASES.items():
        if any(phrase in job_text for phrase in phrases):
            return role

    # If no explicit title exists, infer from skill keywords.
    role_scores = {}

    for role, keywords in ROLE_PROFILES.items():
        score = sum(
            1 for keyword in keywords
            if contains_keyword(job_text, keyword)
        )
        role_scores[role] = score

    best_role = max(role_scores, key=role_scores.get)

    if role_scores[best_role] < 2:
        return "General Software Developer"

    return best_role


def analyze_job_role(resume_text, job_description):
    resume = normalize_text(resume_text)
    job = normalize_text(job_description)

    detected_role = identify_job_role(job_description)

    if detected_role not in ROLE_PROFILES:
        return {
            "detected_job_role": detected_role,
            "role_match_percentage": 0,
            "matched_role_skills": [],
            "missing_role_skills": [],
            "role_match_status": "Insufficient role information"
        }

    role_skills = ROLE_PROFILES[detected_role]

    # Consider only role skills that are actually requested
    # in the job description.
    required_skills = [
        skill for skill in role_skills
        if contains_keyword(job, skill)
    ]

    # If the job description has no recognized profile skills,
    # use the full role profile as a fallback.
    if not required_skills:
        required_skills = role_skills

    matched_skills = [
        skill for skill in required_skills
        if contains_keyword(resume, skill)
    ]

    missing_skills = [
        skill for skill in required_skills
        if skill not in matched_skills
    ]

    match_percentage = round(
        (len(matched_skills) / len(required_skills)) * 100,
        2
    ) if required_skills else 0

    if match_percentage >= 75:
        status = "Strong role alignment"
    elif match_percentage >= 50:
        status = "Moderate role alignment"
    elif match_percentage > 0:
        status = "Developing role alignment"
    else:
        status = "Low role alignment"

    return {
        "detected_job_role": detected_role,
        "role_match_percentage": match_percentage,
        "matched_role_skills": matched_skills,
        "missing_role_skills": missing_skills,
        "role_match_status": status,
        "required_role_skill_count": len(required_skills),
        "matched_role_skill_count": len(matched_skills)
    }
