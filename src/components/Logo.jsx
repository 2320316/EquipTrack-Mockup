// Dot-grid mark in the spirit of the Byte-Sized Solutions logo.
export function LogoMark({ size = 28 }) {
  const dots = []
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (c <= r + 1) dots.push([c, r])
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      {dots.map(([c, r]) => <circle key={`${c}-${r}`} cx={3 + c * 5.2} cy={5 + r * 5.2} r="1.8" fill="#1a54c7" />)}
      <circle cx="22" cy="3" r="1.6" fill="#f47b20" />
      <circle cx="27" cy="3" r="1.6" fill="#f47b20" />
    </svg>
  )
}

export default function Logo() {
  return (
    <span className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink">
      <LogoMark />
      <span>EquipTrack <span className="text-brand-dark">Rental</span></span>
    </span>
  )
}
