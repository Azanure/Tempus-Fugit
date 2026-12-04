import type { CSSProperties } from 'react'

export function CocheAnimee() {
  return (
    <span className="coche-animee" aria-hidden="true">
      <svg viewBox="0 0 52 52">
        <circle className="coche-cercle" cx="26" cy="26" r="24" />
        <path className="coche-trait" d="M15 27 l7 7 l15 -16" />
      </svg>
      {Array.from({ length: 8 }, (_, rang) => (
        <span key={rang} className="coche-eclat" style={{ '--rang': rang } as CSSProperties} />
      ))}
    </span>
  )
}

export function billets(nombre: number): string {
  return nombre > 1 ? `${nombre} billets` : `${nombre} billet`
}
