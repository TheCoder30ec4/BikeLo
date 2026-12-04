// Static placeholder. Replaced by the animated assembly in T4.
export default function BikeAssembly({
  className,
}: {
  className?: string
  autoplay?: boolean
}) {
  return (
    <svg
      viewBox="0 0 480 240"
      className={className}
      role="img"
      aria-label="Motorcycle outline"
      fill="none"
      stroke="var(--brand-ink)"
      strokeWidth="8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="110" cy="170" r="54" />
      <circle cx="380" cy="170" r="54" />
      <path d="M110 170L190 90H300L380 170" />
      <path d="M190 90L230 170H300" />
      <path d="M300 90L330 50H370" />
      <path d="M170 76H250" stroke="var(--brand-red)" />
    </svg>
  )
}
