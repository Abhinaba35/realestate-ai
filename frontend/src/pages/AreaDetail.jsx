import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import { ArrowLeft, Brain, TrendingUp, Home, Zap, Users, LayoutGrid, MapPin, CheckCircle } from 'lucide-react'
import { areaAPI } from '../services/api'
import { getCategoryBadge, getScoreColor, formatScore } from '../utils/helpers'
import ScoreGauge from '../components/ScoreGauge'
import Loader from '../components/Loader'
import toast from 'react-hot-toast'

export default function AreaDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [area, setArea]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [id])

  const load = async () => {
    try {
      const res = await areaAPI.getById(id)
      setArea(res.data.data)
    } catch { toast.error('Area not found') }
    finally { setLoading(false) }
  }

  if (loading) return <Loader message="Loading area details…" />
  if (!area) return <div className="p-6 text-slate-400">Area not found.</div>

  const color  = getScoreColor(area.growth_score)
  const radarData = [
    { subject: 'Price Trend',   A: area.price_trend * 10 },
    { subject: 'Rental Yield',  A: area.rental_yield * 10 },
    { subject: 'Infrastructure',A: area.infrastructure_score * 10 },
    { subject: 'Demand',        A: area.demand_score * 10 },
    { subject: 'Supply Scarcity', A: (10 - area.listing_density) * 10 },
  ]

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null
    return (
      <div className="card px-3 py-2 text-xs">
        <p className="text-slate-400">{payload[0].payload.month}</p>
        <p className="font-semibold" style={{ color }}>{payload[0].value?.toFixed(1)}</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Back + Header */}
      <div className="flex items-start gap-4">
        <button onClick={() => navigate(-1)} className="btn-ghost flex items-center gap-1.5 mt-0.5">
          <ArrowLeft size={14} /> Back
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-display text-2xl font-bold text-white">{area.name}</h1>
            <span className={getCategoryBadge(area.category)}>{area.category}</span>
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <MapPin size={12} className="text-slate-500" />
            <span className="text-slate-400 text-sm">{area.city}</span>
            <span className="text-slate-600 text-xs ml-2">
              {area.lat?.toFixed(4)}, {area.lng?.toFixed(4)}
            </span>
          </div>
        </div>
      </div>

      {/* Top Row: Score + Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Score Gauge */}
        <div className="card p-6 flex flex-col items-center justify-center">
          <ScoreGauge score={area.growth_score} size={160} />
          <div className="mt-4 text-center">
            <div className="text-xs text-slate-500 mb-2">AI Confidence</div>
            <div className="h-1.5 w-40 bg-surface-hover rounded-full overflow-hidden mx-auto">
              <div className="h-full rounded-full bg-brand-500" style={{ width: '78%' }} />
            </div>
            <div className="text-xs text-brand-400 mt-1 font-mono">78% confidence</div>
          </div>
        </div>

        {/* Feature Metrics */}
        <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { icon: TrendingUp, label: 'Price Trend',          value: area.price_trend,          unit: '/10', color: '#22c55e' },
            { icon: Home,       label: 'Rental Yield',         value: area.rental_yield,          unit: '/10', color: '#f59e0b' },
            { icon: Zap,        label: 'Infrastructure Score', value: area.infrastructure_score,  unit: '/10', color: '#a78bfa' },
            { icon: Users,      label: 'Demand Score',         value: area.demand_score,          unit: '/10', color: '#38bdf8' },
            { icon: LayoutGrid, label: 'Listing Density',      value: area.listing_density,       unit: '/10', color: '#fb923c' },
            { icon: Brain,      label: 'Growth Score',         value: area.growth_score,          unit: '/100', color },
          ].map(({ icon: Icon, label, value, unit, color: c }) => (
            <div key={label} className="card p-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon size={13} style={{ color: c }} />
                <span className="text-[11px] text-slate-500 uppercase tracking-wide">{label}</span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-display font-bold" style={{ color: c }}>
                  {formatScore(value)}
                </span>
                <span className="text-xs text-slate-600">{unit}</span>
              </div>
              <div className="mt-2 h-1 bg-surface-hover rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{
                  width: `${(value / (unit === '/100' ? 100 : 10)) * 100}%`,
                  backgroundColor: c
                }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Price History */}
        <div className="card p-5">
          <h2 className="font-display font-semibold text-white text-sm mb-4">Price Index History (12 Months)</h2>
          {area.price_history?.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={area.price_history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252d3d" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="price_index"
                  stroke={color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: color }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-600 text-sm">No price history available</div>
          )}
        </div>

        {/* Radar Chart */}
        <div className="card p-5">
          <h2 className="font-display font-semibold text-white text-sm mb-4">Feature Profile</h2>
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={radarData} cx="50%" cy="50%" outerRadius={75}>
              <PolarGrid stroke="#252d3d" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10 }} />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar name="Score" dataKey="A" stroke={color} fill={color} fillOpacity={0.2} strokeWidth={2} />
              <Tooltip
                contentStyle={{ background: '#161b27', border: '1px solid #252d3d', borderRadius: 8, fontSize: 11 }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* AI Explanation */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-lg bg-brand-600/20 flex items-center justify-center">
            <Brain size={14} className="text-brand-400" />
          </div>
          <h2 className="font-display font-semibold text-white text-sm">AI Analysis</h2>
        </div>
        <p className="text-slate-300 text-sm leading-relaxed">{area.ai_explanation || 'No AI explanation available.'}</p>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { label: 'Investment Horizon', value: area.category === 'High' ? '1–3 years' : area.category === 'Medium' ? '3–5 years' : '5+ years' },
            { label: 'Risk Level',         value: area.category === 'High' ? 'Low–Medium' : area.category === 'Medium' ? 'Medium'    : 'High' },
            { label: 'Best For',           value: area.rental_yield >= 6.5 ? 'Rental Income' : 'Capital Appreciation' },
          ].map(({ label, value }) => (
            <div key={label} className="bg-surface-hover rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <CheckCircle size={11} className="text-brand-400" />
                <span className="text-[10px] text-slate-500 uppercase tracking-wide">{label}</span>
              </div>
              <div className="text-sm font-medium text-white">{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Mini Map */}
      <div className="card overflow-hidden" style={{ height: 280 }}>
        <MapContainer
          center={[area.lat, area.lng]}
          zoom={13}
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; OpenStreetMap &copy; CARTO'
          />
          <CircleMarker
            center={[area.lat, area.lng]}
            radius={14}
            pathOptions={{ color, fillColor: color, fillOpacity: 0.6, weight: 2 }}
          >
            <Popup>
              <div className="text-white text-xs">
                <strong>{area.name}</strong><br />
                Growth Score: {formatScore(area.growth_score)}
              </div>
            </Popup>
          </CircleMarker>
        </MapContainer>
      </div>
    </div>
  )
}
