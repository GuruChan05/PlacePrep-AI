
import re


DEGREE_PATTERNS = {
    "B.E.": [
        r"\bB\.?\s*E\.?\b",
        r"\bBachelor of Engineering\b"
    ],
    "B.Tech": [
        r"\bB\.?\s*Tech\b",
        r"\bBachelor of Technology\b"
    ],
    "B.Sc": [
        r"\bB\.?\s*Sc\b",
        r"\bBachelor of Science\b"
    ],
    "BCA": [
        r"\bBCA\b",
        r"\bBachelor of Computer Applications\b"
    ],
    "M.E.": [
        r"\bM\.?\s*E\.?\b",
        r"\bMaster of Engineering\b"
    ],
    "M.Tech": [
        r"\bM\.?\s*Tech\b",
        r"\bMaster of Technology\b"
    ],
    "M.Sc": [
        r"\bM\.?\s*Sc\b",
        r"\bMaster of Science\b"
    ],
    "MCA": [
        r"\bMCA\b",
        r"\bMaster of Computer Applications\b"
    ],
    "MBA": [
        r"\bMBA\b",
        r"\bMaster of Business Administration\b"
    ],
    "Ph.D": [
        r"\bPh\.?\s*D\b",
        r"\bDoctor of Philosophy\b"
    ],
}

DEPARTMENT_KEYWORDS = {
    "Computer Science": [
        "computer science",
        "computer science and engineering",
        "cse"
    ],
    "Information Technology": [
        "information technology",
        "information technology engineering"
    ],
    "Artificial Intelligence": [
        "artificial intelligence",
        "ai and data science",
        "ai & ds"
    ],
    "Electronics and Communication": [
        "electronics and communication",
        "electronics communication engineering",
        "ece"
    ],
    "Electrical and Electronics": [
        "electrical and electronics",
        "eee"
    ],
    "Mechanical Engineering": [
        "mechanical engineering",
        "mechanical"
    ],
    "Civil Engineering": [
        "civil engineering"
    ],
    "Data Science": [
        "data science"
    ],
}

CERTIFICATION_KEYWORDS = [
    "python",
    "java",
    "javascript",
    "full stack development",
    "web development",
    "machine learning",
    "artificial intelligence",
    "data science",
    "aws",
    "amazon web services",
    "azure",
    "google cloud",
    "sql",
    "database management",
    "react",
    "cybersecurity",
    "networking",
    "cloud computing",
    "docker",
    "kubernetes",
    "salesforce",
    "software engineering",
    "agile",
]


def analyze_education(resume_text, job_description):
    text = resume_text or ""
    lower_text = text.lower()
    job_text = (job_description or "").lower()

    degrees = []

    for degree, patterns in DEGREE_PATTERNS.items():
        for pattern in patterns:
            if re.search(pattern, text, re.IGNORECASE):
                degrees.append(degree)
                break

    departments = []

    for department, keywords in DEPARTMENT_KEYWORDS.items():
        if any(keyword in lower_text for keyword in keywords):
            departments.append(department)

    graduation_years = sorted(set(
        re.findall(
            r"\b(?:19|20)\d{2}\b",
            text
        )
    ))

    # Prefer years appearing near education-related words.
    education_years = re.findall(
        r"(?:graduat\w*|passing|expected|education|degree)"
        r".{0,60}?\b((?:19|20)\d{2})\b",
        text,
        re.IGNORECASE
    )

    if education_years:
        graduation_years = sorted(set(education_years))

    education_requirements = []

    for degree in DEGREE_PATTERNS:
        if degree.lower() in job_text:
            education_requirements.append(degree)

    matching_degrees = [
        degree for degree in degrees
        if degree in education_requirements
    ]

    if not education_requirements:
        qualification_status = "Not specified in job description"
    elif matching_degrees:
        qualification_status = "Matching qualification detected"
    elif degrees:
        qualification_status = "Review required"
    else:
        qualification_status = "Qualification not detected"

    return {
        "degrees": degrees,
        "departments": departments,
        "graduation_years": graduation_years,
        "job_required_degrees": education_requirements,
        "matching_degrees": matching_degrees,
        "qualification_status": qualification_status
    }


def analyze_certifications(resume_text, job_description):
    text = resume_text or ""
    lower_text = text.lower()
    job_text = (job_description or "").lower()

    detected = []

    for certification in CERTIFICATION_KEYWORDS:
        pattern = r"(?<![a-z0-9])" + re.escape(certification) + r"(?![a-z0-9])"

        if re.search(pattern, lower_text):
            detected.append(certification)

    relevant = [
        certification for certification in detected
        if certification in job_text
    ]

    return {
        "detected_certifications": detected,
        "job_relevant_certifications": relevant,
        "certification_count": len(detected),
        "relevant_count": len(relevant)
    }
