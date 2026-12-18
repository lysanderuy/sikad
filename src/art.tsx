import type { SceneState } from './contract'
import styles from './art.module.css'

const colors = ['#e6a93f', '#61a7a0', '#db805f', '#789c63']
function hash(s: string) {
  return [...s].reduce((n, c) => n + c.charCodeAt(0), 0)
}
function Person({ color = '#eaa85d' }: { color?: string }) {
  return (
    <g>
      <path
        d="M7 1h4V0h4v2h4v2h2v3h2v8h-2v3h-3v2h2v2h1v5h-3v4h-6v-3h-1v3H5v-4H2v-6h2v-2h2v-1H3v-3H1V7h2V5h2V3h2z"
        fill="#302836"
      />
      <path d="M7 4h4V2h3v2h4v2h2v2h1v5H4V8h2V6h2z" fill="#704139" />
      <path d="M7 6h3V5h3v2h-3v1H7zm9 0h2v3h-2z" fill="#ae6547" />
      <path d="M6 11h5V9h2v2h5v3h2v2h-3v2H7v-2H4v-2h2z" fill="#e69a69" />
      <path d="M7 12h10v5H7z" fill="#ffcb90" />
      <path d="M8 12h2v3H8zm6 0h2v3h-2z" fill="#332535" />
      <path fill="#e98664" d="M6 15h3v1H6zm10 0h3v1h-3z" />
      <path d="M7 19h10v2h2v3h-3v3H8v-3H5v-3h2z" fill={color} />
      <path d="M4 23h3v3H4zm13 0h3v3h-3zM10 19h4v1h-4z" fill="#ffc782" />
      <path d="M7 26h10v2H7z" fill="#485b78" />
    </g>
  )
}
function Tuk({ color = '#e6a93f' }: { color?: string }) {
  return (
    <g>
      <path d="M3 29h49v3H3z" fill="#5f6368" opacity=".44" />
      <path fill="#26353a" d="M4 5h3V3h33v2h3v4h-4v5h5v2h3v3h4v4h-8v3H5v-5H3v-7h2z" />
      <path d="M7 5h32v2H7zM5 16h15v6H5zM23 17h5v6h-5zM39 16h5v2h2v3h-7z" fill={color} />
      <path d="M7 9h12v6H7zm16 0h4v7h-4z" fill="#80b8b4" />
      <path d="M8 9h8v2h-5v2H8zM7 17h10v1H7zm3-12h21v1H10z" fill="#fff1c6" />
      <path d="M29 9h8v13h-8z" fill="#546665" />
      <path d="M31 10h4v3h-4zm-1 3h6v4h-6z" fill="#ffbc7e" />
      <path d="M30 9h6v3h-6z" fill="#442f2d" />
      <path d="M29 16h6v2h3v2h-9z" fill="#faf2d5" />
      <path d="M8 19h7v2H8z" fill="#fff8cb" />
      <path d="M4 18h2v3H4z" fill="#e26045" />
      <path d="M45 16h3v3h-3z" fill="#ffe486" />
      {[13, 43].map((x) => (
        <g key={x} transform={`translate(${x} 26)`}>
          <path d="M-3 -5h6v2h2v6H3v2h-6V3h-2v-6h2z" fill="#28313d" />
          <path d="M-2 -2h4v4h-4z" fill="#d3d5c5" />
          <path d="M-1 -1h2v2h-2z" fill="#68767c" />
        </g>
      ))}
    </g>
  )
}
function Palm() {
  return (
    <g>
      <path d="M-3 0h6v-20H0v-14h-2v-12h-6v16h3v15h2z" fill="#79583b" />
      <path d="M0 -3h2v-11H0zm-3 -16h2v-9h-2zm-2 -12h2v-10h-2z" fill="#cc9054" />
      <path
        fill="#2d694f"
        d="M-7 -43h-7v3h-6v5h-5v4h-5v-9h4v-5h5v-4h9v-3h-11v-4h-6v-4h16v3h5v5h4v-8h5v-4h13v4H8v4H4v6h11v3h6v5h4v7h-5v-4h-6v-3H4v4h5v8h-4v-4H1v-4h-7v5h-5v6h-4v-10h3v-4h5z"
      />
      <path
        fill="#61a74f"
        d="M-29 -40h5v-5h6v-3h11v3h-8v3h-8v4h-6zm6-19h8v3h5v3h-6v-2h-7zm20 9v-8h4v-4h9v2H5v4H1v6zm4 2h13v3h5v3h-7v-2H1z"
      />
      <path d="M-7 -45h4v4h-4zm5 1h3v3h-3z" fill="#b7853c" />
    </g>
  )
}
function House() {
  return (
    <g>
      <rect x="5" y="13" width="36" height="24" fill="#ead5ae" />
      <rect x="8" y="16" width="30" height="19" fill="#fff1d0" />
      <path d="M2 14h4V10h5V7h5V4h14v3h5v3h5v4h4v3H2z" fill="#a9543d" />
      <path d="M8 12h5V9h5V6h10v3h5v3h5v2H8z" fill="#d17a52" />
      <path d="M13 11h4m7-3h4m2 4h4" stroke="#f0a46b" />
      <rect x="11" y="20" width="8" height="8" fill="#598c86" />
      <path d="M15 20v8m-4-4h8" stroke="#e8d4ae" />
      <rect x="26" y="19" width="8" height="16" fill="#876246" />
      <rect x="31" y="26" width="1" height="2" fill="#f2c96c" />
      <rect x="3" y="35" width="40" height="3" fill="#b8a484" />
    </g>
  )
}
function Gate() {
  return (
    <g>
      <rect x="3" y="7" width="5" height="31" fill="#e8d6b3" />
      <rect x="36" y="7" width="5" height="31" fill="#e8d6b3" />
      <rect x="1" y="5" width="9" height="4" fill="#a65e43" />
      <rect x="34" y="5" width="9" height="4" fill="#a65e43" />
      <path
        d="M8 17h28v2H8zm0 13h28v2H8zm3-12h2v13h-2zm6 0h2v13h-2zm6 0h2v13h-2zm6 0h2v13h-2z"
        fill="#557364"
      />
    </g>
  )
}
export function Sprite({
  kind,
  seed = '',
  size = 64,
}: {
  kind: 'driver' | 'homeowner' | 'vehicle' | 'house' | 'gate' | 'admin'
  seed?: string
  size?: number
}) {
  const color = colors[hash(seed) % colors.length]
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" shapeRendering="crispEdges" aria-hidden="true">
      <rect width="56" height="56" rx="8" fill="#edf4e8" />
      {kind === 'vehicle' ? (
        <g transform="translate(1 13)">
          <Tuk color={color} />
        </g>
      ) : kind === 'house' ? (
        <g transform="translate(6 8)">
          <House />
        </g>
      ) : kind === 'gate' ? (
        <g transform="translate(6 8)">
          <Gate />
        </g>
      ) : (
        <g transform="translate(11 6) scale(1.42)">
          <Person color={kind === 'admin' ? '#648e82' : kind === 'driver' ? '#e6a93f' : color} />
        </g>
      )}
    </svg>
  )
}
export function Scene({
  state,
  count,
  vehicle,
}: {
  state: SceneState
  count: number
  vehicle?: string | null
}) {
  const moving = state === 'driving' || state === 'riding'
  const amount =
    state === 'empty' || state === 'waiting'
      ? 0
      : state === 'terminal'
        ? Math.min(3, Math.max(0, count))
        : 1
  return (
    <svg
      className={styles.scene}
      viewBox="0 0 360 120"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Village scene: ${state}${state === 'terminal' ? `, ${count} vehicles in queue` : ''}`}
    >
      <rect width="360" height="120" fill="#a8d9df" />
      <rect y="49" width="360" height="35" fill="#b2d596" />
      <path d="M0 50h35v-5h18v5h29v-7h29v7h55v-6h35v6h42v-8h32v8h39v-5h46v20H0z" fill="#8cbd83" />
      <path
        d="M30 19h18v-4h12v4h8v5H30zm156 4h12v-4h15v4h9v4h-36zm111-9h12v-4h13v4h11v5h-36z"
        fill="#e7f4e6"
      />
      <rect x="0" y="74" width="360" height="46" fill="#a8aaa0" />
      <rect x="0" y="74" width="360" height="4" fill="#d6cbb2" />
      <path
        d="M0 99h42v2H0zm63 0h42v2H63zm64 0h42v2h-42zm64 0h42v2h-42zm64 0h42v2h-42zm64 0h41v2h-41z"
        fill="#e9dfb9"
      />
      <path d="M0 51h360v22H0z" fill="#83b968" />
      <path d="M0 62h168v10H0zm249 0h111v10H249z" fill="#dbc899" />
      <path d="M0 61h165v3H0zm250 0h110v3H250z" fill="#ad7953" />
      {Array.from({ length: 12 }, (_, n) => (
        <path key={n} fill="#f3e0bb" d={`M${n * 14} 59h3v13h-3z`} />
      ))}
      <g transform="translate(102 30) scale(1.17)">
        <House />
      </g>
      <g transform="translate(84 73)">
        <Palm />
      </g>
      <g transform="translate(317 73)">
        <Palm />
      </g>
      <g transform="translate(18 36)">
        <House />
      </g>
      <g transform="translate(261 35)">
        <House />
      </g>
      <g transform="translate(209 40)">
        <Gate />
      </g>
      <path d="M0 67h11V47h4v20h9v8H0zm319 0h9V37h4v30h12v8h-25z" fill="#6b6145" />
      <path d="M1 47h8v-7h7v-5h8v4h8v7h5v7H0zm305-8h6v-7h7v-6h11v-3h10v5h9v5h6v10h-49z" fill="#3e7951" />
      <path d="M5 43h7v-5h10v4h8v4H5zm308-7h9v-6h12v-3h8v6h7v4h-36z" fill="#69a65f" />
      <path d="M40 72h7v-5h6v-3h8v4h6v7H40zm252 0h5v-7h6v-3h8v4h7v9h-26z" fill="#537c4d" />
      <path d="M43 69h4v-3h4v3h4v-4h4v4h4v3H43zm255 0h4v-4h4v3h4v-4h4v5h3v3h-19z" fill="#d76e89" />
      <g transform="translate(165 48)">
        <rect x="0" y="8" width="31" height="23" fill="#e9d3ae" />
        <rect x="3" y="11" width="25" height="17" fill="#fff1d3" />
        <path d="M-3 9h4V6h5V3h19v3h5v3h4v3H-3z" fill="#a85d43" />
        <rect x="6" y="15" width="12" height="9" fill="#7eaaa1" />
        <rect x="21" y="14" width="5" height="14" fill="#9b7855" />
        <rect x="-3" y="28" width="37" height="3" fill="#baaa8e" />
      </g>
      <path d="M-2 115h20v-4h14v3h20v3h38v3H0zm292 3h27v-4h12v-5h7v5h9v-3h15v9h-70z" fill="#648b52" />
      <path d="M4 115h6v2H4zm18-2h4v2h-4zm312-1h4v3h-4zm17 2h5v2h-5z" fill="#f7cb65" />
      <path d="M128 15h5v2h4v-2h5v2h-4v2h-6v-2h-4zm18 6h4v2h3v-2h4v2h-3v2h-5v-2h-3z" fill="#557f7e" />
      <g transform="translate(192 56) scale(.7)">
        <Person color="#5686aa" />
      </g>
      {(state === 'waiting' || state === 'arrived') && (
        <g transform="translate(271 58) scale(.86)">
          <Person color="#d97e72" />
        </g>
      )}
      {Array.from({ length: amount }, (_, i) => (
        <g
          key={i}
          className={moving ? styles.moving : state === 'arrived' ? styles.arrived : undefined}
          transform={`translate(${state === 'terminal' ? 18 + i * 55 : state === 'arrived' ? 216 : 135} 71)`}
        >
          <Tuk color={colors[(hash(vehicle || '') + i) % colors.length]} />
        </g>
      ))}
      <path d="M0 113h20v2H0zm92-5h8v1h-8zm189 5h16v2h-16zm59-5h10v1h-10z" fill="#929a91" opacity=".6" />
    </svg>
  )
}
