import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Map, BarChart2, Upload,
  GitCompare, LogOut, Activity, TrendingUp, User
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import clsx from 'clsx'

const navItems = [
  { to: '/',        icon: LayoutDashboard, label: 'Dashboard'  },
  { to: '/map',     icon: Map,             label: 'Map View'   },
  { to: '/areas',   icon: BarChart2,       label: 'Areas'      },
  { to: '/compare', icon: GitCompare,      label: 'Compare'    },
  { to: '/upload',  icon: Upload,          label: 'Upload Data'},
  { to: '/predict', icon: TrendingUp,      label: 'Predictor'  },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className="fixed left-0 top-0 h-full w-60 bg-surface-card border-r border-surface-border flex flex-col z-40">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-surface-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
            <Activity size={16} className="text-white" />
          </div>
          <div>
            <div className="font-display font-bold text-white text-sm leading-tight">GeoInvest</div>
            <div className="text-[10px] text-slate-500 uppercase tracking-widest">AI Platform</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                isActive
                  ? 'bg-brand-600/20 text-brand-400 border border-brand-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-surface-hover'
              )
            }
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-surface-border">
        {user ? (
          <div className="space-y-1">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-hover">
              <div className="w-7 h-7 rounded-full bg-brand-600/30 flex items-center justify-center">
                <User size={13} className="text-brand-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-white truncate">{user.name}</div>
                <div className="text-[10px] text-slate-500 capitalize">{user.role}</div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg text-xs transition-all"
            >
              <LogOut size={13} />
              Sign out
            </button>
          </div>
        ) : (
          <NavLink to="/login" className="btn-primary w-full flex justify-center text-sm">
            Sign In
          </NavLink>
        )}
      </div>
    </aside>
  )
}
