from pydantic import BaseModel, Field
from typing import List, Optional


class JobDescription(BaseModel):
    title: str
    description: str
    required_skills: List[str] = []


class CandidateScore(BaseModel):
    id: str
    filename: str
    candidate_name: str = "Unknown"
    rank: int = 0
    overall_score: float = Field(ge=0, le=100)
    experience_score: float = Field(ge=0, le=100)
    skills_score: float = Field(ge=0, le=100)
    education_score: float = Field(ge=0, le=100)
    keyword_match_score: float = Field(ge=0, le=100)
    matched_keywords: List[str] = []
    missing_keywords: List[str] = []
    skill_gaps: List[str] = []
    strengths: List[str] = []
    weaknesses: List[str] = []
    summary: str = ""
    recommendation: str = ""
    years_of_experience: float = 0
    education_level: str = ""
    top_skills: List[str] = []
    analyzed_at: str = ""
    improvement_suggestions: List[str] = []   # AI resume improvement tips

    # --- Recruiter-editable fields ---
    recruiter_notes: str = ""
    recruiter_verdict: str = ""          # overrides AI recommendation
    score_override: Optional[float] = None  # manual score override (0–100)
    tags: List[str] = []                 # custom labels e.g. "shortlisted", "phone screen"
    is_edited: bool = False


class CandidateUpdate(BaseModel):
    """Payload for recruiter edits on a candidate."""
    recruiter_notes: Optional[str] = None
    recruiter_verdict: Optional[str] = None
    score_override: Optional[float] = Field(default=None, ge=0, le=100)
    tags: Optional[List[str]] = None
    candidate_name: Optional[str] = None


class AnalysisResult(BaseModel):
    session_id: str
    job_title: str
    job_description: str
    required_skills: List[str] = []
    candidates: List[CandidateScore] = []
    total_analyzed: int = 0
    errors: List[str] = []
    analyzed_at: str = ""


class DashboardStats(BaseModel):
    total_sessions: int = 0
    total_resumes_analyzed: int = 0
    average_score: float = 0
    top_skills_demand: List[dict] = []
    score_distribution: List[dict] = []
    recent_sessions: List[dict] = []


class AnalysisRequest(BaseModel):
    job_description: str
    job_title: str
    required_skills: List[str]
