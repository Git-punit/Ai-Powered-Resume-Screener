import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import {
  Upload, FileText, X, Loader2, Search,
  Plus, Trash2, Sparkles, AlertCircle
} from 'lucide-react'
import api from '../api'
import { useToast } from '../components/Toast'
import './Analyze.css'

const SAMPLE_JD = `We are looking for a Senior Full-Stack Engineer to join our product team. 

Responsibilities:
- Design and implement scalable web applications using React and Node.js
- Build and maintain RESTful APIs and microservices
- Collaborate with cross-functional teams to deliver features
- Optimize application performance and reliability

Requirements:
- 4+ years of experience in full-stack development
- Strong proficiency in React, TypeScript, and Node.js
- Experience with cloud platforms (AWS/GCP)
- Familiarity with Docker, Kubernetes, and CI/CD pipelines
- Knowledge of SQL and NoSQL databases (PostgreSQL, MongoDB)
- Experience with GraphQL is a plus`

const SAMPLE_SKILLS = 'React, TypeScript, Node.js, AWS, Docker, PostgreSQL, MongoDB, GraphQL, Kubernetes, REST API'

export default function Analyze() {
  const [jobTitle, setJobTitle] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [requiredSkills, setRequiredSkills] = useState('')
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const toast = useToast()

  const onDrop = useCallback((acceptedFiles, rejected) => {
    const pdfs = acceptedFiles.filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'))
    if (pdfs.length !== acceptedFiles.length) {
      toast('Only PDF files are accepted', 'error')
    }
    if (rejected.length > 0) {
      toast('Some files were rejected (PDF only, max 10MB each)', 'error')
    }
    setFiles(prev => {
      const combined = [...prev, ...pdfs]
      if (combined.length > 10) {
        toast('Maximum 10 resumes per batch', 'error')
        return combined.slice(0, 10)
      }
      return combined
    })
  }, [toast])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxSize: 10 * 1024 * 1024,
    multiple: true,
  })

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const loadSample = () => {
    setJobTitle('Senior Full-Stack Engineer')
    setJobDescription(SAMPLE_JD)
    setRequiredSkills(SAMPLE_SKILLS)
    toast('Sample job description loaded!', 'success')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!jobTitle.trim()) return setError('Job title is required')
    if (!jobDescription.trim()) return setError('Job description is required')
    if (!requiredSkills.trim()) return setError('Required skills are required')
    if (files.length === 0) return setError('Please upload at least one resume PDF')

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('job_title', jobTitle)
      formData.append('job_description', jobDescription)
      formData.append('required_skills', requiredSkills)
      files.forEach(f => formData.append('resume_files', f))

      const response = await api.post('/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      toast(`Analyzed ${response.data.total_analyzed} resume(s) successfully!`, 'success')
      navigate(`/results/${response.data.session_id}`)
    } catch (err) {
      const msg = err.response?.data?.detail?.errors?.join('\n') ||
                  err.response?.data?.detail ||
                  'Failed to analyze resumes. Is the backend running?'
      setError(msg)
      toast('Analysis failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes}B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
  }

  return (
    <div className="analyze-page animate-fade-in">
      {/* Header */}
      <div className="analyze-header">
        <div>
          <h1 className="page-title">
            <Search size={26} />
            Screen Resumes
          </h1>
          <p className="page-subtitle">
            Upload resumes and provide a job description to get AI-powered candidate scores
          </p>
        </div>
        <button className="btn btn-secondary" onClick={loadSample}>
          <Sparkles size={16} />
          Load Sample
        </button>
      </div>

      <form onSubmit={handleSubmit} className="analyze-form">
        <div className="analyze-grid">
          {/* Left: Job Details */}
          <div className="form-section">
            <div className="section-title">
              <div className="section-num">1</div>
              Job Details
            </div>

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

            <div className="form-group">
              <label className="form-label">Job Description *</label>
              <textarea
                className="input-field"
                placeholder="Paste the full job description here..."
                value={jobDescription}
                onChange={e => setJobDescription(e.target.value)}
                rows={10}
                disabled={loading}
                style={{ minHeight: 220 }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Required Skills * <span className="text-muted">(comma-separated)</span></label>
              <input
                className="input-field"
                placeholder="React, Python, AWS, Docker, PostgreSQL..."
                value={requiredSkills}
                onChange={e => setRequiredSkills(e.target.value)}
                disabled={loading}
              />
              {requiredSkills && (
                <div className="skills-preview">
                  {requiredSkills.split(',').filter(s => s.trim()).map((skill, i) => (
                    <span key={i} className="tag tag-neutral">{skill.trim()}</span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Resume Upload */}
          <div className="form-section">
            <div className="section-title">
              <div className="section-num">2</div>
              Upload Resumes
            </div>

            {/* Dropzone */}
            <div
              {...getRootProps()}
              className={`dropzone ${isDragActive ? 'dropzone-active' : ''}`}
            >
              <input {...getInputProps()} />
              <div className="dropzone-content">
                <div className="dropzone-icon">
                  <Upload size={28} />
                </div>
                <div className="dropzone-text">
                  {isDragActive ? (
                    <span className="text-accent font-semibold">Drop your PDFs here...</span>
                  ) : (
                    <>
                      <span className="font-semibold">Drag & drop PDF resumes</span>
                      <span className="text-muted">or click to browse files</span>
                    </>
                  )}
                </div>
                <div className="dropzone-hint">
                  PDF only · Max 10 files · Max 10MB each
                </div>
              </div>
            </div>

            {/* File list */}
            {files.length > 0 && (
              <div className="file-list">
                <div className="file-list-header">
                  <span className="font-semibold" style={{ fontSize: 14 }}>
                    {files.length} file{files.length !== 1 ? 's' : ''} selected
                  </span>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setFiles([])}
                  >
                    <Trash2 size={12} />
                    Clear all
                  </button>
                </div>
                {files.map((file, index) => (
                  <div key={index} className="file-item">
                    <div className="file-icon">
                      <FileText size={16} />
                    </div>
                    <div className="file-info">
                      <div className="file-name">{file.name}</div>
                      <div className="file-size">{formatSize(file.size)}</div>
                    </div>
                    <button
                      type="button"
                      className="file-remove"
                      onClick={() => removeFile(index)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* AI Info box */}
            <div className="ai-info-box">
              <Sparkles size={16} />
              <div>
                <div className="ai-info-title">AI-Powered Analysis</div>
                <div className="ai-info-text">
                  Each resume is scored on experience, skills, education, and keyword match. 
                  Powered by GPT-4o-mini for deep contextual understanding.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="error-banner">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Submit */}
        <div className="analyze-footer">
          <div className="footer-hint">
            Analysis typically takes 5–20 seconds per resume
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={loading || files.length === 0}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Analyzing {files.length} resume{files.length !== 1 ? 's' : ''}...
              </>
            ) : (
              <>
                <Search size={18} />
                Analyze {files.length > 0 ? `${files.length} Resume${files.length !== 1 ? 's' : ''}` : 'Resumes'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
