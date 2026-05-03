import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { History, ChevronRight, Trash2, FileText, Clock, Users, Trophy } from 'lucide-react'
import api from '../api'
import { useToast } from '../components/Toast'
import './History.css'

export default function HistoryPage() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  const fetchSessions = () => {
    api.get('/sessions')
      .then(r => setSessions(r.data))
      .catch(() => toast('Failed to load sessions', 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchSessions() }, [])

  const deleteSession = async (id, e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!confirm('Delete this analysis session?')) return
    try {
      await api.delete(`/sessions/${id}`)
      setSessions(prev => prev.filter(s => s.session_id !== id))
      toast('Session deleted', 'success')
    } catch {
      toast('Failed to delete session', 'error')
    }
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner" />
        <span>Loading history...</span>
      </div>
    )
  }

  return (
    <div className="history-page animate-fade-in">
      <div className="history-header">
        <div>
          <h1 className="page-title">
            <History size={26} />
            Analysis History
          </h1>
          <p className="page-subtitle">All past resume screening sessions</p>
        </div>
        <Link to="/analyze" className="btn btn-primary">
          + New Analysis
        </Link>
      </div>

      {sessions.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <History size={48} />
          </div>
          <h2>No history yet</h2>
          <p>Your analysis sessions will appear here after you screen resumes.</p>
          <Link to="/analyze" className="btn btn-primary">Start Analyzing</Link>
        </div>
      ) : (
        <div className="sessions-grid">
          {sessions.map((session, i) => (
            <Link
              key={session.session_id}
              to={`/session/${session.session_id}`}
              className="session-card"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="session-card-top">
                <div className="session-icon">
                  <FileText size={20} />
                </div>
                <div className="session-info">
                  <div className="session-title">{session.job_title}</div>
                  <div className="session-date">
                    <Clock size={11} />
                    {new Date(session.analyzed_at).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="session-stats">
                <div className="session-stat">
                  <Users size={13} />
                  <span>{session.total_analyzed} candidate{session.total_analyzed !== 1 ? 's' : ''}</span>
                </div>
                <div className="session-stat">
                  <Trophy size={13} />
                  <span>{session.top_candidate} — {Math.round(session.top_score)}pts</span>
                </div>
              </div>

              <div className="session-footer">
                <span className="session-view-btn">
                  View Results <ChevronRight size={14} />
                </span>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={(e) => deleteSession(session.session_id, e)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
