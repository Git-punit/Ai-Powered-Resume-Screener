import { useEffect, useState, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Trophy, ChevronRight, CheckCircle, XCircle,
  ArrowLeft, Award, AlertTriangle, ThumbsUp,
  Pencil, Save, X, Tag, StickyNote, Sliders,
  Check, Loader2
} from 'lucide-react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer, Tooltip
} from 'recharts'
import api from '../api'
import { useToast } from '../components/Toast'
import './Results.css'

/* ── Score ring SVG ──────────────────────────────────────── */
function ScoreRing({ score, size = 80 }) {
  const radius = (size - 10) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference
  const color = score >= 75 ? '#4ade80' : score >= 50 ? '#fbbf24' : '#f87171'
  return (
    <svg width={size} height={size} className="score-svg">
      <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={8} />
      <circle
        cx={size/2} cy={size/2} r={radius}
        fill="none" stroke={color} strokeWidth={8}
        strokeDasharray={circumference} strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size/2} ${size/2})`}
        style={{ transition: 'stroke-dashoffset 1s ease' }}
      />
      <text x={size/2} y={size/2} textAnchor="middle" dominantBaseline="middle"
        fill={color} fontSize={size < 70 ? 14 : 18} fontWeight={700} fontFamily="Bricolage Grotesque, sans-serif">
        {Math.round(score)}
      </text>
    </svg>
  )
}

/* ── Recommendation badge ────────────────────────────────── */
const REC_CONFIG = {
  'STRONG_HIRE': { label: 'Strong Hire', cls: 'rec-strong', icon: Award },
  'HIRE':        { label: 'Hire',        cls: 'rec-hire',   icon: ThumbsUp },
  'MAYBE':       { label: 'Maybe',       cls: 'rec-maybe',  icon: AlertTriangle },
  'REJECT':      { label: 'Reject',      cls: 'rec-reject', icon: XCircle },
}

function RecommendationBadge({ rec }) {
  const key = Object.keys(REC_CONFIG).find(k => rec?.toUpperCase().includes(k)) || 'MAYBE'
  const { label, cls, icon: Icon } = REC_CONFIG[key]
  return (
    <span className={`rec-badge ${cls}`}>
      <Icon size={11} />
      {label}
    </span>
  )
}

/* ── Editable Recruiter Panel ────────────────────────────── */
const VERDICTS = ['STRONG_HIRE', 'HIRE', 'MAYBE', 'REJECT']
const COMMON_TAGS = ['Shortlisted', 'Phone Screen', 'On Hold', 'Rejected', 'Offer Made', 'Second Round']

function RecruiterPanel({ candidate, sessionId, onSaved }) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notes, setNotes] = useState(candidate.recruiter_notes || '')
  const [verdict, setVerdict] = useState(candidate.recruiter_verdict || '')
  const [scoreOverride, setScoreOverride] = useState(
    candidate.score_override != null ? String(candidate.score_override) : ''
  )
  const [tags, setTags] = useState(candidate.tags || [])
  const [name, setName] = useState(candidate.candidate_name || '')
  const toast = useToast()

  const toggleTag = (tag) => {
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload = {
        recruiter_notes: notes || null,
        recruiter_verdict: verdict || null,
        score_override: scoreOverride !== '' ? parseFloat(scoreOverride) : null,
        tags,
        candidate_name: name || null,
      }
      const res = await api.patch(
        `/sessions/${sessionId}/candidates/${candidate.id}`,
        payload
      )
      onSaved(res.data)
      setEditing(false)
      toast('Changes saved!', 'success')
    } catch {
      toast('Failed to save changes', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setNotes(candidate.recruiter_notes || '')
    setVerdict(candidate.recruiter_verdict || '')
    setScoreOverride(candidate.score_override != null ? String(candidate.score_override) : '')
    setTags(candidate.tags || [])
    setName(candidate.candidate_name || '')
    setEditing(false)
  }

  const displayVerdict = candidate.recruiter_verdict || ''
  const displayNotes = candidate.recruiter_notes || ''
  const displayTags = candidate.tags || []

  return (
    <div className="recruiter-panel">
      {/* Panel header */}
      <div className="recruiter-panel-header">
        <div className="recruiter-panel-title">
          <StickyNote size={15} />
          Recruiter Notes
          {candidate.is_edited && (
            <span className="edited-badge">
              <Pencil size={9} /> Edited
            </span>
          )}
        </div>
        {!editing ? (
          <button className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>
            <Pencil size={13} /> Edit
          </button>
        ) : (
          <div className="flex gap-2">
            <button className="btn btn-secondary btn-sm" onClick={handleCancel} disabled={saving}>
              <X size={13} /> Cancel
            </button>
            <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              Save
            </button>
          </div>
        )}
      </div>

      {editing ? (
        /* ── Edit mode ── */
        <div className="recruiter-edit-grid">
          {/* Candidate name override */}
          <div className="recruiter-field">
            <label className="form-label">Candidate Name</label>
            <input
              className="input-field"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Override detected name..."
            />
          </div>

          {/* Verdict selector */}
          <div className="recruiter-field">
            <label className="form-label">
              <Sliders size={11} /> Verdict Override
            </label>
            <div className="verdict-options">
              {VERDICTS.map(v => {
                const { label, cls } = REC_CONFIG[v]
                return (
                  <button
                    key={v}
                    type="button"
                    className={`verdict-btn ${verdict === v ? 'verdict-selected' : ''} ${cls}`}
                    onClick={() => setVerdict(prev => prev === v ? '' : v)}
                  >
                    {verdict === v && <Check size={11} />}
                    {label}
                  </button>
                )
              })}
            </div>
            {verdict && (
              <span className="text-xs text-muted" style={{ marginTop: 4, display: 'block' }}>
                Click again to clear
              </span>
            )}
          </div>

          {/* Score override */}
          <div className="recruiter-field">
            <label className="form-label">
              <Sliders size={11} /> Score Override <span className="text-muted">(0–100, leave blank to use AI score)</span>
            </label>
            <div className="score-override-row">
              <input
                type="range"
                min="0" max="100" step="1"
                value={scoreOverride !== '' ? scoreOverride : (candidate.overall_score || 50)}
                onChange={e => setScoreOverride(e.target.value)}
                className="score-slider"
              />
              <input
                type="number"
                className="input-field score-num-input"
                min="0" max="100"
                value={scoreOverride}
                onChange={e => setScoreOverride(e.target.value)}
                placeholder="—"
              />
              {scoreOverride !== '' && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setScoreOverride('')}
                >
                  <X size={11} /> Clear
                </button>
              )}
            </div>
          </div>

          {/* Tags */}
          <div className="recruiter-field">
            <label className="form-label">
              <Tag size={11} /> Labels
            </label>
            <div className="tag-options">
              {COMMON_TAGS.map(t => (
                <button
                  key={t}
                  type="button"
                  className={`tag-option-btn ${tags.includes(t) ? 'tag-option-selected' : ''}`}
                  onClick={() => toggleTag(t)}
                >
                  {tags.includes(t) && <Check size={10} />}
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="recruiter-field recruiter-field-full">
            <label className="form-label">Notes</label>
            <textarea
              className="input-field"
              rows={4}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Add your notes, interview feedback, concerns..."
            />
          </div>
        </div>
      ) : (
        /* ── View mode ── */
        <div className="recruiter-view">
          {!displayVerdict && !displayNotes && displayTags.length === 0 ? (
            <div className="recruiter-empty">
              <Pencil size={16} />
              <span>No recruiter notes yet — click <strong>Edit</strong> to add feedback</span>
            </div>
          ) : (
            <>
              {displayVerdict && (
                <div className="recruiter-view-row">
                  <span className="recruiter-view-label">Verdict</span>
                  <RecommendationBadge rec={displayVerdict} />
                </div>
              )}
              {candidate.score_override != null && (
                <div className="recruiter-view-row">
                  <span className="recruiter-view-label">Score Override</span>
                  <span className="recruiter-score-override">{candidate.score_override}</span>
                </div>
              )}
              {displayTags.length > 0 && (
                <div className="recruiter-view-row">
                  <span className="recruiter-view-label">Labels</span>
                  <div className="flex flex-wrap gap-2">
                    {displayTags.map(t => (
                      <span key={t} className="tag tag-neutral">{t}</span>
                    ))}
                  </div>
                </div>
              )}
              {displayNotes && (
                <div className="recruiter-notes-display">
                  {displayNotes}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

/* ── Candidate Card ──────────────────────────────────────── */
function CandidateCard({ candidate: initialCandidate, rank, expanded, onToggle, sessionId, jobTitle }) {
  const [candidate, setCandidate] = useState(initialCandidate)

  const handleSaved = useCallback((updated) => {
    setCandidate(prev => ({ ...prev, ...updated }))
  }, [])

  const displayScore = candidate.score_override != null
    ? candidate.score_override
    : candidate.overall_score

  const radarData = [
    { subject: 'Overall',  value: candidate.overall_score },
    { subject: 'Skills',   value: candidate.skills_score },
    { subject: 'Exp',      value: candidate.experience_score },
    { subject: 'Edu',      value: candidate.education_score },
    { subject: 'Keywords', value: candidate.keyword_match_score },
  ]

  const rankColors = ['#fbbf24', '#94a3b8', '#cd7c3d']
  const rankEmojis = ['🥇', '🥈', '🥉']

  const effectiveVerdict = candidate.recruiter_verdict || candidate.recommendation

  return (
    <div className={`candidate-card ${expanded ? 'candidate-expanded' : ''}`}>
      {/* Header row */}
      <div className="candidate-header" onClick={onToggle}>
        <div
          className="candidate-rank-badge"
          style={{
            background: rank <= 3 ? `${rankColors[rank-1]}18` : 'rgba(255,255,255,0.04)',
            borderColor: rank <= 3 ? `${rankColors[rank-1]}35` : 'transparent',
          }}
        >
          {rank <= 3
            ? <span style={{ fontSize: 20 }}>{rankEmojis[rank-1]}</span>
            : <span className="rank-num">#{rank}</span>
          }
        </div>

        <div className="candidate-main">
          <div className="candidate-name-row">
            <h3 className="candidate-name">{candidate.candidate_name}</h3>
            <RecommendationBadge rec={effectiveVerdict} />
            {candidate.is_edited && (
              <span className="edited-indicator">
                <Pencil size={10} /> edited
              </span>
            )}
          </div>
          <div className="candidate-meta">
            <span>{candidate.filename}</span>
            {candidate.years_of_experience > 0 && <span>· {candidate.years_of_experience}yr exp</span>}
            {candidate.education_level && <span>· {candidate.education_level}</span>}
          </div>
          {/* Tags row */}
          {candidate.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2" style={{ marginTop: 6 }}>
              {candidate.tags.map(t => (
                <span key={t} className="tag tag-neutral" style={{ fontSize: 10 }}>{t}</span>
              ))}
            </div>
          )}
        </div>

        <div className="candidate-scores-row">
          <div className="score-item">
            <ScoreRing score={displayScore} size={64} />
            <span className="score-label">
              {candidate.score_override != null ? 'Manual' : 'Overall'}
            </span>
          </div>
          <div className="score-mini-grid">
            {[
              { label: 'Skills', val: candidate.skills_score },
              { label: 'Exp',   val: candidate.experience_score },
              { label: 'Edu',   val: candidate.education_score },
              { label: 'KW',    val: candidate.keyword_match_score },
            ].map(({ label, val }) => (
              <div key={label} className="score-mini">
                <div className="score-mini-val" style={{
                  color: val >= 70 ? 'var(--accent-green)' : val >= 50 ? 'var(--accent-amber)' : 'var(--accent-red)'
                }}>
                  {Math.round(val)}
                </div>
                <div className="score-mini-label">{label}</div>
              </div>
            ))}
          </div>
        </div>

        <ChevronRight size={17} className={`expand-arrow ${expanded ? 'expand-arrow-open' : ''}`} />
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="candidate-details">
          <div className="details-grid">
            {/* Radar */}
            <div className="detail-section">
              <h4>Score Breakdown</h4>
              <ResponsiveContainer width="100%" height={200}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.07)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Radar dataKey="value" stroke="var(--accent-teal)" fill="rgba(45,212,191,0.15)" strokeWidth={2} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)', borderRadius: '8px', color: 'var(--text-primary)' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* AI Summary */}
            <div className="detail-section">
              <h4>AI Summary</h4>
              <p className="candidate-summary">{candidate.summary}</p>
              <div className="recommendation-text">
                <strong>AI says:</strong> {candidate.recommendation}
              </div>
              <div className="strengths-weaknesses">
                <div>
                  <div className="sw-title text-green"><CheckCircle size={13} /> Strengths</div>
                  <ul className="sw-list">
                    {candidate.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <div className="sw-title text-red"><XCircle size={13} /> Weaknesses</div>
                  <ul className="sw-list">
                    {candidate.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
              </div>
            </div>

            {/* Keyword matching */}
            <div className="detail-section">
              <h4>Keyword Matching ({Math.round(candidate.keyword_match_score)}%)</h4>
              <div className="progress-bar" style={{ marginBottom: 12 }}>
                <div className="progress-fill" style={{ width: `${candidate.keyword_match_score}%`, background: 'var(--gradient-success)' }} />
              </div>
              <div className="keywords-group">
                <div className="keywords-label">✅ Matched ({candidate.matched_keywords.length})</div>
                <div className="keywords-tags">
                  {candidate.matched_keywords.map(k => <span key={k} className="tag tag-matched">{k}</span>)}
                  {candidate.matched_keywords.length === 0 && <span className="text-muted text-sm">None</span>}
                </div>
              </div>
              <div className="keywords-group">
                <div className="keywords-label">❌ Missing ({candidate.missing_keywords.length})</div>
                <div className="keywords-tags">
                  {candidate.missing_keywords.map(k => <span key={k} className="tag tag-missing">{k}</span>)}
                  {candidate.missing_keywords.length === 0 && <span className="text-green text-sm">All matched!</span>}
                </div>
              </div>
            </div>

            {/* Skill gaps */}
            <div className="detail-section">
              <h4>Skill Gap Analysis</h4>
              {candidate.skill_gaps.length === 0 ? (
                <div className="no-gaps">
                  <CheckCircle size={18} color="var(--accent-green)" />
                  <span>No critical skill gaps detected!</span>
                </div>
              ) : (
                <>
                  <p className="text-sm text-secondary" style={{ marginBottom: 10 }}>Skills to develop:</p>
                  <div className="keywords-tags">
                    {candidate.skill_gaps.map(g => <span key={g} className="tag tag-missing">{g}</span>)}
                  </div>
                </>
              )}
              {candidate.top_skills.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <div className="keywords-label">🎯 Found Skills</div>
                  <div className="keywords-tags" style={{ marginTop: 7 }}>
                    {candidate.top_skills.slice(0, 8).map(s => <span key={s} className="tag tag-neutral">{s}</span>)}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── Resume Improvement Suggestions ── */}
          {candidate.improvement_suggestions?.length > 0 && (
            <div className="improvement-section">
              <div className="improvement-header">
                <span className="improvement-icon">💡</span>
                <div>
                  <div className="improvement-title">Resume Improvement Tips</div>
                  <div className="improvement-sub">
                    Specific actions to strengthen this resume for the <strong>{jobTitle || 'this role'}</strong>
                  </div>
                </div>
              </div>
              <div className="improvement-list">
                {candidate.improvement_suggestions.map((tip, i) => (
                  <div key={i} className="improvement-item">
                    <div className="improvement-num">{i + 1}</div>
                    <div className="improvement-text">{tip}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Recruiter editable panel ── */}
          <RecruiterPanel
            candidate={candidate}
            sessionId={sessionId}
            onSaved={handleSaved}
          />
        </div>
      )}
    </div>
  )
}

/* ── Results Page ────────────────────────────────────────── */
export default function Results() {
  const { sessionId } = useParams()
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(new Set([0]))
  const navigate = useNavigate()

  useEffect(() => {
    const sid = sessionId
    api.get(`/sessions/${sid}`)
      .then(r => setSession(r.data))
      .catch(() => navigate('/history'))
      .finally(() => setLoading(false))
  }, [sessionId])

  const toggleExpand = (index) => {
    setExpanded(prev => {
      const next = new Set(prev)
      next.has(index) ? next.delete(index) : next.add(index)
      return next
    })
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner" />
        <span>Loading results...</span>
      </div>
    )
  }

  if (!session) return null

  return (
    <div className="results-page animate-fade-in">
      {/* Header */}
      <div className="results-header">
        <Link to="/analyze" className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> New Analysis
        </Link>
        <div className="results-title-area">
          <h1 className="page-title">
            <Trophy size={24} />
            {session.job_title}
          </h1>
          <div className="results-meta">
            {session.total_analyzed} candidate{session.total_analyzed !== 1 ? 's' : ''} analyzed ·{' '}
            {new Date(session.analyzed_at).toLocaleString()}
          </div>
        </div>
        <Link to="/history" className="btn btn-secondary btn-sm">
          History <ChevronRight size={14} />
        </Link>
      </div>

      {/* Required skills */}
      {session.required_skills.length > 0 && (
        <div className="results-skills-bar">
          <span className="text-sm text-muted font-medium">Required:</span>
          <div className="flex flex-wrap gap-2">
            {session.required_skills.map(s => (
              <span key={s} className="tag tag-neutral">{s}</span>
            ))}
          </div>
        </div>
      )}

      {/* Top 3 podium */}
      {session.candidates.length > 0 && (
        <div className="results-summary">
          {session.candidates.slice(0, 3).map((c, i) => (
            <div key={c.id} className="podium-card">
              <div className="podium-rank">{['🥇', '🥈', '🥉'][i]}</div>
              <div className="podium-name">{c.candidate_name}</div>
              <div className="podium-score" style={{ color: c.overall_score >= 70 ? 'var(--accent-green)' : 'var(--accent-amber)' }}>
                {Math.round(c.score_override ?? c.overall_score)}
              </div>
              <div className="text-xs text-muted" style={{ marginBottom: 6 }}>score</div>
              <RecommendationBadge rec={c.recruiter_verdict || c.recommendation} />
            </div>
          ))}
        </div>
      )}

      {/* Errors */}
      {session.errors?.length > 0 && (
        <div className="error-banner" style={{ marginBottom: 16 }}>
          <AlertTriangle size={17} />
          <div>
            <div className="font-semibold">Some files had errors:</div>
            {session.errors.map((e, i) => <div key={i} className="text-sm">{e}</div>)}
          </div>
        </div>
      )}

      {/* Candidate list */}
      <div className="candidates-list">
        {session.candidates.map((candidate, index) => (
          <CandidateCard
            key={candidate.id}
            candidate={candidate}
            rank={index + 1}
            expanded={expanded.has(index)}
            onToggle={() => toggleExpand(index)}
            sessionId={session.session_id}
            jobTitle={session.job_title}
          />
        ))}
      </div>
    </div>
  )
}
