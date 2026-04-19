import { getScoreColor } from '../utils/helpers'

export default function ScoreGauge({ score, size = 120 }) {
  const color = getScoreColor(score || 0)
  const radius = (size / 2) - 10
  const circumference = Math.PI * radius // half-circle
  const progress = ((score || 0) / 100) * circumference
  const strokeWidth = size / 14

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size / 2 + 10 }}>
        <svg
          width={size}
          height={size / 2 + 10}
          viewBox={`0 0 ${size} ${size / 2 + 10}`}
        >
          {/* Background arc */}
          <path
            d={describeArc(size / 2, size / 2, radius, -180, 0)}
            fill="none"
            stroke="#1e2535"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          {/* Progress arc */}
          <path
            d={describeArc(size / 2, size / 2, radius, -180, 0)}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${progress} ${circumference}`}
            style={{ transition: 'stroke-dasharray 1s ease-out' }}
          />
        </svg>

        {/* Score value */}
        <div className="absolute bottom-0 w-full flex flex-col items-center">
          <span className="font-display font-bold text-2xl" style={{ color }}>
            {score != null ? score.toFixed(0) : '—'}
          </span>
        </div>
      </div>
      <div className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
        Growth Score
      </div>
    </div>
  )
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const large = endAngle - startAngle <= 180 ? 0 : 1
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y}`
}
