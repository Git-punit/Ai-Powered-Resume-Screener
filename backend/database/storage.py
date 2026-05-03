import json
import os
from typing import List, Optional, Dict, Any
from datetime import datetime
from collections import Counter

from models.schemas import AnalysisResult, DashboardStats, CandidateScore

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
SESSIONS_FILE = os.path.join(DATA_DIR, "sessions.json")


class Database:
    """Simple file-based JSON storage for sessions."""

    def __init__(self):
        os.makedirs(DATA_DIR, exist_ok=True)
        if not os.path.exists(SESSIONS_FILE):
            with open(SESSIONS_FILE, "w") as f:
                json.dump([], f)

    def _load_sessions(self) -> List[dict]:
        try:
            with open(SESSIONS_FILE, "r") as f:
                return json.load(f)
        except Exception:
            return []

    def _save_sessions(self, sessions: List[dict]):
        with open(SESSIONS_FILE, "w") as f:
            json.dump(sessions, f, indent=2, default=str)

    def save_session(self, result: AnalysisResult):
        sessions = self._load_sessions()
        session_dict = result.model_dump()
        # Check if session already exists (update)
        for i, s in enumerate(sessions):
            if s.get("session_id") == result.session_id:
                sessions[i] = session_dict
                self._save_sessions(sessions)
                return
        sessions.append(session_dict)
        self._save_sessions(sessions)

    def get_session(self, session_id: str) -> Optional[AnalysisResult]:
        sessions = self._load_sessions()
        for s in sessions:
            if s.get("session_id") == session_id:
                return AnalysisResult(**s)
        return None

    def get_all_sessions(self) -> List[dict]:
        sessions = self._load_sessions()
        # Return summary (without full candidate details for list view)
        return [
            {
                "session_id": s.get("session_id"),
                "job_title": s.get("job_title"),
                "total_analyzed": s.get("total_analyzed", 0),
                "analyzed_at": s.get("analyzed_at"),
                "top_candidate": s.get("candidates", [{}])[0].get("candidate_name", "N/A") if s.get("candidates") else "N/A",
                "top_score": s.get("candidates", [{}])[0].get("overall_score", 0) if s.get("candidates") else 0,
            }
            for s in sorted(sessions, key=lambda x: x.get("analyzed_at", ""), reverse=True)
        ]

    def delete_session(self, session_id: str) -> bool:
        sessions = self._load_sessions()
        new_sessions = [s for s in sessions if s.get("session_id") != session_id]
        if len(new_sessions) == len(sessions):
            return False
        self._save_sessions(new_sessions)
        return True

    def update_candidate(self, session_id: str, candidate_id: str, updates: dict) -> Optional[dict]:
        """Apply recruiter edits to a specific candidate within a session."""
        sessions = self._load_sessions()
        for session in sessions:
            if session.get("session_id") != session_id:
                continue
            for candidate in session.get("candidates", []):
                if candidate.get("id") != candidate_id:
                    continue
                # Apply only provided fields
                for key, value in updates.items():
                    if value is not None:
                        candidate[key] = value
                candidate["is_edited"] = True
                self._save_sessions(sessions)
                return candidate
        return None

    def get_dashboard_stats(self) -> DashboardStats:
        sessions = self._load_sessions()

        if not sessions:
            return DashboardStats()

        all_candidates = []
        all_skills = []

        for session in sessions:
            candidates = session.get("candidates", [])
            all_candidates.extend(candidates)
            for skill in session.get("required_skills", []):
                all_skills.append(skill)

        total_resumes = len(all_candidates)
        avg_score = 0
        if all_candidates:
            avg_score = round(sum(c.get("overall_score", 0) for c in all_candidates) / total_resumes, 1)

        # Score distribution
        buckets = {"0-20": 0, "21-40": 0, "41-60": 0, "61-80": 0, "81-100": 0}
        for c in all_candidates:
            score = c.get("overall_score", 0)
            if score <= 20:
                buckets["0-20"] += 1
            elif score <= 40:
                buckets["21-40"] += 1
            elif score <= 60:
                buckets["41-60"] += 1
            elif score <= 80:
                buckets["61-80"] += 1
            else:
                buckets["81-100"] += 1

        score_distribution = [{"range": k, "count": v} for k, v in buckets.items()]

        # Top demanded skills
        skill_counter = Counter(all_skills)
        top_skills = [{"skill": k, "count": v} for k, v in skill_counter.most_common(10)]

        recent = sorted(sessions, key=lambda x: x.get("analyzed_at", ""), reverse=True)[:5]
        recent_sessions = []
        for s in recent:
            candidates = s.get("candidates", [])
            scores = [c.get("overall_score", 0) for c in candidates]
            avg = round(sum(scores) / len(scores), 1) if scores else 0
            top = candidates[0] if candidates else {}
            recent_sessions.append({
                "session_id": s.get("session_id"),
                "job_title": s.get("job_title"),
                "total_analyzed": s.get("total_analyzed", 0),
                "analyzed_at": s.get("analyzed_at"),
                "top_score": top.get("overall_score", 0),
                "avg_score": avg,
                "top_candidate": top.get("candidate_name", "N/A"),
                "required_skills": s.get("required_skills", [])[:3],
            })

        return DashboardStats(
            total_sessions=len(sessions),
            total_resumes_analyzed=total_resumes,
            average_score=avg_score,
            top_skills_demand=top_skills,
            score_distribution=score_distribution,
            recent_sessions=recent_sessions
        )


# Singleton instance
db = Database()
