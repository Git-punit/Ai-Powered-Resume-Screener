import os
import json
import re
from typing import Dict, Any

from models.schemas import JobDescription

# Try to import OpenAI
try:
    from openai import AsyncOpenAI
    HAS_OPENAI = True
except ImportError:
    HAS_OPENAI = False

# Try to import Anthropic
try:
    import anthropic
    HAS_ANTHROPIC = True
except ImportError:
    HAS_ANTHROPIC = False


ANALYSIS_PROMPT_TEMPLATE = """
You are an expert HR recruiter and resume coach. Analyze the following resume against the job description.

JOB TITLE: {job_title}

JOB DESCRIPTION:
{job_description}

REQUIRED SKILLS: {required_skills}

RESUME TEXT:
{resume_text}

Provide your analysis as valid JSON ONLY (no markdown, no extra text):
{{
    "candidate_name": "Full name from resume or 'Unknown'",
    "overall_score": <integer 0-100, holistic fit for the role>,
    "experience_score": <integer 0-100>,
    "skills_score": <integer 0-100>,
    "education_score": <integer 0-100>,
    "years_of_experience": <number>,
    "education_level": "e.g. Bachelor's in Computer Science",
    "found_skills": ["skill1", "skill2"],
    "strengths": ["strength1", "strength2", "strength3"],
    "weaknesses": ["weakness1", "weakness2"],
    "summary": "2-3 sentence professional assessment of candidate fit",
    "recommendation": "STRONG_HIRE | HIRE | MAYBE | REJECT — with a brief reason",
    "improvement_suggestions": [
        "Specific action the candidate can take to improve this resume for this role. Be direct and concrete.",
        "e.g. 'Quantify your achievements — replace vague statements with metrics (e.g. Improved load time by 40%)'",
        "e.g. 'Add a Projects section showcasing hands-on {job_title} work'",
        "e.g. 'List your AWS certifications explicitly — the job requires cloud experience'",
        "e.g. 'Your summary is too generic. Tailor it to mention {job_title} experience directly'",
        "Add 4-6 specific, actionable suggestions relevant to THIS resume and THIS job"
    ]
}}
"""


def _extract_json_from_response(text: str) -> dict:
    """Extract JSON from LLM response text."""
    # Try to find JSON block in the response
    json_match = re.search(r'\{[\s\S]*\}', text)
    if json_match:
        try:
            return json.loads(json_match.group())
        except json.JSONDecodeError:
            pass

    # Try to parse the whole text as JSON
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # Return a default structure
    return {
        "candidate_name": "Unknown",
        "overall_score": 50,
        "experience_score": 50,
        "skills_score": 50,
        "education_score": 50,
        "years_of_experience": 0,
        "education_level": "Unknown",
        "found_skills": [],
        "strengths": ["Resume provided"],
        "weaknesses": ["Analysis unavailable"],
        "summary": "Could not fully analyze resume",
        "recommendation": "MAYBE - Manual review required"
    }


def _get_mock_analysis(resume_text: str, job_desc: JobDescription) -> dict:
    """
    Generate a mock analysis when no API key is available.
    Uses keyword matching to produce scores.
    """
    text_lower = resume_text.lower()

    # Count found skills
    found_skills = [skill for skill in job_desc.required_skills
                    if skill.lower() in text_lower]

    # Simple scoring based on keyword presence
    skills_score = min(100, (len(found_skills) / max(len(job_desc.required_skills), 1)) * 100)

    # Look for experience indicators
    exp_years = 0
    exp_match = re.search(r'(\d+)\+?\s*years?\s*(?:of\s+)?experience', text_lower)
    if exp_match:
        exp_years = int(exp_match.group(1))

    experience_score = min(100, exp_years * 12)

    # Education scoring
    education_score = 60
    if any(term in text_lower for term in ['phd', 'doctorate', 'ph.d']):
        education_score = 95
    elif any(term in text_lower for term in ["master's", 'msc', 'm.sc', 'mba', 'ms ']):
        education_score = 85
    elif any(term in text_lower for term in ["bachelor's", 'bsc', 'b.sc', 'be ', 'b.e', 'btech', 'b.tech']):
        education_score = 75

    overall_score = int(skills_score * 0.4 + experience_score * 0.35 + education_score * 0.25)

    # Extract candidate name (first non-empty line)
    lines = [l.strip() for l in resume_text.split('\n') if l.strip()]
    candidate_name = lines[0] if lines else "Unknown"
    if len(candidate_name) > 40 or '@' in candidate_name:
        candidate_name = "Unknown"

    recommendation = "REJECT"
    if overall_score >= 80:
        recommendation = "STRONG_HIRE"
    elif overall_score >= 65:
        recommendation = "HIRE"
    elif overall_score >= 45:
        recommendation = "MAYBE"

    missing = [s for s in job_desc.required_skills if s not in found_skills]
    suggestions = []
    if missing:
        suggestions.append(f"Add these missing skills to your resume: {', '.join(missing[:4])}")
    suggestions += [
        "Quantify your achievements with metrics (e.g. 'Reduced load time by 35%')",
        f"Tailor your professional summary to specifically mention the {job_desc.title} role",
        "Add a 'Key Projects' section with links to GitHub or live demos",
        "Ensure your most relevant experience is listed first with clear impact statements",
        "Include any relevant certifications prominently near the top of your resume",
    ]

    return {
        "candidate_name": candidate_name,
        "overall_score": overall_score,
        "experience_score": int(experience_score),
        "skills_score": int(skills_score),
        "education_score": education_score,
        "years_of_experience": exp_years,
        "education_level": "Detected from resume",
        "found_skills": found_skills,
        "strengths": [
            f"Matched {len(found_skills)} of {len(job_desc.required_skills)} required skills",
            "Professional resume structure",
            "Relevant background detected"
        ],
        "weaknesses": [
            f"Missing {len(job_desc.required_skills) - len(found_skills)} required skills",
            "Detailed AI analysis unavailable (no API key)"
        ],
        "summary": f"Candidate matches {int(skills_score)}% of required skills for the {job_desc.title} role. Manual review recommended for detailed assessment.",
        "recommendation": f"{recommendation} - Based on keyword matching analysis",
        "improvement_suggestions": suggestions[:6]
    }


async def analyze_resume(resume_text: str, job_desc: JobDescription) -> Dict[str, Any]:
    """
    Analyze a resume using OpenAI GPT or Anthropic Claude.
    Falls back to mock analysis if no API keys are configured.
    """
    openai_key = os.getenv("OPENAI_API_KEY", "")
    anthropic_key = os.getenv("ANTHROPIC_API_KEY", "")

    prompt = ANALYSIS_PROMPT_TEMPLATE.format(
        job_title=job_desc.title,
        job_description=job_desc.description,
        required_skills=", ".join(job_desc.required_skills),
        resume_text=resume_text[:4000]  # Limit tokens
    )

    # Try OpenAI first
    if openai_key and openai_key != "your-openai-api-key-here" and HAS_OPENAI:
        try:
            client = AsyncOpenAI(api_key=openai_key)
            response = await client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You are an expert HR recruiter. Always respond with valid JSON only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.1,
                max_tokens=1000,
                response_format={"type": "json_object"}
            )
            result_text = response.choices[0].message.content
            return _extract_json_from_response(result_text)
        except Exception as e:
            print(f"OpenAI error: {e}")

    # Try Anthropic Claude
    if anthropic_key and anthropic_key != "your-anthropic-api-key-here" and HAS_ANTHROPIC:
        try:
            client = anthropic.AsyncAnthropic(api_key=anthropic_key)
            message = await client.messages.create(
                model="claude-3-haiku-20240307",
                max_tokens=1000,
                messages=[
                    {"role": "user", "content": prompt}
                ]
            )
            result_text = message.content[0].text
            return _extract_json_from_response(result_text)
        except Exception as e:
            print(f"Anthropic error: {e}")

    # Fall back to mock analysis
    print("No API key configured. Using mock analysis.")
    return _get_mock_analysis(resume_text, job_desc)
