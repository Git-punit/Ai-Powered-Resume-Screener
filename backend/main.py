import os
import json
import re
import uuid
from datetime import datetime
from typing import List, Optional
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, File, UploadFile, Form, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import uvicorn

from services.pdf_parser import extract_text_from_pdf
from services.llm_service import analyze_resume
from services.keyword_service import keyword_matching, skill_gap_analysis
from services.latex_service import generate_latex_resume
from models.schemas import (
    AnalysisResult, CandidateScore, JobDescription,
    AnalysisRequest, DashboardStats, CandidateUpdate
)
from database.storage import db

app = FastAPI(
    title="AI Resume Screener API",
    description="AI-powered resume screening, scoring, and skill gap analysis",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # Allow all origins (covers any Vite port)
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {"message": "AI Resume Screener API is running", "version": "1.0.0"}


@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


@app.post("/api/analyze", response_model=AnalysisResult)
async def analyze_resume_endpoint(
    job_description: str = Form(...),
    job_title: str = Form(...),
    required_skills: str = Form(...),
    resume_files: List[UploadFile] = File(...),
    background_tasks: BackgroundTasks = BackgroundTasks()
):
    """
    Upload one or more resume PDFs along with a job description
    to get AI-powered scoring and analysis.
    """
    if not resume_files:
        raise HTTPException(status_code=400, detail="At least one resume file is required")

    if len(resume_files) > 10:
        raise HTTPException(status_code=400, detail="Maximum 10 resumes per batch")

    # Parse required skills
    skills_list = [s.strip() for s in required_skills.split(",") if s.strip()]

    job_desc_obj = JobDescription(
        title=job_title,
        description=job_description,
        required_skills=skills_list
    )

    candidates: List[CandidateScore] = []
    errors = []

    for resume_file in resume_files:
        if not resume_file.filename.lower().endswith(".pdf"):
            errors.append(f"{resume_file.filename}: Only PDF files are supported")
            continue

        try:
            # Read PDF content
            pdf_content = await resume_file.read()
            resume_text = extract_text_from_pdf(pdf_content)

            if not resume_text or len(resume_text) < 50:
                errors.append(f"{resume_file.filename}: Could not extract text from PDF")
                continue

            # Keyword matching
            keyword_result = keyword_matching(resume_text, skills_list, job_description)

            # LLM analysis
            llm_result = await analyze_resume(resume_text, job_desc_obj)

            # Skill gap analysis
            gaps = skill_gap_analysis(resume_text, skills_list, llm_result.get("found_skills", []))

            candidate = CandidateScore(
                id=str(uuid.uuid4()),
                filename=resume_file.filename,
                candidate_name=llm_result.get("candidate_name", "Unknown"),
                overall_score=llm_result.get("overall_score", 0),
                experience_score=llm_result.get("experience_score", 0),
                skills_score=llm_result.get("skills_score", 0),
                education_score=llm_result.get("education_score", 0),
                keyword_match_score=keyword_result["match_percentage"],
                matched_keywords=keyword_result["matched"],
                missing_keywords=keyword_result["missing"],
                skill_gaps=gaps,
                strengths=llm_result.get("strengths", []),
                weaknesses=llm_result.get("weaknesses", []),
                summary=llm_result.get("summary", ""),
                recommendation=llm_result.get("recommendation", ""),
                years_of_experience=llm_result.get("years_of_experience", 0),
                education_level=llm_result.get("education_level", ""),
                top_skills=llm_result.get("found_skills", []),
                improvement_suggestions=llm_result.get("improvement_suggestions", []),
                analyzed_at=datetime.utcnow().isoformat()
            )
            candidates.append(candidate)

        except Exception as e:
            errors.append(f"{resume_file.filename}: {str(e)}")

    if not candidates and errors:
        raise HTTPException(status_code=422, detail={"errors": errors})

    # Sort by overall score descending
    candidates.sort(key=lambda x: x.overall_score, reverse=True)

    # Assign ranks
    for i, candidate in enumerate(candidates):
        candidate.rank = i + 1

    session_id = str(uuid.uuid4())
    result = AnalysisResult(
        session_id=session_id,
        job_title=job_title,
        job_description=job_description,
        required_skills=skills_list,
        candidates=candidates,
        total_analyzed=len(candidates),
        errors=errors,
        analyzed_at=datetime.utcnow().isoformat()
    )

    # Store in DB
    db.save_session(result)

    return result


@app.get("/api/sessions", response_model=List[dict])
async def get_sessions():
    """Get all past analysis sessions."""
    return db.get_all_sessions()


@app.get("/api/sessions/{session_id}", response_model=AnalysisResult)
async def get_session(session_id: str):
    """Get a specific analysis session."""
    session = db.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@app.delete("/api/sessions/{session_id}")
async def delete_session(session_id: str):
    """Delete a session."""
    success = db.delete_session(session_id)
    if not success:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"message": "Session deleted successfully"}


@app.patch("/api/sessions/{session_id}/candidates/{candidate_id}")
async def update_candidate(
    session_id: str,
    candidate_id: str,
    updates: CandidateUpdate
):
    """
    Recruiter edits: update notes, verdict, score override, tags, or name for a candidate.
    """
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    result = db.update_candidate(session_id, candidate_id, update_data)
    if not result:
        raise HTTPException(status_code=404, detail="Session or candidate not found")
    return result


@app.get("/api/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats():
    """Get aggregated dashboard statistics."""
    return db.get_dashboard_stats()


class LatexRequest(BaseModel):
    job_title: str
    job_description: str
    required_skills: List[str] = []


@app.post("/api/generate-latex")
async def generate_latex_endpoint(request: LatexRequest):
    """
    Generate a professional LaTeX resume template tailored to the given job.
    """
    if not request.job_title.strip():
        raise HTTPException(status_code=400, detail="Job title is required")
    if not request.job_description.strip():
        raise HTTPException(status_code=400, detail="Job description is required")

    latex_code = await generate_latex_resume(
        job_title=request.job_title,
        job_description=request.job_description,
        required_skills=request.required_skills
    )
    return {"latex": latex_code, "job_title": request.job_title}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
