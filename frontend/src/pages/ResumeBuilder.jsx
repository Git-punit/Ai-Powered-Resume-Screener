import { useState } from 'react'
import {
  FileCode2, Sparkles, Loader2, Copy, Download,
  Check, ChevronDown, ChevronUp, X, Plus, AlertCircle
} from 'lucide-react'
import api from '../api'
import { useToast } from '../components/Toast'
import './ResumeBuilder.css'

const SAMPLE = {
  title: 'Senior Full-Stack Engineer',
  description: `We are looking for a Senior Full-Stack Engineer to join our product team.

Responsibilities:
- Design and implement scalable web applications using React and Node.js
- Build RESTful APIs and microservices deployed on AWS
- Collaborate with cross-functional teams to ship features
- Optimize performance and maintain 99.9% uptime

Requirements:
- 4+ years in full-stack development
- Strong proficiency in React, TypeScript, Node.js
- Experience with AWS, Docker, Kubernetes
- Familiarity with PostgreSQL and MongoDB
- GraphQL knowledge is a plus`,
  skills: ['React', 'TypeScript', 'Node.js', 'AWS', 'Docker', 'PostgreSQL', 'MongoDB', 'GraphQL', 'Kubernetes'],
}

export default function ResumeBuilder() {
  const [jobTitle, setJobTitle]           = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [skillInput, setSkillInput]       = useState('')
  const [skills, setSkills]               = useState([])
  const [latex, setLatex]                 = useState('')
  const [loading, setLoading]             = useState(false)
  const [error, setError]                 = useState('')
  const [copied, setCopied]               = useState(false)
  const [showPreview, setShowPreview]     = useState(true)
  const toast = useToast()

  /* ── Skill chips ── */
  const addSkill = () => {
    const trimmed = skillInput.trim()
    if (!trimmed || skills.includes(trimmed)) { setSkillInput(''); return }
    setSkills(prev => [...prev, trimmed])
    setSkillInput('')
  }

  const removeSkill = (s) => setSkills(prev => prev.filter(x => x !== s))

  const handleSkillKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSkill() }
  }

  /* ── Load sample ── */
  const loadSample = () => {
    setJobTitle(SAMPLE.title)
    setJobDescription(SAMPLE.description)
    setSkills(SAMPLE.skills)
    setSkillInput('')
    toast('Sample job loaded!', 'success')
  }

  /* ── Generate ── */
  const handleGenerate = async () => {
    setError('')
    if (!jobTitle.trim())       return setError('Job title is required')
    if (!jobDescription.trim()) return setError('Job description is required')

    setLoading(true)
    try {
      const res = await api.post('/generate-latex', {
        job_title: jobTitle,
        job_description: jobDescription,
        required_skills: skills,
      })
      setLatex(res.data.latex)
      toast('LaTeX resume generated!', 'success')
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to generate — is the backend running?'
      setError(msg)
      toast('Generation failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  /* ── Copy ── */
  const handleCopy = () => {
    navigator.clipboard.writeText(latex)
    setCopied(true)
    toast('Copied to clipboard!', 'success')
    setTimeout(() => setCopied(false), 2000)
  }

  /* ── Download ── */
  const handleDownload = () => {
    const safeName = jobTitle.replace(/\s+/g, '_').toLowerCase() || 'resume'
    const blob = new Blob([latex], { type: 'application/x-latex' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `${safeName}_resume.tex`
    a.click()
    URL.revokeObjectURL(url)
    toast('Downloaded as .tex file!', 'success')
  }

  return (
    <div className="rb-page animate-fade-in">

      {/* ── Header ── */}
      <div className="rb-header">
        <div>
          <h1 className="page-title">
            <FileCode2 size={24} />
            Resume Builder
          </h1>
          <p className="page-subtitle">
            Paste the job details — get a complete professional LaTeX resume tailored for that role
          </p>
        </div>
        <button className="btn btn-secondary" onClick={loadSample}>
          <Sparkles size={15} /> Load Sample
        </button>
      </div>

      <div className="rb-layout">

        {/* ── LEFT: Inputs ── */}
        <div className="rb-inputs">
          <div className="rb-card">
            <div className="rb-card-title">
              <span className="rb-step">1</span>
              Job Details
            </div>

            {/* Job Title */}
            <div className="form-group">
              <label className="form-label">Job Title *</label>
              <input
                className="input-field"
                placeholder="e.g. Senior Full-Stack Engineer"
                value={jobTitle}
                onChange={e => setJobTitle(e.target.value)}
                disabled={loading}
              />
            </div>

            {/* Job Description */}
            <div className="form-group">
              <label className="form-label">Job Description *</label>
              <textarea
                className="input-field"
                placeholder="Paste the full job description here..."
                value={jobDescription}
                onChange={e => setJobDescription(e.target.value)}
                rows={10}
                disabled={loading}
                style={{ minHeight: 200 }}
              />
            </div>

            {/* Required Skills */}
            <div className="form-group">
              <label className="form-label">Required Skills <span className="text-muted">(press Enter or comma to add)</span></label>
              <div className="skill-input-row">
                <input
                  className="input-field"
                  placeholder="Type a skill and press Enter..."
                  value={skillInput}
                  onChange={e => setSkillInput(e.target.value)}
                  onKeyDown={handleSkillKeyDown}
                  disabled={loading}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addSkill}
                  disabled={!skillInput.trim() || loading}
                >
                  <Plus size={15} />
                </button>
              </div>
              {skills.length > 0 && (
                <div className="skills-chips">
                  {skills.map(s => (
                    <span key={s} className="skill-chip">
                      {s}
                      <button
                        type="button"
                        className="chip-remove"
                        onClick={() => removeSkill(s)}
                        disabled={loading}
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="error-banner">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Generate button */}
            <button
              className="btn btn-primary btn-lg w-full"
              onClick={handleGenerate}
              disabled={loading}
              style={{ marginTop: 4 }}
            >
              {loading ? (
                <><Loader2 size={18} className="animate-spin" /> Generating LaTeX Resume...</>
              ) : (
                <><FileCode2 size={18} /> Generate LaTeX Resume</>
              )}
            </button>

            {/* Info box */}
            <div className="rb-info-box">
              <Sparkles size={14} />
              <div>
                <div className="rb-info-title">AI-Tailored Output</div>
                <div className="rb-info-text">
                  GPT-4o-mini generates a complete, ATS-optimized LaTeX resume
                  with all sections pre-filled for the role. Replace [BRACKETED] placeholders
                  with your real info, then compile with pdflatex or Overleaf.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Output ── */}
        <div className="rb-output">
          {!latex ? (
            <div className="rb-empty">
              <div className="rb-empty-icon">
                <FileCode2 size={42} />
              </div>
              <div className="rb-empty-title">LaTeX code will appear here</div>
              <div className="rb-empty-sub">
                Fill in the job details and click <strong>Generate LaTeX Resume</strong>
              </div>
              <div className="rb-compile-hint">
                <span>💡</span>
                <span>Paste the output into <a href="https://www.overleaf.com" target="_blank" rel="noreferrer">Overleaf</a> to compile online for free</span>
              </div>
            </div>
          ) : (
            <div className="rb-result">
              {/* Result toolbar */}
              <div className="rb-result-toolbar">
                <div className="rb-result-info">
                  <FileCode2 size={15} />
                  <span>{jobTitle} — Resume Template</span>
                  <span className="rb-lines-badge">{latex.split('\n').length} lines</span>
                </div>
                <div className="rb-result-actions">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowPreview(p => !p)}
                  >
                    {showPreview ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    {showPreview ? 'Collapse' : 'Expand'}
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={handleCopy}>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                  <button className="btn btn-primary btn-sm" onClick={handleDownload}>
                    <Download size={13} /> Download .tex
                  </button>
                </div>
              </div>

              {/* Code box */}
              {showPreview && (
                <div className="rb-code-wrapper">
                  <pre className="rb-code-block">
                    <code>{latex}</code>
                  </pre>
                </div>
              )}

              {/* Overleaf CTA */}
              <div className="rb-overleaf-tip">
                <span>🚀</span>
                <div>
                  <strong>Compile instantly:</strong> Copy the code above and paste it into{' '}
                  <a href="https://www.overleaf.com/project" target="_blank" rel="noreferrer">
                    Overleaf (free)
                  </a>{' '}
                  — no LaTeX installation needed. Replace all <code>[BRACKETED]</code> placeholders with your real info.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
