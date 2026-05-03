import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Trash2 } from 'lucide-react'
import api from '../api'
import { useToast } from '../components/Toast'
import Results from './Results'

// SessionDetail reuses the Results page but also shows delete
export default function SessionDetail() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const handleDelete = async () => {
    if (!confirm('Delete this session permanently?')) return
    try {
      await api.delete(`/sessions/${sessionId}`)
      toast('Session deleted', 'success')
      navigate('/history')
    } catch {
      toast('Failed to delete', 'error')
    }
  }

  return (
    <div>
      <Results />
    </div>
  )
}
