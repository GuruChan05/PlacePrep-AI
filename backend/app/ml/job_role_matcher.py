
import re


# Common skill names and their alternative spellings.
# These aliases help recognize the same skill in different formats.
SKILL_ALIASES = {
    "javascript": ["javascript", "js", "ecmascript"],
    "typescript": ["typescript", "ts"],
    "react": ["react", "react.js", "reactjs"],
    "next.js": ["next.js", "nextjs"],
    "vue": ["vue", "vue.js", "vuejs"],
    "angular": ["angular"],
    "html": ["html", "html5"],
    "css": ["css", "css3"],
    "node.js": ["node.js", "nodejs"],
    "express.js": ["express.js", "express"],
    "python": ["python"],
    "java": ["java"],
    "c++": ["c++", "cpp"],
    "c#": ["c#", "c sharp"],
    ".net": [".net", "dotnet", "asp.net"],
    "php": ["php"],
    "ruby": ["ruby"],
    "golang": ["golang", "go language"],
    "rust": ["rust"],
    "kotlin": ["kotlin"],
    "swift": ["swift"],
    "django": ["django"],
    "flask": ["flask"],
    "fastapi": ["fastapi", "fast api"],
    "spring boot": ["spring boot"],
    "spring": ["spring framework"],
    "hibernate": ["hibernate"],
    "rest api": ["rest api", "rest apis", "restful api", "restful apis"],
    "graphql": ["graphql"],
    "microservices": ["microservices", "microservice"],
    "sql": ["sql"],
    "postgresql": ["postgresql", "postgres"],
    "mysql": ["mysql"],
    "mongodb": ["mongodb", "mongo db"],
    "sqlite": ["sqlite"],
    "oracle database": ["oracle database", "oracle db"],
    "redis": ["redis"],
    "firebase": ["firebase"],
    "supabase": ["supabase"],
    "machine learning": ["machine learning"],
    "deep learning": ["deep learning"],
    "artificial intelligence": ["artificial intelligence"],
    "natural language processing": [
        "natural language processing",
        "nlp"
    ],
    "computer vision": ["computer vision"],
    "tensorflow": ["tensorflow"],
    "pytorch": ["pytorch"],
    "scikit-learn": ["scikit-learn", "sklearn"],
    "pandas": ["pandas"],
    "numpy": ["numpy"],
    "data analysis": ["data analysis", "data analytics"],
    "data visualization": ["data visualization"],
    "statistics": ["statistics", "statistical analysis"],
    "power bi": ["power bi"],
    "tableau": ["tableau"],
    "excel": ["microsoft excel", "excel"],
    "apache spark": ["apache spark", "pyspark"],
    "hadoop": ["hadoop"],
    "docker": ["docker", "containerization"],
    "kubernetes": ["kubernetes", "k8s"],
    "jenkins": ["jenkins"],
    "ci/cd": [
        "ci/cd",
        "continuous integration",
        "continuous deployment"
    ],
    "git": ["git", "github", "gitlab", "version control"],
    "linux": ["linux"],
    "aws": ["aws", "amazon web services"],
    "azure": ["azure", "microsoft azure"],
    "google cloud": ["google cloud", "gcp"],
    "terraform": ["terraform"],
    "ansible": ["ansible"],
    "networking": [
        "computer networks",
        "networking",
        "network protocols"
    ],
    "cybersecurity": [
        "cybersecurity",
        "cyber security",
        "information security"
    ],
    "penetration testing": ["penetration testing", "pentesting"],
    "ethical hacking": ["ethical hacking"],
    "siem": ["siem"],
    "selenium": ["selenium"],
    "cypress": ["cypress"],
    "playwright": ["playwright"],
    "pytest": ["pytest"],
    "junit": ["junit"],
    "manual testing": ["manual testing"],
    "automation testing": [
        "automation testing",
        "test automation"
    ],
    "software testing": ["software testing", "quality assurance"],
    "agile": ["agile", "scrum"],
    "jira": ["jira"],
    "figma": ["figma"],
    "ui/ux design": ["ui/ux", "ui design", "ux design"],
    "responsive design": ["responsive design"],
    "data structures": ["data structures"],
    "algorithms": ["algorithms"],
    "object-oriented programming": [
        "object-oriented programming",
        "oop",
        "oops"
    ],
    "dbms": ["dbms", "database management systems"],
    "computer networks": ["computer networks"],
    "operating systems": ["operating systems", "operating system"],
    "problem solving": ["problem solving"],
    "project management": ["project management"],
    "business analysis": ["business analysis"],
    "requirements analysis": [
        "requirements analysis",
        "requirement gathering"
    ],
    "technical writing": ["technical writing", "documentation"],
    "salesforce": ["salesforce"],
    "sap": ["sap"],
    "power automate": ["power automate"],
    "robotic process automation": [
        "robotic process automation",
        "rpa"
    ],
    "embedded systems": ["embedded systems"],
    "iot": ["internet of things", "iot"],
    "matlab": ["matlab"]
}


# These clues are used only to suggest a broad role category
# when the job description does not provide a clear job title.
# They are NOT used to calculate the match percentage.
ROLE_CLUES = {
    "Frontend Developer": [
        "react", "javascript", "html", "css", "angular", "vue"
    ],
    "Backend Developer": [
        "node.js", "express.js", "django", "flask",
        "fastapi", "spring boot", "rest api"
    ],
    "Full Stack Developer": [
        "react", "javascript", "html", "css",
        "node.js", "express.js", "rest api"
    ],
    "Python Developer": [
        "python", "django", "flask", "fastapi"
    ],
    "Java Developer": [
        "java", "spring boot", "hibernate"
    ],
    "Data Analyst": [
        "sql", "excel", "power bi", "tableau", "data analysis"
    ],
    "Data Scientist": [
        "python", "machine learning", "statistics",
        "pandas", "scikit-learn"
    ],
    "Machine Learning Engineer": [
        "machine learning", "deep learning",
        "tensorflow", "pytorch"
    ],
    "DevOps Engineer": [
        "docker", "kubernetes", "jenkins", "ci/cd", "terraform"
    ],
    "Cloud Engineer": [
        "aws", "azure", "google cloud", "terraform"
    ],
    "Cybersecurity Analyst": [
        "cybersecurity", "penetration testing", "siem", "linux"
    ],
    "QA Engineer": [
        "selenium", "cypress", "playwright",
        "software testing", "pytest"
    ],
    "UI/UX Designer": [
        "figma", "ui/ux design", "responsive design"
    ]
}


def normalize_text(text):
    text = (text or "").lower()
    text = text.replace("’", "'")
    return re.sub(r"\s+", " ", text).strip()


def contains_phrase(text, phrase):
    """
    Match a complete phrase, avoiding accidental matches
    inside unrelated words.
    """
    phrase = normalize_text(phrase)

    if not phrase:
        return False

    escaped = re.escape(phrase)
    escaped = escaped.replace(r"\ ", r"\s+")

    # Support common plurals, for example API and APIs.
    pattern = (
        r"(?<![a-z0-9])"
        + escaped
        + r"(?:s)?"
        + r"(?![a-z0-9])"
    )

    return re.search(pattern, text) is not None


def extract_skills(text):
    """
    Extract recognized skills from any supplied text.
    No predefined job role is required.
    """
    normalized = normalize_text(text)
    detected_skills = []

    for skill, aliases in SKILL_ALIASES.items():
        if any(
            contains_phrase(normalized, alias)
            for alias in aliases
        ):
            detected_skills.append(skill)

    return detected_skills


def extract_job_title(job_description):
    """
    Identify a job title when it appears in a labelled field.
    Otherwise, look for common developer/engineer/analyst titles.
    """
    lines = [
        re.sub(r"\s+", " ", line).strip()
        for line in (job_description or "").splitlines()
        if line.strip()
    ]

    labelled_patterns = [
        r"(?i)^(?:job\s*title|role|position|designation)"
        r"\s*[:\-]\s*(.+)$",
        r"(?i)^(?:we are hiring|hiring for|job opening for)"
        r"\s+(.+)$"
    ]

    for line in lines[:20]:
        for pattern in labelled_patterns:
            match = re.search(pattern, line)

            if match:
                title = match.group(1).strip(" .:-")

                if 2 <= len(title.split()) <= 10:
                    return title

    title_pattern = re.compile(
        r"\b((?:senior|junior|associate|lead|principal|graduate)"
        r"\s+)?"
        r"([a-zA-Z][a-zA-Z0-9/&+#.-]*"
        r"(?:\s+[a-zA-Z][a-zA-Z0-9/&+#.-]*){0,4})"
        r"\s+(developer|engineer|analyst|scientist|architect|"
        r"designer|consultant|administrator|specialist|tester|manager)"
        r"\b",
        re.IGNORECASE
    )

    for match in title_pattern.finditer(job_description or ""):
        candidate = re.sub(
            r"\s+", " ", match.group(0)
        ).strip(" .:-")

        if len(candidate.split()) <= 7:
            return candidate

    return None


def infer_role_from_skills(job_skills):
    """
    Suggest a general role category if no explicit title exists.
    """
    if not job_skills:
        return "Unspecified Job Role"

    skill_set = set(job_skills)
    scores = {}

    for role, clues in ROLE_CLUES.items():
        overlap = skill_set.intersection(clues)

        if overlap:
            scores[role] = len(overlap)

    frontend_skills = {
        "react", "javascript", "html", "css", "angular", "vue"
    }

    backend_skills = {
        "node.js", "express.js", "django", "flask",
        "fastapi", "spring boot", "rest api"
    }

    frontend_count = len(skill_set.intersection(frontend_skills))
    backend_count = len(skill_set.intersection(backend_skills))

    if frontend_count >= 2 and backend_count >= 2:
        return "Full Stack Developer"

    if not scores:
        return "Specialized Technical Role"

    return max(scores, key=scores.get)


def identify_job_role(job_description):
    """
    Use the supplied job title if available.
    Otherwise infer a broad category from job skills.
    """
    explicit_title = extract_job_title(job_description)

    if explicit_title:
        return explicit_title

    return infer_role_from_skills(
        extract_skills(job_description)
    )


def analyze_job_role(resume_text, job_description):
    """
    Dynamically compare resume skills with skills found
    in the actual job description.

    The job title does not need to exist in a fixed database.
    """

    detected_role = identify_job_role(job_description)

    resume_skills = extract_skills(resume_text)
    job_skills = extract_skills(job_description)

    resume_skill_set = set(resume_skills)

    matched_skills = [
        skill
        for skill in job_skills
        if skill in resume_skill_set
    ]

    missing_skills = [
        skill
        for skill in job_skills
        if skill not in resume_skill_set
    ]

    if not job_skills:
        return {
            "detected_job_role": detected_role,
            "role_match_percentage": 0,
            "matched_role_skills": [],
            "missing_role_skills": [],
            "role_match_status": (
                "Insufficient job-description skill information"
            ),
            "required_role_skill_count": 0,
            "matched_role_skill_count": 0,
            "resume_detected_role_skills": resume_skills,
            "job_detected_role_skills": [],
            "role_analysis_method": (
                "dynamic_job_description_skill_analysis"
            ),
            "role_analysis_note": (
                "No recognized skills were found in the job description. "
                "Provide the job responsibilities and required skills "
                "for a meaningful comparison."
            )
        }

    match_percentage = round(
        len(matched_skills) / len(job_skills) * 100,
        2
    )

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
        "required_role_skill_count": len(job_skills),
        "matched_role_skill_count": len(matched_skills),
        "resume_detected_role_skills": resume_skills,
        "job_detected_role_skills": job_skills,
        "role_analysis_method": (
            "dynamic_job_description_skill_analysis"
        ),
        "role_analysis_note": (
            "The role match is calculated from skills extracted "
            "from the supplied job description, not from a fixed "
            "job-role profile."
        )
    }
