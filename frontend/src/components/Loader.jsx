import { Activity } from 'lucide-react'

export default function Loader({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative">
        <div className="w-12 h-12 rounded-full border-2 border-surface-border border-t-brand-500 animate-spin" />
        <Activity size={16} className="text-brand-400 absolute inset-0 m-auto" />
      </div>
      <p className="text-slate-500 text-sm animate-pulse">{message}</p>
    </div>
  )
}

export function PageLoader() {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-4 bg-surface">
      <div className="w-10 h-10 rounded-xl bg-brand-600/20 flex items-center justify-center animate-pulse-slow">
        <Activity size={20} className="text-brand-400" />
      </div>
      <p className="text-slate-500 text-sm font-display">GeoInvest AI</p>
    </div>
  )
}
