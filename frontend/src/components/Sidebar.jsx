import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Search, History, ChevronRight,
  Cpu, Zap, FileText, FileCode2
} from 'lucide-react'
import './Sidebar.css'

const navItems = [
  { path: '/',         icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/analyze',  icon: Search,          label: 'Screen Resumes' },
  { path: '/builder',  icon: FileCode2,        label: 'Resume Builder' },
  { path: '/history',  icon: History,          label: 'History' },
]

export default function Sidebar() {
  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">
          <Cpu size={22} />
        </div>
        <div className="logo-text">
          <span className="logo-title">ResumeAI</span>
          <span className="logo-sub">Screener</span>
        </div>
      </div>

      {/* Nav badge */}
      <div className="sidebar-badge">
        <Zap size={11} />
        AI-Powered
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">Menu</div>
        {navItems.map(({ path, icon: Icon, label }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}
          >
            <Icon size={18} />
            <span>{label}</span>
            <ChevronRight size={14} className="nav-arrow" />
          </NavLink>
        ))}
      </nav>

      {/* Bottom info */}
      <div className="sidebar-footer">
        <div className="sidebar-footer-card">
          <FileText size={16} />
          <div>
            <div className="footer-title">Max 10 PDFs</div>
            <div className="footer-sub">per batch analysis</div>
          </div>
        </div>
        <div className="sidebar-version">v1.0.0 · <span style={{ color: 'var(--accent-teal)', fontWeight: 700 }}>PUNIT</span></div>
      </div>
    </aside>
  )
}
