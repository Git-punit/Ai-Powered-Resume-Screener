import re
from typing import List, Dict, Any


def normalize_text(text: str) -> str:
    """Convert to lowercase, replace separators with spaces."""
    return re.sub(r'[_\-/\\|,]', ' ', text.lower())


def keyword_matching(resume_text: str, required_skills: List[str], job_description: str) -> Dict[str, Any]:
    """
    Match required skills against resume text.
    Returns match percentage, matched, and missing skills.
    """
    if not required_skills:
        return {"match_percentage": 0, "matched": [], "missing": [], "total": 0}

    resume_normalized = normalize_text(resume_text)
    matched = []
    missing = []

    for skill in required_skills:
        skill_normalized = normalize_text(skill)
        # Try exact phrase match first
        if skill_normalized in resume_normalized:
            matched.append(skill)
        else:
            # Try individual words match (for multi-word skills)
            skill_words = skill_normalized.split()
            if len(skill_words) > 1:
                if all(word in resume_normalized for word in skill_words if len(word) > 2):
                    matched.append(skill)
                else:
                    missing.append(skill)
            else:
                # Check for variations (plurals, partial matches)
                pattern = r'\b' + re.escape(skill_normalized) + r'[s]?\b'
                if re.search(pattern, resume_normalized):
                    matched.append(skill)
                else:
                    missing.append(skill)

    match_percentage = round((len(matched) / len(required_skills)) * 100, 1)

    return {
        "match_percentage": match_percentage,
        "matched": matched,
        "missing": missing,
        "total": len(required_skills)
    }


def skill_gap_analysis(resume_text: str, required_skills: List[str], found_skills: List[str]) -> List[str]:
    """
    Identify specific skill gaps between what's required and what's found.
    """
    resume_normalized = normalize_text(resume_text)
    gaps = []

    for skill in required_skills:
        skill_lower = skill.lower()
        # Check if skill appears in LLM-found skills
        in_found = any(skill_lower in s.lower() or s.lower() in skill_lower
                       for s in found_skills)

        # Check if skill appears in resume text
        in_resume = normalize_text(skill) in resume_normalized

        if not in_found and not in_resume:
            gaps.append(skill)

    return gaps


def extract_common_tech_skills(resume_text: str) -> List[str]:
    """
    Extract commonly recognized tech skills from resume text.
    """
    common_skills = [
        # Programming Languages
        "Python", "JavaScript", "TypeScript", "Java", "C++", "C#", "Go", "Rust",
        "Ruby", "PHP", "Swift", "Kotlin", "Scala", "R", "MATLAB",
        # Web
        "React", "Vue", "Angular", "Node.js", "FastAPI", "Django", "Flask",
        "Express", "Next.js", "HTML", "CSS", "REST API", "GraphQL",
        # Data & ML
        "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "Scikit-learn",
        "Pandas", "NumPy", "Spark", "Hadoop", "NLP", "Computer Vision",
        # Cloud & DevOps
        "AWS", "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "CI/CD",
        "Jenkins", "GitHub Actions", "Linux",
        # Databases
        "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch",
        "DynamoDB", "Firebase",
        # Other
        "Git", "Agile", "Scrum", "Microservices", "System Design"
    ]

    resume_normalized = normalize_text(resume_text)
    found = []

    for skill in common_skills:
        if normalize_text(skill) in resume_normalized:
            found.append(skill)

    return found
