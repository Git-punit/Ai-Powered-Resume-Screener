import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  Cell, Area, Line, CartesianGrid, ComposedChart
} from 'recharts'
import {
  LayoutDashboard, FileText, TrendingUp, Users,
  ChevronRight, Zap, Target, Award, Clock
} from 'lucide-react'
import api from '../api'
import './Dashboard.css'

const SCORE_COLORS = {
  '0-20': '#ef4444',
  '21-40': '#f59e0b',
  '41-60': '#3b82f6',
  '61-80': '#10b981',
  '81-100': '#7c3aed',
}

const RADIAN = Math.PI / 180
const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
  if (percent < 0.05) return null
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}

function StatCard({ icon: Icon, label, value, sub, color, delay = 0 }) {
  return (
    <div className="stat-card" style={{ animationDelay: `${delay}ms` }}>
      <div className="stat-icon" style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
        <Icon size={20} color={color} />
      </div>
      <div className="stat-info">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(r => setStats(r.data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner" />
        <span>Loading dashboard...</span>
      </div>
    )
  }

  const hasData = stats && stats.total_sessions > 0

  return (
    <div className="dashboard animate-fade-in">
      {/* Header */}
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">
            <LayoutDashboard size={28} />
            Dashboard
          </h1>
          <p className="dashboard-subtitle">
            AI-powered candidate screening analytics
          </p>
        </div>
        <Link to="/analyze" className="btn btn-primary btn-lg">
          <Zap size={18} />
          Screen Resumes
        </Link>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <StatCard
          icon={FileText}
          label="Total Sessions"
          value={stats?.total_sessions ?? 0}
          sub="Analysis batches"
          color="#7c3aed"
          delay={0}
        />
        <StatCard
          icon={Users}
          label="Resumes Analyzed"
          value={stats?.total_resumes_analyzed ?? 0}
          sub="Candidates screened"
          color="#3b82f6"
          delay={80}
        />
        <StatCard
          icon={TrendingUp}
          label="Average Score"
          value={stats?.average_score ? `${stats.average_score}%` : '—'}
          sub="Across all candidates"
          color="#10b981"
          delay={160}
        />
        <StatCard
          icon={Target}
          label="Skill Coverage"
          value={stats?.top_skills_demand?.length ? `${stats.top_skills_demand.length} skills` : '—'}
          sub="Most demanded"
          color="#f59e0b"
          delay={240}
        />
      </div>

      {!hasData ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Award size={48} />
          </div>
          <h2>No analyses yet</h2>
          <p>Start screening resumes to see analytics and insights here.</p>
          <Link to="/analyze" className="btn btn-primary">
            <Zap size={16} />
            Start Analyzing
          </Link>
        </div>
      ) : (
        <div className="charts-grid">
          {/* Score Distribution — bars + line merged */}
          <div className="card chart-card">
            <div className="card-header">
              <div>
                <h3>Score Distribution</h3>
                <span className="text-sm text-muted">Candidates by score range</span>
              </div>
              <div className="chart-legend">
                <span className="legend-bar"/>Candidates
                <span className="legend-line"/>Trend
              </div>
            </div>

            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart data={stats.score_distribution} barSize={34}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"  stopColor="#2dd4bf" stopOpacity={0.18}/>
                    <stop offset="100%" stopColor="#2dd4bf" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.04)"/>
                <XAxis
                  dataKey="range"
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={26}
                />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)', borderRadius: '10px', color: 'var(--text-primary)', fontSize: 13 }}
                  cursor={{ fill: 'rgba(45,212,191,0.05)' }}
                  formatter={(v) => [`${v} candidates`, 'Count']}
                />
                {/* Low-opacity colored bars */}
                <Bar dataKey="count" radius={[5, 5, 0, 0]} fillOpacity={0.18}>
                  {stats.score_distribution.map((entry) => (
                    <Cell key={entry.range} fill={SCORE_COLORS[entry.range] || '#2dd4bf'}/>
                  ))}
                </Bar>
                {/* Gradient fill under line */}
                <Area
                  type="monotone"
                  dataKey="count"
                  fill="url(#areaGrad)"
                  stroke="transparent"
                />
                {/* Trend line on top */}
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#2dd4bf"
                  strokeWidth={2.5}
                  dot={(props) => {
                    const { cx, cy, payload } = props
                    return (
                      <circle
                        key={payload.range}
                        cx={cx} cy={cy} r={5}
                        fill={SCORE_COLORS[payload.range] || '#2dd4bf'}
                        stroke="var(--bg-card)"
                        strokeWidth={2.5}
                      />
                    )
                  }}
                  activeDot={{ r: 7, stroke: 'var(--bg-card)', strokeWidth: 2, fill: '#2dd4bf' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Top Skills */}
          <div className="card chart-card">
            <div className="card-header">
              <h3>Top Skills Demand</h3>
              <span className="text-sm text-muted">Most required skills</span>
            </div>
            {stats.top_skills_demand.length > 0 ? (
              <div className="skills-demand-list">
                {stats.top_skills_demand.slice(0, 8).map((item, i) => {
                  const max = stats.top_skills_demand[0].count
                  const pct = (item.count / max) * 100
                  return (
                    <div key={item.skill} className="skill-demand-row">
                      <div className="skill-demand-label">
                        <span className="skill-rank">#{i + 1}</span>
                        <span className="skill-name">{item.skill}</span>
                        <span className="skill-count">{item.count}x</span>
                      </div>
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${pct}%`,
                            background: `hsl(${250 - i * 20}, 70%, 60%)`,
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="text-muted text-sm" style={{ padding: '20px 0' }}>No skill data yet</div>
            )}
          </div>

          {/* Recent Sessions */}
          <div className="card recent-card">
            <div className="card-header">
              <h3>Recent Sessions</h3>
              <Link to="/history" className="btn btn-secondary btn-sm">
                View all <ChevronRight size={12} />
              </Link>
            </div>
            <div className="recent-list">
              {stats.recent_sessions.map(session => {
                const avg = session.avg_score ?? 0
                const top = session.top_score ?? 0

                const scoreBadge = (score) => {
                  if (score >= 70) return { bg: 'rgba(74,222,128,0.12)', border: 'rgba(74,222,128,0.28)', color: '#4ade80' }
                  if (score >= 45) return { bg: 'rgba(251,191,36,0.12)', border: 'rgba(251,191,36,0.28)', color: '#fbbf24' }
                  return { bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.28)', color: '#f87171' }
                }

                const avgStyle = scoreBadge(avg)
                const topStyle = scoreBadge(top)

                return (
                  <Link key={session.session_id} to={`/session/${session.session_id}`} className="recent-item">

                    {/* Avg score badge */}
                    <div className="recent-score-badge" style={{
                      background: avgStyle.bg,
                      border: `1px solid ${avgStyle.border}`,
                      color: avgStyle.color,
                    }}>
                      <div className="rsb-label">Avg</div>
                      <div className="rsb-value">{Math.round(avg)}</div>
                    </div>

                    {/* Info */}
                    <div className="recent-info">
                      <div className="recent-title">{session.job_title}</div>
                      <div className="recent-meta">
                        <Clock size={11} />
                        {new Date(session.analyzed_at).toLocaleDateString()} ·{' '}
                        {session.total_analyzed} candidate{session.total_analyzed !== 1 ? 's' : ''}
                        {session.top_candidate && session.top_candidate !== 'N/A' && (
                          <> · 🏆 {session.top_candidate}</>
                        )}
                      </div>
                      {session.required_skills?.length > 0 && (
                        <div className="recent-skills">
                          {session.required_skills.map(s => (
                            <span key={s} className="recent-skill-chip">{s}</span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Top score badge */}
                    <div className="recent-top-badge" style={{
                      background: topStyle.bg,
                      border: `1px solid ${topStyle.border}`,
                      color: topStyle.color,
                    }}>
                      <div className="rtb-label">Top</div>
                      <div className="rtb-value">{Math.round(top)}</div>
                    </div>

                    <ChevronRight size={16} className="recent-arrow" />
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
