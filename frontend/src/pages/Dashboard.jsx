import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import { TrendingUp, MapPin, BarChart2, Zap, RefreshCw, ArrowUpRight } from 'lucide-react'
import { areaAPI } from '../services/api'
import Loader from '../components/Loader'
import AreaCard from '../components/AreaCard'
import toast from 'react-hot-toast'
import { getCategoryColor } from '../utils/helpers'

const PIE_COLORS = { High: '#22c55e', Medium: '#f59e0b', Low: '#ef4444' }

export default function Dashboard() {
  const [areas, setAreas]         = useState([])
  const [cityStats, setCityStats] = useState([])
  const [loading, setLoading]     = useState(true)
  const navigate = useNavigate()

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [areasRes, cityRes] = await Promise.all([
        areaAPI.getAll(),
        areaAPI.getCityStats(),
      ])
      setAreas(areasRes.data.data || [])
      setCityStats(cityRes.data.data || [])
    } catch {
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loader message="Loading dashboard…" />

  const highCount   = areas.filter(a => a.category === 'High').length
  const mediumCount = areas.filter(a => a.category === 'Medium').length
  const lowCount    = areas.filter(a => a.category === 'Low').length
  const avgScore    = areas.length ? (areas.reduce((s, a) => s + (a.growth_score || 0), 0) / areas.length).toFixed(1) : '—'
  const topAreas    = [...areas].sort((a, b) => (b.growth_score || 0) - (a.growth_score || 0)).slice(0, 6)

  const pieData = [
    { name: 'High',   value: highCount },
    { name: 'Medium', value: mediumCount },
    { name: 'Low',    value: lowCount },
  ].filter(d => d.value > 0)

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null
    return (
      <div className="card px-3 py-2 text-xs">
        <p className="text-slate-400">{payload[0].payload._id}</p>
        <p className="text-white font-semibold">{payload[0].value?.toFixed(1)} avg score</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">Real-time geospatial investment analytics</p>
        </div>
        <button onClick={loadData} className="btn-ghost flex items-center gap-2">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: MapPin,    label: 'Total Areas',   value: areas.length,  color: 'text-brand-400',  bg: 'bg-brand-500/10' },
          { icon: TrendingUp,label: 'Avg Growth Score', value: avgScore,  color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { icon: Zap,       label: 'High Growth',   value: highCount,   color: 'text-brand-400',  bg: 'bg-brand-500/10' },
          { icon: BarChart2, label: 'Cities Tracked',value: cityStats.length, color: 'text-purple-400', bg: 'bg-purple-500/10' },
        ].map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className="card p-4 animate-slide-up">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center`}>
                <Icon size={16} className={color} />
              </div>
              <ArrowUpRight size={14} className="text-slate-600" />
            </div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* City Bar Chart */}
        <div className="lg:col-span-2 card p-5">
          <h2 className="font-display font-semibold text-white text-sm mb-4">Average Growth Score by City</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={cityStats} barSize={28}>
              <XAxis dataKey="_id" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Bar dataKey="avgGrowthScore" radius={[4, 4, 0, 0]}>
                {cityStats.map((entry, i) => (
                  <Cell key={i} fill={getCategoryColor(entry.avgGrowthScore >= 70 ? 'High' : entry.avgGrowthScore >= 45 ? 'Medium' : 'Low')} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div className="card p-5">
          <h2 className="font-display font-semibold text-white text-sm mb-4">Growth Distribution</h2>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} innerRadius={45}>
                {pieData.map((entry) => (
                  <Cell key={entry.name} fill={PIE_COLORS[entry.name]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#161b27', border: '1px solid #252d3d', borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: '#e2e8f0' }}
              />
              <Legend formatter={(v) => <span style={{ color: '#94a3b8', fontSize: 11 }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Areas */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-white text-sm">Top Growth Areas</h2>
          <button onClick={() => navigate('/areas')} className="btn-ghost text-xs">View all →</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {topAreas.map(area => (
            <AreaCard key={area._id} area={area} />
          ))}
        </div>
      </div>

      {/* City Summary Table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-border">
          <h2 className="font-display font-semibold text-white text-sm">City Intelligence Summary</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-border">
                {['City', 'Areas', 'Avg Score', 'Avg Price Trend', 'Avg Rental Yield', 'High Growth'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[11px] text-slate-500 uppercase tracking-wider font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cityStats.map((city, i) => (
                <tr key={city._id} className={`border-b border-surface-border/50 hover:bg-surface-hover transition-colors ${i % 2 === 0 ? '' : 'bg-surface-hover/30'}`}>
                  <td className="px-4 py-3 font-medium text-white font-display">{city._id}</td>
                  <td className="px-4 py-3 text-slate-400">{city.totalAreas}</td>
                  <td className="px-4 py-3">
                    <span style={{ color: getCategoryColor(city.avgGrowthScore >= 70 ? 'High' : city.avgGrowthScore >= 45 ? 'Medium' : 'Low') }} className="font-semibold">
                      {city.avgGrowthScore?.toFixed(1)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400">{city.avgPriceTrend?.toFixed(1)}</td>
                  <td className="px-4 py-3 text-slate-400">{city.avgRentalYield?.toFixed(1)}%</td>
                  <td className="px-4 py-3">
                    <span className="badge-high">{city.highGrowthCount} areas</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
