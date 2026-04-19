import { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet'
import { useNavigate } from 'react-router-dom'
import { areaAPI } from '../services/api'
import { getScoreColor, getCategoryBadge, formatScore } from '../utils/helpers'
import Loader from '../components/Loader'
import toast from 'react-hot-toast'
import { Filter, Layers, MapPin } from 'lucide-react'
import clsx from 'clsx'

// Legend overlay component
function MapLegend() {
  return (
    <div className="absolute bottom-8 left-4 z-[1000] card px-3 py-2.5 space-y-1.5 shadow-xl">
      <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-2 font-medium">Growth Score</div>
      {[
        { label: 'High (70–100)', color: '#22c55e' },
        { label: 'Medium (45–69)', color: '#f59e0b' },
        { label: 'Low (0–44)', color: '#ef4444' },
      ].map(({ label, color }) => (
        <div key={label} className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full border-2" style={{ borderColor: color, backgroundColor: color + '40' }} />
          <span className="text-[11px] text-slate-400">{label}</span>
        </div>
      ))}
    </div>
  )
}

// Fly-to controller
function FlyTo({ center }) {
  const map = useMap()
  useEffect(() => {
    if (center) map.flyTo(center, 13, { duration: 1.2 })
  }, [center, map])
  return null
}

export default function MapView() {
  const [areas, setAreas]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [filter, setFilter]       = useState('all')   // all | High | Medium | Low
  const [flyTo, setFlyTo]         = useState(null)
  const [selected, setSelected]   = useState(null)
  const navigate = useNavigate()

  useEffect(() => { loadAreas() }, [])

  const loadAreas = async () => {
    try {
      const res = await areaAPI.getAll()
      setAreas(res.data.data || [])
    } catch {
      toast.error('Failed to load map data')
    } finally {
      setLoading(false)
    }
  }

  const filtered = filter === 'all' ? areas : areas.filter(a => a.category === filter)

  const centerIndia = [20.5937, 78.9629]

  if (loading) return <Loader message="Loading map data…" />

  return (
    <div className="flex h-screen flex-col">
      {/* Toolbar */}
      <div className="px-5 py-3 border-b border-surface-border bg-surface-card flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-1.5">
          <Layers size={15} className="text-slate-500" />
          <span className="text-sm font-display font-medium text-white">Map View</span>
          <span className="text-xs text-slate-500 ml-1">— {filtered.length} areas</span>
        </div>

        {/* Filter pills */}
        <div className="flex items-center gap-1.5 ml-auto">
          <Filter size={13} className="text-slate-500" />
          {['all', 'High', 'Medium', 'Low'].map(cat => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={clsx(
                'px-3 py-1 rounded-full text-xs font-medium transition-all border',
                filter === cat
                  ? cat === 'High'   ? 'bg-brand-500/20 text-brand-400 border-brand-500/40'
                  : cat === 'Medium' ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                  : cat === 'Low'    ? 'bg-red-500/20 text-red-400 border-red-500/40'
                  :                   'bg-surface-hover text-white border-surface-border'
                  : 'text-slate-400 border-transparent hover:border-surface-border hover:text-white'
              )}
            >
              {cat === 'all' ? 'All' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 relative">
        <MapContainer
          center={centerIndia}
          zoom={5}
          style={{ height: '100%', width: '100%' }}
          zoomControl={true}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
          />

          {flyTo && <FlyTo center={flyTo} />}

          {filtered.map(area => {
            const color = getScoreColor(area.growth_score)
            const radius = 6 + (area.growth_score || 0) / 10  // bigger = higher score

            return (
              <CircleMarker
                key={area._id}
                center={[area.lat, area.lng]}
                radius={radius}
                pathOptions={{
                  color,
                  fillColor: color,
                  fillOpacity: 0.75,
                  weight: 1.5,
                  opacity: 0.9,
                }}
                eventHandlers={{
                  click: () => {
                    setSelected(area)
                    setFlyTo([area.lat, area.lng])
                  },
                }}
              >
                <Popup>
                  <div className="min-w-[180px] py-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-display font-bold text-white text-sm leading-tight">{area.name}</h3>
                        <div className="flex items-center gap-1 mt-0.5">
                          <MapPin size={10} className="text-slate-500" />
                          <span className="text-[11px] text-slate-400">{area.city}</span>
                        </div>
                      </div>
                      <span className={getCategoryBadge(area.category)}>{area.category}</span>
                    </div>

                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="text-2xl font-display font-bold" style={{ color }}>
                        {formatScore(area.growth_score)}
                      </span>
                      <span className="text-[11px] text-slate-500">/ 100</span>
                    </div>

                    <div className="h-1 bg-[#1e2535] rounded-full mb-3 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${area.growth_score}%`, backgroundColor: color }} />
                    </div>

                    {area.ai_explanation && (
                      <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">{area.ai_explanation}</p>
                    )}

                    <div className="grid grid-cols-3 gap-1 mb-3">
                      {[
                        ['Price', area.price_trend],
                        ['Yield', area.rental_yield],
                        ['Infra', area.infrastructure_score],
                      ].map(([label, val]) => (
                        <div key={label} className="bg-[#1e2535] rounded p-1.5 text-center">
                          <div className="text-white text-xs font-semibold">{val?.toFixed(1)}</div>
                          <div className="text-[9px] text-slate-500">{label}</div>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => navigate(`/areas/${area._id}`)}
                      className="w-full bg-brand-600 hover:bg-brand-500 text-white text-xs py-1.5 rounded-lg transition-colors font-medium"
                    >
                      View Full Details →
                    </button>
                  </div>
                </Popup>
              </CircleMarker>
            )
          })}
        </MapContainer>

        <MapLegend />

        {/* Area sidebar on click */}
        {selected && (
          <div className="absolute top-4 right-4 w-64 card p-4 z-[1000] animate-slide-up shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-semibold text-white text-sm">{selected.name}</h3>
              <button onClick={() => setSelected(null)} className="text-slate-500 hover:text-white text-xs">✕</button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                ['City', selected.city],
                ['Growth Score', formatScore(selected.growth_score)],
                ['Category', selected.category],
                ['Price Trend', selected.price_trend?.toFixed(1)],
                ['Rental Yield', selected.rental_yield?.toFixed(1) + '%'],
                ['Infra Score', selected.infrastructure_score?.toFixed(1)],
                ['Demand', selected.demand_score?.toFixed(1)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-slate-500">{k}</span>
                  <span className="text-white font-medium">{v}</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => navigate(`/areas/${selected._id}`)}
              className="btn-primary w-full mt-3 text-xs"
            >
              Full Analysis →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
