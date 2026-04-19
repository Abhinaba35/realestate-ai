import { useState, useEffect } from 'react'
import { GitCompare, X, Plus, TrendingUp, Home, Zap, Users, LayoutGrid, Brain } from 'lucide-react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { areaAPI } from '../services/api'
import { getCategoryBadge, getScoreColor, formatScore, getCategoryColor } from '../utils/helpers'
import Loader from '../components/Loader'
import toast from 'react-hot-toast'

const COLORS = ['#22c55e', '#38bdf8', '#a78bfa']
const METRICS = [
  { key: 'growth_score',         label: 'Growth Score',          icon: Brain,      max: 100 },
  { key: 'price_trend',          label: 'Price Trend',           icon: TrendingUp, max: 10  },
  { key: 'rental_yield',         label: 'Rental Yield',          icon: Home,       max: 10  },
  { key: 'infrastructure_score', label: 'Infrastructure Score',  icon: Zap,        max: 10  },
  { key: 'demand_score',         label: 'Demand Score',          icon: Users,      max: 10  },
  { key: 'listing_density',      label: 'Listing Density',       icon: LayoutGrid, max: 10  },
]

export default function Compare() {
  const [allAreas, setAllAreas]   = useState([])
  const [selected, setSelected]   = useState([])     // up to 3 area objects
  const [loading, setLoading]     = useState(true)
  const [comparing, setComparing] = useState(false)

  useEffect(() => { loadAll() }, [])

  const loadAll = async () => {
    try {
      const res = await areaAPI.getAll()
      setAllAreas(res.data.data || [])
    } catch { toast.error('Failed to load areas') }
    finally { setLoading(false) }
  }

  const addArea = (id) => {
    if (selected.length >= 3) return toast.error('Max 3 areas for comparison')
    const area = allAreas.find(a => a._id === id)
    if (!area) return
    if (selected.find(s => s._id === id)) return toast.error('Already added')
    setSelected(prev => [...prev, area])
  }

  const removeArea = (id) => setSelected(prev => prev.filter(a => a._id !== id))

  // Radar chart data: one entry per metric
  const radarData = METRICS.map(m => {
    const entry = { subject: m.label }
    selected.forEach((area, i) => {
      entry[`A${i}`] = ((area[m.key] || 0) / m.max) * 100
    })
    return entry
  })

  // Winner per metric
  const getWinner = (key) => {
    if (selected.length < 2) return null
    let best = selected[0]
    selected.forEach(a => { if ((a[key] || 0) > (best[key] || 0)) best = a })
    return best._id
  }

  if (loading) return <Loader message="Loading areas…" />

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <GitCompare size={20} className="text-brand-400" /> Compare Areas
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">Select 2–3 areas for side-by-side analysis</p>
      </div>

      {/* Area Selector */}
      <div className="card p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Plus size={13} className="text-slate-500" />
            <span className="text-sm text-slate-400">Add area:</span>
          </div>
          <select
            onChange={e => { if (e.target.value) addArea(e.target.value); e.target.value = '' }}
            className="input w-auto text-sm py-1.5 cursor-pointer flex-1 max-w-xs"
          >
            <option value="">Select an area…</option>
            {allAreas.map(a => (
              <option key={a._id} value={a._id}>{a.name} — {a.city}</option>
            ))}
          </select>

          {/* Selected pills */}
          <div className="flex items-center gap-2 flex-wrap">
            {selected.map((area, i) => (
              <div key={area._id} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium"
                style={{ borderColor: COLORS[i] + '60', color: COLORS[i], background: COLORS[i] + '15' }}>
                <span className="w-2 h-2 rounded-full" style={{ background: COLORS[i] }} />
                {area.name}
                <button onClick={() => removeArea(area._id)} className="opacity-60 hover:opacity-100 ml-0.5">
                  <X size={10} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selected.length < 2 ? (
        <div className="text-center py-16 card">
          <GitCompare size={40} className="mx-auto mb-3 text-slate-600" />
          <p className="text-slate-400 text-sm">Add at least 2 areas to start comparing</p>
        </div>
      ) : (
        <>
          {/* Score Cards */}
          <div className={`grid gap-4`} style={{ gridTemplateColumns: `repeat(${selected.length}, 1fr)` }}>
            {selected.map((area, i) => (
              <div key={area._id} className="card p-5 border-t-2" style={{ borderTopColor: COLORS[i] }}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-display font-bold text-white">{area.name}</h3>
                    <p className="text-slate-500 text-xs">{area.city}</p>
                  </div>
                  <span className={getCategoryBadge(area.category)}>{area.category}</span>
                </div>
                <div className="text-4xl font-display font-bold mb-1" style={{ color: COLORS[i] }}>
                  {formatScore(area.growth_score)}
                </div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest">Growth Score</div>
                <div className="mt-3 h-1.5 bg-surface-hover rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${area.growth_score}%`, background: COLORS[i] }} />
                </div>
              </div>
            ))}
          </div>

          {/* Radar Chart */}
          <div className="card p-5">
            <h2 className="font-display font-semibold text-white text-sm mb-4">Feature Radar Comparison</h2>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius={110}>
                <PolarGrid stroke="#252d3d" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                {selected.map((_, i) => (
                  <Radar key={i} name={selected[i].name} dataKey={`A${i}`}
                    stroke={COLORS[i]} fill={COLORS[i]} fillOpacity={0.15} strokeWidth={2} />
                ))}
                <Tooltip
                  contentStyle={{ background: '#161b27', border: '1px solid #252d3d', borderRadius: 8, fontSize: 11 }}
                />
              </RadarChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-2">
              {selected.map((area, i) => (
                <div key={area._id} className="flex items-center gap-1.5">
                  <div className="w-3 h-0.5 rounded" style={{ background: COLORS[i] }} />
                  <span className="text-xs text-slate-400">{area.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Metric-by-metric table */}
          <div className="card overflow-hidden">
            <div className="px-5 py-3 border-b border-surface-border">
              <h2 className="font-display font-semibold text-white text-sm">Metric Comparison</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-surface-border">
                    <th className="px-4 py-3 text-left text-[11px] text-slate-500 uppercase tracking-wider">Metric</th>
                    {selected.map((area, i) => (
                      <th key={area._id} className="px-4 py-3 text-left text-[11px] uppercase tracking-wider" style={{ color: COLORS[i] }}>
                        {area.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {METRICS.map(({ key, label, icon: Icon, max }) => {
                    const winnerId = getWinner(key)
                    return (
                      <tr key={key} className="border-b border-surface-border/50 hover:bg-surface-hover transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 text-slate-400">
                            <Icon size={12} />
                            <span>{label}</span>
                          </div>
                        </td>
                        {selected.map((area, i) => {
                          const val   = area[key] || 0
                          const isWin = area._id === winnerId
                          return (
                            <td key={area._id} className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-surface-hover rounded-full overflow-hidden max-w-[80px]">
                                  <div className="h-full rounded-full" style={{ width: `${(val / max) * 100}%`, background: COLORS[i] }} />
                                </div>
                                <span className={`font-semibold font-mono text-xs ${isWin ? 'text-white' : 'text-slate-400'}`}>
                                  {val.toFixed(1)}
                                </span>
                                {isWin && <span className="text-[10px] text-brand-400">★</span>}
                              </div>
                            </td>
                          )
                        })}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* AI Recommendation */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <Brain size={15} className="text-brand-400" />
              <h2 className="font-display font-semibold text-white text-sm">AI Recommendation</h2>
            </div>
            {(() => {
              const top = [...selected].sort((a, b) => (b.growth_score || 0) - (a.growth_score || 0))[0]
              return (
                <div className="bg-brand-500/10 border border-brand-500/20 rounded-lg p-4">
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Based on the multi-factor analysis, <strong className="text-brand-400">{top.name}</strong> shows
                    the strongest investment potential with a growth score of{' '}
                    <strong style={{ color: getScoreColor(top.growth_score) }}>{formatScore(top.growth_score)}</strong>.
                    {top.ai_explanation && ` ${top.ai_explanation}`}
                  </p>
                </div>
              )
            })()}
          </div>
        </>
      )}
    </div>
  )
}
