import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Analyze from './pages/Analyze'
import Results from './pages/Results'
import History from './pages/History'
import SessionDetail from './pages/SessionDetail'
import ResumeBuilder from './pages/ResumeBuilder'
import { ToastProvider } from './components/Toast'

function App() {
  return (
    <ToastProvider>
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <div className="page-container">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/analyze" element={<Analyze />} />
              <Route path="/results/:sessionId" element={<Results />} />
              <Route path="/builder" element={<ResumeBuilder />} />
              <Route path="/history" element={<History />} />
              <Route path="/session/:sessionId" element={<SessionDetail />} />
            </Routes>
          </div>
        </main>
      </div>
    </ToastProvider>
  )
}

export default App
