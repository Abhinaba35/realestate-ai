import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './hooks/useAuth'
import Sidebar from './components/Sidebar'
import Chatbot from './components/Chatbot'

import Dashboard from './pages/Dashboard'
import MapView from './pages/MapView'
import Areas from './pages/Areas'
import AreaDetail from './pages/AreaDetail'
import Compare from './pages/Compare'
import Upload from './pages/Upload'
import Predictor from './pages/Predictor'
import Login from './pages/Login'
import Register from './pages/Register'

function AppLayout({ children }) {
  return (
    <div className="flex h-screen bg-surface overflow-hidden">
      <Sidebar />
      <main className="flex-1 ml-60 overflow-y-auto">
        {children}
      </main>
      <Chatbot />
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

function PublicRoute({ children }) {
  const { user } = useAuth()
  return user ? <Navigate to="/" replace /> : children
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public auth routes */}
      <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

      {/* App routes */}
      <Route path="/" element={<AppLayout><Dashboard /></AppLayout>} />
      <Route path="/map" element={<AppLayout><MapView /></AppLayout>} />
      <Route path="/areas" element={<AppLayout><Areas /></AppLayout>} />
      <Route path="/areas/:id" element={<AppLayout><AreaDetail /></AppLayout>} />
      <Route path="/compare" element={<AppLayout><Compare /></AppLayout>} />
      <Route path="/upload" element={<AppLayout><ProtectedRoute><Upload /></ProtectedRoute></AppLayout>} />
      <Route path="/predict" element={<AppLayout><Predictor /></AppLayout>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#161b27',
              color: '#e2e8f0',
              border: '1px solid #252d3d',
              fontFamily: 'DM Sans, sans-serif',
              fontSize: '13px',
            },
            success: { iconTheme: { primary: '#22c55e', secondary: '#0f1117' } },
            error:   { iconTheme: { primary: '#ef4444', secondary: '#0f1117' } },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  )
}
