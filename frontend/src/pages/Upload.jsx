import { useState, useRef } from 'react'
import { Upload as UploadIcon, FileText, CheckCircle, AlertCircle, X, Download } from 'lucide-react'
import { areaAPI } from '../services/api'
import toast from 'react-hot-toast'

const SAMPLE_CSV = `name,city,lat,lng,price_trend,rental_yield,infrastructure_score,demand_score,listing_density
Whitefield,Bangalore,12.9698,77.7499,8.5,6.2,9.1,8.3,7.2
Powai,Mumbai,19.1176,72.9060,6.8,5.8,9.1,8.7,7.2`

export default function Upload() {
  const [file, setFile]         = useState(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [result, setResult]     = useState(null)
  const inputRef = useRef()

  const handleFile = (f) => {
    if (!f) return
    const ext = f.name.split('.').pop().toLowerCase()
    if (!['csv', 'json'].includes(ext)) return toast.error('Only CSV and JSON files are supported')
    setFile(f)
    setResult(null)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleUpload = async () => {
    if (!file) return toast.error('Please select a file first')
    setUploading(true)
    try {
      const res = await areaAPI.upload(file)
      setResult({ success: true, ...res.data })
      toast.success(`Uploaded ${res.data.data?.created || 0} areas successfully`)
    } catch (err) {
      const msg = err.response?.data?.error || 'Upload failed'
      setResult({ success: false, error: msg })
      toast.error(msg)
    } finally {
      setUploading(false)
    }
  }

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'sample_data.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Upload Data</h1>
        <p className="text-slate-500 text-sm mt-0.5">Import real estate data via CSV or JSON files</p>
      </div>

      {/* Format Guide */}
      <div className="card p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-white text-sm">Required CSV Format</h2>
          <button onClick={downloadSample} className="btn-ghost flex items-center gap-1.5 text-xs">
            <Download size={12} /> Sample CSV
          </button>
        </div>
        <div className="bg-surface rounded-lg p-3 font-mono text-xs text-slate-400 overflow-x-auto">
          name,city,lat,lng,price_trend,rental_yield,infrastructure_score,demand_score,listing_density<br />
          Whitefield,Bangalore,12.97,77.75,8.5,6.2,9.1,8.3,7.2
        </div>
        <div className="grid grid-cols-2 gap-1.5 mt-2">
          {[
            ['name',               'Area name (string)'],
            ['city',               'City name (string)'],
            ['lat / lng',          'Coordinates (decimal)'],
            ['price_trend',        'Score 0–10'],
            ['rental_yield',       'Score 0–10'],
            ['infrastructure_score','Score 0–10'],
            ['demand_score',       'Score 0–10'],
            ['listing_density',    'Score 0–10'],
          ].map(([field, desc]) => (
            <div key={field} className="flex gap-2 text-[11px]">
              <code className="text-brand-400 font-mono shrink-0">{field}</code>
              <span className="text-slate-500">{desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Drop Zone */}
      <div
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
          dragging
            ? 'border-brand-500 bg-brand-500/10'
            : file
            ? 'border-brand-600/50 bg-brand-500/5'
            : 'border-surface-border hover:border-slate-600 hover:bg-surface-hover'
        }`}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.json"
          className="hidden"
          onChange={e => handleFile(e.target.files[0])}
        />

        {file ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-brand-500/20 flex items-center justify-center">
              <FileText size={22} className="text-brand-400" />
            </div>
            <div>
              <p className="font-medium text-white text-sm">{file.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
            <button
              onClick={e => { e.stopPropagation(); setFile(null); setResult(null) }}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-400 transition-colors"
            >
              <X size={12} /> Remove
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-surface-hover flex items-center justify-center">
              <UploadIcon size={22} className="text-slate-500" />
            </div>
            <div>
              <p className="text-white text-sm font-medium">Drop CSV or JSON file here</p>
              <p className="text-slate-500 text-xs mt-1">or click to browse — max 10MB</p>
            </div>
          </div>
        )}
      </div>

      {/* Upload Button */}
      {file && (
        <button
          onClick={handleUpload}
          disabled={uploading}
          className="btn-primary w-full flex items-center justify-center gap-2 py-3"
        >
          {uploading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Processing…
            </>
          ) : (
            <>
              <UploadIcon size={16} /> Upload & Process
            </>
          )}
        </button>
      )}

      {/* Result */}
      {result && (
        <div className={`card p-5 border ${result.success ? 'border-brand-500/30' : 'border-red-500/30'} animate-slide-up`}>
          <div className="flex items-center gap-2 mb-3">
            {result.success
              ? <CheckCircle size={16} className="text-brand-400" />
              : <AlertCircle size={16} className="text-red-400" />
            }
            <h3 className="font-semibold text-white text-sm">
              {result.success ? 'Upload Complete' : 'Upload Failed'}
            </h3>
          </div>

          {result.success && result.data && (
            <div className="grid grid-cols-3 gap-3 mb-3">
              {[
                ['Created',  result.data.created,  'text-brand-400'],
                ['Failed',   result.data.failed,   'text-red-400'],
                ['Total',    (result.data.created || 0) + (result.data.failed || 0), 'text-white'],
              ].map(([label, val, color]) => (
                <div key={label} className="bg-surface-hover rounded-lg p-3 text-center">
                  <div className={`text-xl font-display font-bold ${color}`}>{val}</div>
                  <div className="text-[10px] text-slate-500">{label}</div>
                </div>
              ))}
            </div>
          )}

          {!result.success && (
            <p className="text-red-400 text-sm">{result.error}</p>
          )}

          {result.data?.errors?.length > 0 && (
            <div className="mt-3">
              <p className="text-[11px] text-slate-500 mb-2">Row errors:</p>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {result.data.errors.map((e, i) => (
                  <div key={i} className="text-[11px] text-red-400 bg-red-500/10 rounded px-2 py-1 font-mono">
                    {e.area || 'Row'}: {e.error || JSON.stringify(e)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
