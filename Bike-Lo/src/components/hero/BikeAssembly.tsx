import { useCallback, useEffect, useRef } from 'react'
import { createTimeline, svg, stagger } from 'animejs'

type Timeline = ReturnType<typeof createTimeline>

const INK = 'var(--brand-ink)'
const RED = 'var(--brand-red)'
const PAPER = 'var(--surface-2, #F2F2F0)'
const TANK = 'M345 228C355 178 440 160 492 192L508 226C450 244 390 248 345 228Z'
const BOX = { transformBox: 'fill-box', transformOrigin: 'center' } as const

const angles = Array.from({ length: 18 }, (_, i) => (i * Math.PI * 2) / 18)

function Wheel({ part, cx }: { part: string; cx: number }) {
  return (
    <g data-part={part} style={BOX}>
      <g className="spin" style={BOX}>
        <circle cx={cx} cy={335} r={88} fill="none" strokeWidth={12} />
        <circle cx={cx} cy={335} r={70} fill="none" strokeWidth={3} />
        {angles.map((a, i) => (
          <line
            key={i}
            className="spoke"
            x1={cx + Math.cos(a) * 14}
            y1={335 + Math.sin(a) * 14}
            x2={cx + Math.cos(a) * 70}
            y2={335 + Math.sin(a) * 70}
            strokeWidth={1.6}
          />
        ))}
        <circle cx={cx} cy={335} r={14} fill={PAPER} strokeWidth={4} />
      </g>
    </g>
  )
}

export default function BikeAssembly({
  className,
  autoplay = true,
}: {
  className?: string
  autoplay?: boolean
}) {
  const root = useRef<SVGSVGElement>(null)
  const tl = useRef<Timeline | null>(null)

  const build = useCallback((el: SVGSVGElement): Timeline => {
    const q = (s: string) => Array.from(el.querySelectorAll<SVGElement>(s))
    const part = (n: string) => q(`[data-part="${n}"]`)
    const t = createTimeline({ autoplay: false, defaults: { ease: 'outCubic' } })

    // a. wheels roll in from opposite sides, spin, spokes draw
    t.add(part('rear-wheel'), { x: { from: -420 }, rotate: { from: -360 }, opacity: { from: 0 }, duration: 900, ease: 'outQuart' }, 0)
      .add(part('front-wheel'), { x: { from: 420 }, rotate: { from: 360 }, opacity: { from: 0 }, duration: 900, ease: 'outQuart' }, 0)
      .add(svg.createDrawable(q('.spoke')), { draw: ['0 0', '0 1'], duration: 500, delay: stagger(18) }, 300)
      .add(q('.spin'), { rotate: { from: 0, to: 120 }, duration: 700 }, 700)
      // b. frame tubes draw on
      .add(svg.createDrawable(q('[data-part="frame"] path')), { draw: ['0 0', '0 1'], duration: 700, delay: stagger(110) }, 1000)
      // c. fork from above, shocks from below
      .add(part('fork'), { y: { from: -160 }, opacity: { from: 0 }, duration: 550, ease: 'outBack' }, 1500)
      .add(part('shocks'), { y: { from: 140 }, opacity: { from: 0 }, duration: 550, ease: 'outBack' }, 1600)
      // d. engine drops with bounce, fins stagger
      .add(part('engine'), { y: { from: -240 }, opacity: { from: 0 }, duration: 750, ease: 'outBounce' }, 1900)
      .add(q('.fin'), { scaleX: { from: 0 }, duration: 350, delay: stagger(60) }, 2250)
      // e. tank + side panel snap in from different directions, red sweep
      .add(part('tank'), { y: { from: -180 }, rotate: { from: -12 }, opacity: { from: 0 }, duration: 600, ease: 'outBack' }, 2250)
      .add(part('side-panel'), { x: { from: -200 }, opacity: { from: 0 }, duration: 550, ease: 'outBack' }, 2400)
      .add(q('.tank-fill'), { scaleX: { from: 0 }, duration: 550, ease: 'inOutQuad' }, 2700)
      // f. remaining parts lock in one by one
      .add(part('seat'), { y: { from: -120 }, rotate: { from: 8 }, opacity: { from: 0 }, duration: 450, ease: 'outBack' }, 2750)
      .add(part('headlamp'), { x: { from: 120 }, rotate: { from: 20 }, opacity: { from: 0 }, duration: 450, ease: 'outBack' }, 2850)
      .add(part('exhaust'), { x: { from: -160 }, rotate: { from: -4 }, opacity: { from: 0 }, duration: 500, ease: 'outBack' }, 2950)
      .add(part('fenders'), { y: { from: -90 }, opacity: { from: 0 }, duration: 450, ease: 'outBack' }, 3050)
      .add(part('handlebar'), { y: { from: -100 }, rotate: { from: -15 }, opacity: { from: 0 }, duration: 450, ease: 'outBack' }, 3150)
      // g. speed lines + headlamp flash
      .add(svg.createDrawable(q('.speed')), { draw: ['0 0', '0 1'], opacity: { from: 0 }, duration: 500, delay: stagger(80) }, 3200)
      .add(q('.lamp-glow'), { opacity: [{ to: 1, duration: 120 }, { to: 0.35, duration: 380 }] }, 3250)
    return t
  }, [])

  const play = useCallback(() => {
    tl.current?.restart()
  }, [])

  useEffect(() => {
    const el = root.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = build(el)
    tl.current = t
    if (autoplay) t.play()
    else t.seek(t.duration)
    return () => {
      t.revert()
      tl.current = null
    }
  }, [autoplay, build])

  return (
    <svg
      ref={root}
      viewBox="0 0 800 480"
      className={`h-auto w-full focus-visible:outline-2 focus-visible:outline-brand-red ${className ?? ''}`}
      role="img"
      tabIndex={0}
      aria-label="Motorcycle assembling animation"
      onMouseEnter={play}
      onFocus={play}
      fill="none"
      stroke={INK}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g data-part="speed-lines" stroke={RED} strokeWidth={5}>
        <line className="speed" x1={20} y1={190} x2={120} y2={190} />
        <line className="speed" x1={0} y1={225} x2={95} y2={225} />
        <line className="speed" x1={30} y1={260} x2={105} y2={260} />
      </g>
      <line x1={60} y1={425} x2={740} y2={425} strokeWidth={2} opacity={0.25} />

      <Wheel part="rear-wheel" cx={190} />
      <Wheel part="front-wheel" cx={610} />

      <g data-part="frame" strokeWidth={9}>
        <path d="M330 248L500 226" />
        <path d="M515 246L410 350L260 350L190 335" />
        <path d="M310 252L190 335" />
        <path d="M310 252L275 350" />
      </g>

      <g data-part="fork" strokeWidth={7}>
        <path d="M518 240L592 335" />
        <path d="M530 232L604 328" strokeWidth={5} />
      </g>

      <g data-part="shocks" strokeWidth={6}>
        <path d="M300 262L222 322" />
        <path d="M262 290l16 6l-16 8l16 8l-16 8" strokeWidth={3} stroke={RED} transform="rotate(-8 270 300)" />
      </g>

      <g data-part="engine" strokeWidth={5} fill={PAPER}>
        <path d="M335 290H445L455 350Q455 368 435 368H350Q332 368 332 350Z" />
        <rect x={350} y={262} width={70} height={30} rx={4} />
        {[268, 274, 280, 286].map((y) => (
          <line key={y} className="fin" x1={346} y1={y} x2={424} y2={y} strokeWidth={3} style={{ transformBox: 'fill-box', transformOrigin: 'left' }} />
        ))}
        <circle cx={395} cy={330} r={18} fill="none" strokeWidth={4} />
      </g>

      <g data-part="tank" strokeWidth={6}>
        <path d={TANK} fill={PAPER} />
        <clipPath id="bike-tank-clip">
          <path d={TANK} />
        </clipPath>
        <g clipPath="url(#bike-tank-clip)">
          <rect className="tank-fill" x={340} y={160} width={175} height={95} fill={RED} stroke="none" style={{ transformBox: 'fill-box', transformOrigin: 'left' }} />
          <path d="M350 218C400 232 450 230 500 214" stroke={PAPER} strokeWidth={3} />
        </g>
        <path d={TANK} />
      </g>

      <g data-part="side-panel" strokeWidth={5} fill={PAPER}>
        <path d="M290 262H345Q352 262 350 272L345 305Q343 312 335 312H300Q290 312 290 300Z" />
        <path d="M305 280H335M305 290H335" strokeWidth={2.5} stroke={RED} />
      </g>

      <g data-part="seat" strokeWidth={5} fill={PAPER}>
        <path d="M248 238C250 214 330 212 348 228L346 244L246 250Z" />
        {[272, 292, 312, 332].map((x) => (
          <path key={x} d={`M${x} 222L${x - 2} 246`} strokeWidth={2.5} />
        ))}
      </g>

      <g data-part="exhaust" strokeWidth={5} fill={PAPER}>
        <path d="M425 352C400 380 330 384 270 380" fill="none" strokeWidth={10} />
        <path d="M285 366L110 352Q96 351 96 362Q96 373 110 372L285 388Z" />
        <path d="M285 366V388" strokeWidth={3} stroke={RED} />
      </g>

      <g data-part="fenders" strokeWidth={8}>
        <path d="M545 285Q612 232 678 285" />
        <path d="M112 300Q190 235 270 292" />
      </g>

      <g data-part="handlebar" strokeWidth={5}>
        <path d="M510 200L492 172L462 168" strokeWidth={7} />
        <path d="M462 168L450 172" strokeWidth={10} stroke={RED} />
        <path d="M494 172L486 128" strokeWidth={3} />
        <ellipse cx={484} cy={118} rx={13} ry={10} fill={PAPER} />
      </g>

      <g data-part="headlamp" strokeWidth={6}>
        <path d="M520 222L538 232" />
        <circle className="lamp-glow" cx={553} cy={212} r={32} fill={RED} opacity={0.35} stroke="none" />
        <circle cx={553} cy={212} r={26} fill={PAPER} />
        <circle cx={553} cy={212} r={12} fill="none" strokeWidth={3} />
      </g>
    </svg>
  )
}
