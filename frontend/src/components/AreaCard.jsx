import { useNavigate } from 'react-router-dom'
import { MapPin, TrendingUp, Home, Zap } from 'lucide-react'
import { getCategoryBadge, getScoreColor, formatScore } from '../utils/helpers'
import clsx from 'clsx'

export default function AreaCard({ area, compact = false }) {
  const navigate = useNavigate()
  const color = getScoreColor(area.growth_score)

  return (
    <div
      className="card-hover p-4 animate-fade-in"
      onClick={() => navigate(`/areas/${area._id}`)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0 mr-2">
          <h3 className="font-display font-semibold text-white text-sm leading-tight truncate">
            {area.name}
          </h3>
          <div className="flex items-center gap-1 mt-0.5">
            <MapPin size={10} className="text-slate-500 shrink-0" />
            <span className="text-[11px] text-slate-500">{area.city}</span>
          </div>
        </div>
        <span className={getCategoryBadge(area.category)}>{area.category || '—'}</span>
      </div>

      {/* Score */}
      <div className="flex items-end gap-3 mb-3">
        <div>
          <div className="text-3xl font-display font-bold" style={{ color }}>
            {formatScore(area.growth_score)}
          </div>
          <div className="text-[10px] text-slate-500 uppercase tracking-widest">Growth Score</div>
        </div>

        {/* Mini score bar */}
        <div className="flex-1 mb-1">
          <div className="h-1.5 bg-surface-hover rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${area.growth_score || 0}%`, backgroundColor: color }}
            />
          </div>
        </div>
      </div>

      {/* Metrics */}
      {!compact && (
        <div className="grid grid-cols-3 gap-2 mb-3">
          <Metric icon={TrendingUp} label="Price Trend" value={area.price_trend} />
          <Metric icon={Home} label="Rental Yield" value={area.rental_yield} />
          <Metric icon={Zap} label="Infra Score" value={area.infrastructure_score} />
        </div>
      )}

      {/* AI Explanation snippet */}
      {area.ai_explanation && !compact && (
        <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2 border-t border-surface-border pt-2 mt-1">
          {area.ai_explanation}
        </p>
      )}
    </div>
  )
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="bg-surface-hover rounded-lg p-2 text-center">
      <div className="flex justify-center mb-0.5">
        <Icon size={10} className="text-slate-500" />
      </div>
      <div className="text-sm font-semibold font-display text-white">{value?.toFixed(1)}</div>
      <div className="text-[9px] text-slate-600 leading-tight">{label}</div>
    </div>
  )
}
