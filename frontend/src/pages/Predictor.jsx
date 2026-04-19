import { useState } from 'react'
import { TrendingUp, Brain, Zap, Home, Users, LayoutGrid, BarChart2 } from 'lucide-react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts'
import { areaAPI } from '../services/api'
import { getScoreColor, getCategoryBadge } from '../utils/helpers'
import ScoreGauge from '../components/ScoreGauge'
import toast from 'react-hot-toast'

const FEATURES = [
  { key: 'price_trend',           label: 'Price Trend',           icon: TrendingUp, desc: 'Year-over-year price appreciation rate' },
  { key: 'rental_yield',          label: 'Rental Yield',          icon: Home,       desc: 'Annual rental income as % of property value' },
  { key: 'infrastructure_score',  label: 'Infrastructure Score',  icon: Zap,        desc: 'Metro, roads, airports, utilities development' },
  { key: 'demand_score',          label: 'Demand Score',          icon: Users,      desc: 'Buyer and renter demand intensity' },
  { key: 'listing_density',       label: 'Listing Density',       icon: LayoutGrid, desc: 'Number of active listings in the area' },
]

const DEFAULT_VALS = { price_trend: 7, rental_yield: 6, infrastructure_score: 7, demand_score: 7, listing_density: 5 }

export default function Predictor() {
  const [values, setValues]   = useState(DEFAULT_VALS)
  const [result, setResult]   = useState(null)
  const [loading, setLoading] = useState(false)

  const handleSlider = (key, val) => setValues(prev => ({ ...prev, [key]: parseFloat(val) }))

  const predict = async () => {
    setLoading(true)
    try {
      const res = await areaAPI.predict(values)
      setResult(res.data.data)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Prediction failed')
    } finally {
      setLoading(false)
    }
  }

  const radarData = FEATURES.map(f => ({
    subject: f.label.split(' ')[0],
    value: (values[f.key] / 10) * 100,
  }))

  const color = result ? getScoreColor(result.growth_score) : '#64748b'

  return (
    <div className="p-6 space-y-6 animate-fade-in max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <Brain size={20} className="text-brand-400" /> Growth Predictor
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">Adjust feature scores to simulate ML predictions</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Sliders */}
        <div className="card p-5 space-y-5">
          <h2 className="font-display font-semibold text-white text-sm">Feature Inputs</h2>

          {FEATURES.map(({ key, label, icon: Icon, desc }) => (
            <div key={key}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <Icon size={13} className="text-slate-500" />
                  <span className="text-sm text-slate-300 font-medium">{label}</span>
                </div>
                <div className="font-mono text-sm font-bold text-white bg-surface-hover px-2 py-0.5 rounded">
                  {values[key].toFixed(1)}
                </div>
              </div>
              <input
                type="range"
                min="0" max="10" step="0.1"
                value={values[key]}
                onChange={e => handleSlider(key, e.target.value)}
                className="w-full h-1.5 rounded-full appearance-none bg-surface-hover cursor-pointer"
                style={{
                  background: `linear-gradient(to right, ${getScoreColor((values[key] / 10) * 100)} 0%, ${getScoreColor((values[key] / 10) * 100)} ${values[key] * 10}%, #1e2535 ${values[key] * 10}%, #1e2535 100%)`
                }}
              />
              <p className="text-[10px] text-slate-600 mt-1">{desc}</p>
            </div>
          ))}

          <div className="flex gap-3 pt-2">
            <button
              onClick={predict}
              disabled={loading}
              className="btn-primary flex-1 flex items-center justify-center gap-2 py-2.5"
            >
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Predicting…</>
              ) : (
                <><BarChart2 size={15} /> Run Prediction</>
              )}
            </button>
            <button
              onClick={() => { setValues(DEFAULT_VALS); setResult(null) }}
              className="btn-ghost border border-surface-border"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Radar + Result */}
        <div className="space-y-4">
          {/* Radar preview */}
          <div className="card p-5">
            <h2 className="font-display font-semibold text-white text-sm mb-3">Feature Profile Preview</h2>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius={80}>
                <PolarGrid stroke="#252d3d" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar dataKey="value" stroke="#22c55e" fill="#22c55e" fillOpacity={0.2} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Result */}
          {result ? (
            <div className="card p-5 animate-slide-up border" style={{ borderColor: color + '40' }}>
              <h2 className="font-display font-semibold text-white text-sm mb-4">Prediction Result</h2>
              <div className="flex items-center justify-around">
                <ScoreGauge score={result.growth_score} size={140} />
                <div className="space-y-3">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Category</div>
                    <span className={getCategoryBadge(result.category)} style={{ fontSize: '13px' }}>
                      {result.category} Growth
                    </span>
                  </div>
                  {result.confidence && (
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Confidence</div>
                      <div className="font-mono font-bold" style={{ color }}>
                        {(result.confidence * 100).toFixed(0)}%
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Feature Importances */}
              {result.feature_importances && (
                <div className="mt-4 pt-4 border-t border-surface-border">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-3">Feature Importances</p>
                  <div className="space-y-2">
                    {Object.entries(result.feature_importances)
                      .sort(([, a], [, b]) => b - a)
                      .map(([feat, imp]) => (
                        <div key={feat} className="flex items-center gap-2">
                          <span className="text-xs text-slate-400 w-36 truncate">{feat.replace(/_/g, ' ')}</span>
                          <div className="flex-1 h-1.5 bg-surface-hover rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-brand-500" style={{ width: `${imp * 100}%` }} />
                          </div>
                          <span className="text-xs font-mono text-slate-500">{(imp * 100).toFixed(1)}%</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Interpretation */}
              <div className="mt-4 bg-surface-hover rounded-lg p-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  {result.category === 'High'
                    ? '🟢 Strong investment opportunity. This area shows high growth potential driven by solid fundamentals.'
                    : result.category === 'Medium'
                    ? '🟡 Moderate investment opportunity. Consider this area for medium-term capital appreciation.'
                    : '🔴 Lower priority for immediate investment. Better opportunities may exist in other areas.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="card p-8 text-center border-dashed">
              <Brain size={32} className="mx-auto mb-3 text-slate-600" />
              <p className="text-slate-500 text-sm">Adjust sliders and click <br/><strong className="text-white">Run Prediction</strong> to see results</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
