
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
        "information technology"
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


SECTION_HEADINGS = [
    "career objective",
    "professional summary",
    "summary",
    "education",
    "technical skills",
    "skills",
    "projects",
    "experience",
    "work experience",
    "internship",
    "certifications",
    "certificates",
    "additional information",
    "achievements",
    "interests"
]


def extract_section(text, target_heading):
    """
    Extract a resume section even when PDF text extraction
    places multiple headings on the same line.
    """

    text = text or ""

    heading_pattern = re.compile(
        r"(?<![a-z])" + re.escape(target_heading) + r"(?![a-z])",
        re.IGNORECASE
    )

    match = heading_pattern.search(text)

    if not match:
        return ""

    start = match.end()
    end = len(text)

    for heading in SECTION_HEADINGS:
        if heading.lower() == target_heading.lower():
            continue

        next_pattern = re.compile(
            r"(?<![a-z])" + re.escape(heading) + r"(?![a-z])",
            re.IGNORECASE
        )

        next_match = next_pattern.search(text, start)

        if next_match:
            end = min(end, next_match.start())

    return text[start:end].strip()


def analyze_education(resume_text, job_description):
    text = resume_text or ""
    lower_text = text.lower()
    job_text = (job_description or "").lower()

    education_section = extract_section(text, "education")

    if not education_section:
        education_section = text

    degrees = []

    for degree, patterns in DEGREE_PATTERNS.items():
        for pattern in patterns:
            if re.search(pattern, education_section, re.IGNORECASE):
                degrees.append(degree)
                break

    departments = []

    for department, keywords in DEPARTMENT_KEYWORDS.items():
        if any(keyword in lower_text for keyword in keywords):
            departments.append(department)

    
    # Detect education date ranges, including month names.
    date_ranges = re.findall(
        r"\b((?:19|20)\d{2})\s*[-–—]\s*"
        r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)?"
        r"\s*((?:19|20)\d{2})\b",
        education_section,
        re.IGNORECASE
    )

    if date_ranges:
        graduation_years = sorted(set(
            end_year for _, end_year in date_ranges
        ))
    else:
        all_years = re.findall(
            r"\b(?:19|20)\d{2}\b",
            education_section
        )
        graduation_years = sorted(set(all_years))[-1:]


    education_requirements = []

    for degree, patterns in DEGREE_PATTERNS.items():
        for pattern in patterns:
            if re.search(pattern, job_text, re.IGNORECASE):
                education_requirements.append(degree)
                break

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
    job_text = (job_description or "").lower()

    certification_section = extract_section(text, "certifications")

    if not certification_section:
        certification_section = extract_section(text, "certificates")

    detected = []

    if certification_section:
        # Split certification entries using common bullet separators.
        entries = re.split(
            r"[\n•●▪]+|(?<!\w)[–—](?!\w)",
            certification_section
        )

        for entry in entries:
            entry = re.sub(r"\s+", " ", entry).strip(" -–—\t")

            if not entry:
                continue

            # Only retain actual credential/certificate entries.
            credential_indicators = [
                "certification",
                "certificate",
                "credential",
                "certified",
                "agentblazer",
                "agent blazer"
            ]

            if any(
                indicator in entry.lower()
                for indicator in credential_indicators
            ):
                detected.append(entry)

    # Remove duplicate entries while preserving order.
    detected = list(dict.fromkeys(detected))

    relevant = [
        certification
        for certification in detected
        if any(
            word in job_text
            for word in re.findall(r"[a-z0-9+#.]+", certification.lower())
            if len(word) > 2
        )
    ]

    return {
        "detected_certifications": detected,
        "job_relevant_certifications": relevant,
        "certification_count": len(detected),
        "relevant_count": len(relevant)
    }
