import { useState, useEffect } from 'react'
import { Search, Filter, SlidersHorizontal } from 'lucide-react'
import { areaAPI } from '../services/api'
import AreaCard from '../components/AreaCard'
import Loader from '../components/Loader'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const CITIES    = ['All Cities', 'Bangalore', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Chennai']
const CATS      = ['All', 'High', 'Medium', 'Low']
const SORTS     = [
  { label: 'Growth Score ↓', value: 'score_desc' },
  { label: 'Growth Score ↑', value: 'score_asc'  },
  { label: 'Name A–Z',       value: 'name_asc'   },
  { label: 'Price Trend ↓',  value: 'price_desc' },
]

export default function Areas() {
  const [areas, setAreas]     = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [city, setCity]       = useState('All Cities')
  const [cat, setCat]         = useState('All')
  const [sort, setSort]       = useState('score_desc')

  useEffect(() => { load() }, [])

  const load = async () => {
    try {
      const res = await areaAPI.getAll()
      setAreas(res.data.data || [])
    } catch { toast.error('Failed to load areas') }
    finally { setLoading(false) }
  }

  const displayed = areas
    .filter(a => {
      const matchCity = city === 'All Cities' || a.city === city
      const matchCat  = cat === 'All' || a.category === cat
      const matchQ    = !search ||
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.city.toLowerCase().includes(search.toLowerCase())
      return matchCity && matchCat && matchQ
    })
    .sort((a, b) => {
      if (sort === 'score_desc') return (b.growth_score || 0) - (a.growth_score || 0)
      if (sort === 'score_asc')  return (a.growth_score || 0) - (b.growth_score || 0)
      if (sort === 'name_asc')   return a.name.localeCompare(b.name)
      if (sort === 'price_desc') return (b.price_trend || 0) - (a.price_trend || 0)
      return 0
    })

  if (loading) return <Loader message="Loading areas…" />

  return (
    <div className="p-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-white">All Areas</h1>
        <p className="text-slate-500 text-sm mt-0.5">{displayed.length} of {areas.length} areas</p>
      </div>

      {/* Filters */}
      <div className="card p-4 space-y-3">
        {/* Search */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search areas or cities…"
            className="input pl-8"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          {/* City filter */}
          <div className="flex items-center gap-1.5">
            <Filter size={12} className="text-slate-500" />
            <select
              value={city}
              onChange={e => setCity(e.target.value)}
              className="input w-auto text-xs py-1.5 cursor-pointer"
            >
              {CITIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>

          {/* Category pills */}
          <div className="flex gap-1.5 flex-wrap">
            {CATS.map(c => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={clsx(
                  'px-3 py-1 rounded-full text-xs border transition-all',
                  cat === c
                    ? c === 'High'   ? 'bg-brand-500/20 text-brand-400 border-brand-500/40'
                    : c === 'Medium' ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                    : c === 'Low'    ? 'bg-red-500/20 text-red-400 border-red-500/40'
                    :                 'bg-surface-hover text-white border-surface-border'
                    : 'text-slate-400 border-transparent hover:text-white hover:border-surface-border'
                )}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Sort */}
          <div className="flex items-center gap-1.5 ml-auto">
            <SlidersHorizontal size={12} className="text-slate-500" />
            <select
              value={sort}
              onChange={e => setSort(e.target.value)}
              className="input w-auto text-xs py-1.5 cursor-pointer"
            >
              {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Grid */}
      {displayed.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <Search size={32} className="mx-auto mb-3 opacity-30" />
          <p>No areas found matching your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {displayed.map(area => (
            <AreaCard key={area._id} area={area} />
          ))}
        </div>
      )}
    </div>
  )
}
