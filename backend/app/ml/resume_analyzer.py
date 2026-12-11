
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


def extract_resume_section(text, section_names):
    """
    Extract text belonging to a resume section.
    Stops when another recognized section heading appears.
    """
    lines = [line.strip() for line in text.splitlines() if line.strip()]

    normalized_names = [
        name.lower() for name in section_names
    ]

    other_headings = [
        "education",
        "skills",
        "technical skills",
        "projects",
        "personal projects",
        "academic projects",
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
        "objective"
    ]

    found_section = False
    collected = []

    for line in lines:
        heading = re.sub(r"[:\-\s]+$", "", line.lower()).strip()

        is_heading = (
            len(heading) < 60
            and heading in other_headings
        )

        if not found_section:
            if heading in normalized_names:
                found_section = True
            continue

        if is_heading:
            break

        collected.append(line)

    return "\n".join(collected)


def extract_evidence(text, keywords):
    """
    Find resume lines containing relevant evidence keywords.
    These are evidence snippets, not proof of experience.
    """
    results = []

    for line in text.splitlines():
        cleaned = line.strip()

        if len(cleaned) < 15:
            continue

        normalized = cleaned.lower()

        if any(keyword in normalized for keyword in keywords):
            results.append(cleaned)

    return results[:8]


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
    project_analysis = analyze_projects(resume_text)
    experience_analysis = analyze_experience(resume_text)
    return {
        "section_found": bool(experience_section.strip()),
        "evidence_count": len(evidence),
        "evidence": evidence,
        "project_analysis": project_analysis,
        "experience_analysis": experience_analysis,
        "analysis_version": "2.0",
    }