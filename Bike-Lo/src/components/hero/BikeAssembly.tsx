import { useCallback, useId, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { createTimeline, svg, stagger } from 'animejs'

type Timeline = ReturnType<typeof createTimeline>
type Pose = [dx: number, dy: number, rot: number]

const INK = 'var(--brand-ink, #0B0B0C)'
const RED = 'var(--brand-red, #E10600)'
const PAPER = '#F2F2F0'
const WHITE = '#FFFFFF'

// Parts rotate/scale around their own centre.
const BOX = { transformBox: 'fill-box', transformOrigin: 'center' } as const
const BOX_TOP = { transformBox: 'fill-box', transformOrigin: 'center top' } as const
const BOX_LEFT = { transformBox: 'fill-box', transformOrigin: 'left center' } as const
const BOX_PIVOT = { transformBox: 'fill-box', transformOrigin: 'center bottom' } as const

const REDUCE = '(prefers-reduced-motion: reduce)'
const REPLAY_GAP = 800 // ms: hover + focus + click of one gesture count once

/* ---------- geometry helpers (computed once, original drawing) ---------- */

const f = (n: number) => Math.round(n * 10) / 10

function coil(x1: number, y1: number, x2: number, y2: number, turns: number, amp: number) {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy)
  const nx = -dy / len
  const ny = dx / len
  let d = `M${f(x1)} ${f(y1)}`
  for (let i = 1; i < turns * 2; i++) {
    const t = i / (turns * 2)
    const s = i % 2 ? 1 : -1
    d += `L${f(x1 + dx * t + nx * amp * s)} ${f(y1 + dy * t + ny * amp * s)}`
  }
  return `${d}L${f(x2)} ${f(y2)}`
}

// radial tick marks, angle 0 = straight up, clockwise
function ticks(cx: number, cy: number, r1: number, r2: number, n: number, a0: number, a1: number) {
  let d = ''
  for (let i = 0; i < n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180
    d += `M${f(cx + r1 * Math.sin(a))} ${f(cy - r1 * Math.cos(a))}L${f(cx + r2 * Math.sin(a))} ${f(cy - r2 * Math.cos(a))}`
  }
  return d
}

// closed chain loop wrapped round two sprockets (outer tangents)
function chainPath(c1: [number, number], r1: number, c2: [number, number], r2: number) {
  const dx = c2[0] - c1[0]
  const dy = c2[1] - c1[1]
  const base = Math.atan2(dy, dx)
  const a = Math.acos((r1 - r2) / Math.hypot(dx, dy))
  const p = (c: [number, number], r: number, ang: number) => `${f(c[0] + r * Math.cos(ang))} ${f(c[1] + r * Math.sin(ang))}`
  // big sprocket arc > 180deg, small < 180deg, both counter-clockwise
  return `M${p(c2, r2, base - a)}L${p(c1, r1, base - a)}A${r1} ${r1} 0 1 0 ${p(c1, r1, base + a)}L${p(c2, r2, base + a)}A${r2} ${r2} 0 0 0 ${p(c2, r2, base - a)}Z`
}

const SPOKES = Array.from({ length: 28 }, (_, i) => {
  const a = (i * Math.PI * 2) / 28
  const h = a + 0.32
  return { x1: f(Math.cos(h) * 17), y1: f(Math.sin(h) * 17), x2: f(Math.cos(a) * 70), y2: f(Math.sin(a) * 70) }
})

const CHAIN = chainPath([200, 380], 41, [400, 390], 21)

// telescopic fork axis: steering head to front axle
const FA = [650, 214]
const FB = [790, 380]
const FL = Math.hypot(FB[0] - FA[0], FB[1] - FA[1])
const FU = [(FB[0] - FA[0]) / FL, (FB[1] - FA[1]) / FL]
const fp = (s: number) => `${f(FA[0] + FU[0] * s)} ${f(FA[1] + FU[1] * s)}`
const FORK_RIBS = Array.from({ length: 7 }, (_, i) => {
  const s = 38 + i * 8
  const cx = FA[0] + FU[0] * s
  const cy = FA[1] + FU[1] * s
  return `M${f(cx + FU[1] * 9)} ${f(cy - FU[0] * 9)}L${f(cx - FU[1] * 9)} ${f(cy + FU[0] * 9)}`
}).join('')

const BOLTS: [number, number][] = [
  [330, 386], [200, 380], [790, 380], [655, 238], [372, 372], [500, 398], [268, 290],
  [240, 372], [420, 264], [300, 346], [98, 362], [652, 216], [452, 380],
]

const GRID_X = Array.from({ length: 19 }, (_, i) => 50 + i * 50)
const GRID_Y = Array.from({ length: 11 }, (_, i) => 50 + i * 50)

/* ---------- choreography data ---------- */

// exploded-view pose per flying part: [dx, dy, rotation] away from its place
const SCATTER: Record<string, Pose> = {
  'rear-wheel': [-40, 90, -150],
  'front-wheel': [50, 80, 170],
  'rear-brake': [-30, -160, 60],
  'front-disc': [95, -170, -80],
  'rear-fender': [-70, -120, -25],
  'number-plate': [-50, -190, -30],
  swingarm: [-120, 40, -20],
  'shock-far': [-60, -190, -30],
  'shock-near': [-120, -130, 40],
  'side-panel': [-190, -40, 20],
  crankcase: [10, -70, -8],
  cylinder: [-120, -140, 16],
  carburettor: [60, -210, 35],
  'air-filter': [130, -170, -25],
  kickstarter: [-60, -110, 50],
  'front-sprocket': [140, 150, 60],
  'rear-sprocket': [-150, -110, -80],
  exhaust: [-30, 115, -4],
  tank: [60, -160, -8],
  seat: [-10, -215, -10],
  'front-fender': [60, -150, 20],
  footpegs: [40, 130, -30],
  'side-stand': [-130, 120, 40],
  fork: [130, -90, 18],
  headlamp: [140, -130, -40],
  gauges: [60, -130, 30],
  handlebar: [-40, -110, -20],
  levers: [-100, -90, 30],
  mirrors: [-130, -60, -40],
}

// assembly order: engine, swingarm, wheels, fork, shocks, (chain), tank, seat, exhaust, headlamp, bars, mirrors
const FLY: [string, number][] = [
  ['crankcase', 1900], ['cylinder', 1960], ['carburettor', 2020], ['air-filter', 2060], ['kickstarter', 2100], ['front-sprocket', 2140],
  ['swingarm', 2260], ['rear-sprocket', 2320], ['rear-brake', 2360],
  ['rear-wheel', 2420], ['front-wheel', 2500], ['front-disc', 2560],
  ['fork', 2640], ['front-fender', 2700],
  ['shock-near', 2760], ['shock-far', 2800],
  ['tank', 3150], ['seat', 3250], ['side-panel', 3320], ['number-plate', 3380], ['rear-fender', 3440],
  ['exhaust', 3500], ['footpegs', 3560], ['side-stand', 3620],
  ['headlamp', 3700], ['gauges', 3760], ['handlebar', 3820], ['levers', 3880], ['mirrors', 3960],
]
const FLY_MS = 600

function build(el: SVGSVGElement): Timeline {
  const q = (s: string) => Array.from(el.querySelectorAll<SVGElement>(s))
  const part = (n: string) => q(`[data-part="${n}"]`)
  const drawn = (s: string) => svg.createDrawable(q(s))
  const t = createTimeline({ autoplay: false, defaults: { ease: 'outCubic', composition: 'none' } })

  // reset frame at t=0 so replays start from a clean, hidden bike
  t.add(q('[data-part]'), { opacity: { from: 0, to: 0 }, duration: 1 }, 0)
  t.add(drawn('[data-part="frame"] path, [data-part="chain"] .chain-run, [data-part="cables"] path, [data-part="speed-lines"] line, [data-part="dimension-lines"] path'), { draw: ['0 0', '0 0'], duration: 1 }, 0)
  t.add(q('.chain-links, .tank-stripe, .bolt'), { opacity: { from: 0, to: 0 }, scale: { from: 0, to: 0 }, duration: 1 }, 0)
  t.add(q('.needle'), { rotate: { from: -125, to: -125 }, duration: 1 }, 0)
  t.add(q('.spring'), { scaleY: { from: 1, to: 1 }, duration: 1 }, 0)

  // 1. blueprint grid + dimension lines draw in
  t.add(part('blueprint-grid'), { opacity: { from: 0, to: 1 }, duration: 1 }, 0)
  t.add(drawn('[data-part="blueprint-grid"] line'), { draw: ['0 0', '0 1'], duration: 500, delay: stagger(8), ease: 'inOutQuad' }, 0)
  t.add(part('dimension-lines'), { opacity: { from: 0, to: 1 }, duration: 1 }, 250)
  t.add(drawn('[data-part="dimension-lines"] path'), { draw: ['0 0', '0 1'], duration: 600, delay: stagger(45), ease: 'inOutQuad' }, 250)
  t.add(part('ground'), { opacity: { from: 0, to: 1 }, duration: 500 }, 400)

  // 2. exploded view: parts appear scattered and rotated
  Object.entries(SCATTER).forEach(([id, [dx, dy, r]], i) => {
    t.add(part(id), {
      opacity: { from: 0, to: 1, duration: 300, ease: 'outQuad' },
      x: { from: dx * 1.15, to: dx, duration: 500 },
      y: { from: dy * 1.15 - 18, to: dy, duration: 500 },
      rotate: { from: r * 1.3, to: r, duration: 500 },
    }, 500 + i * 22)
  })

  // 3. frame draws on
  t.add(part('frame'), { opacity: { from: 0, to: 1 }, duration: 1 }, 1300)
  t.add(drawn('[data-part="frame"] path'), { draw: ['0 0', '0 1'], duration: 420, delay: stagger(16), ease: 'inOutQuad' }, 1300)

  // 4. fly to place: x and y use different eases, so the path curves; outBack settles with a small bounce
  FLY.forEach(([id, at]) => {
    const [dx, dy, r] = SCATTER[id]
    t.add(part(id), {
      x: { from: dx, to: 0, ease: 'inOutSine' },
      y: { from: dy, to: 0, ease: 'outBack(1.6)' },
      rotate: { from: r, to: 0, ease: 'outBack(2.4)' },
      duration: FLY_MS,
    }, at)
  })
  for (const [id, at] of FLY) {
    if (id.endsWith('wheel')) t.add(q(`[data-part="${id}"] .spin`), { rotate: { from: 0, to: -720 }, duration: 800, ease: 'outCubic' }, at)
  }
  // shock springs compress on landing, then rebound
  t.add(q('.spring'), { scaleY: { from: 1, to: 0.76, duration: 160, ease: 'outQuad' } }, 3290)
  t.add(q('.spring'), { scaleY: { from: 0.76, to: 1, duration: 480, ease: 'outElastic(1, .5)' } }, 3450)
  // chain draws round the sprockets, links appear
  t.add(part('chain'), { opacity: { from: 0, to: 1 }, duration: 1 }, 3000)
  t.add(drawn('[data-part="chain"] .chain-run'), { draw: ['0 0', '0 1'], duration: 550, ease: 'inOutQuad' }, 3000)
  t.add(q('.chain-links'), { opacity: { from: 0, to: 1 }, scale: { from: 1, to: 1 }, duration: 250 }, 3500)
  // tank stripe paints on after the tank lands
  t.add(q('.tank-stripe'), { opacity: { from: 1, to: 1 }, scale: { from: 0, to: 1 }, duration: 450, ease: 'inOutQuad' }, 3700)
  // cables run from the bars once they are fitted
  t.add(part('cables'), { opacity: { from: 0, to: 1 }, duration: 1 }, 4100)
  t.add(drawn('[data-part="cables"] path'), { draw: ['0 0', '0 1'], duration: 450, delay: stagger(110), ease: 'inOutQuad' }, 4100)

  // 5. bolts pop in, then tighten
  t.add(part('bolts'), { opacity: { from: 0, to: 1 }, duration: 1 }, 4400)
  t.add(q('.bolt'), {
    opacity: { from: 1, to: 1 },
    scale: [{ from: 0, to: 1.4, duration: 200, ease: 'outQuad' }, { to: 1, duration: 160, ease: 'inOutQuad' }],
    rotate: { from: -270, to: 0, duration: 360 },
    delay: stagger(40),
  }, 4400)
  t.add(q('.bolt'), { rotate: { from: 0, to: 180 }, duration: 320, delay: stagger(25), ease: 'inOutQuad' }, 5000)

  // 6. ignition: engine shakes, exhaust puffs, beam, gauge needles
  const shake = Array.from({ length: 12 }, (_, i) => ({ to: i === 11 ? 0 : (i % 2 ? -1 : 1) * (2.4 - i * 0.18), duration: 48, ...(i === 0 ? { from: 0 } : {}) }))
  for (const id of ['crankcase', 'cylinder', 'carburettor', 'air-filter', 'kickstarter', 'exhaust', 'tank']) {
    t.add(part(id), { x: shake, y: shake.map((k, i) => ({ ...k, to: i === 11 ? 0 : k.to * -0.5 })) }, 5200)
  }
  t.add(part('exhaust-puffs'), { opacity: { from: 1, to: 1 }, duration: 1 }, 5190)
  t.add(q('.puff'), {
    opacity: [{ from: 0, to: 0.85, duration: 120 }, { to: 0, duration: 560 }],
    scale: { from: 0.3, to: 2.4, duration: 680, ease: 'outQuad' },
    x: { from: 0, to: -70, duration: 680 },
    y: { from: 0, to: -24, duration: 680 },
    delay: stagger(140),
  }, 5200)
  t.add(part('headlamp-beam'), { opacity: [{ from: 0, to: 0.45, duration: 120 }, { to: 0.15, duration: 80 }, { to: 1, duration: 360 }] }, 5300)
  q('.needle').forEach((n, i) => {
    t.add(n, { rotate: [{ from: -125, to: 125, duration: 600, ease: 'inOutQuad' }, { to: i ? 35 : 60, duration: 500, ease: 'outElastic(1, .6)' }] }, 5250)
  })

  // 7. speed lines, wheels spin, blueprint fades out
  t.add(part('speed-lines'), { opacity: { from: 0, to: 1 }, duration: 1 }, 5750)
  t.add(drawn('[data-part="speed-lines"] line'), { draw: ['0 0', '0 1'], duration: 420, delay: stagger(70), ease: 'outQuad' }, 5750)
  t.add(q('.spin'), { rotate: { from: 0, to: -720 }, duration: 800, ease: 'inOutQuad' }, 5750)
  t.add(q('[data-part="blueprint-grid"], [data-part="dimension-lines"]'), { opacity: { from: 1, to: 0 }, duration: 700, ease: 'inOutQuad' }, 6100)
  return t
}

const subscribeMotion = (cb: () => void) => {
  const m = window.matchMedia?.(REDUCE)
  m?.addEventListener?.('change', cb)
  return () => m?.removeEventListener?.('change', cb)
}
const reducedNow = () => !!window.matchMedia?.(REDUCE)?.matches

/* ---------- drawing ---------- */

function WheelArt({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g className="spin" style={BOX}>
      <circle cx={cx} cy={cy} r={87} strokeWidth={16} />
      <circle cx={cx} cy={cy} r={87} strokeWidth={9} stroke={PAPER} opacity={0.45} strokeDasharray="3 8" />
      <circle cx={cx} cy={cy} r={82} strokeWidth={1.2} stroke={RED} />
      <circle cx={cx} cy={cy} r={72.5} strokeWidth={5} stroke={WHITE} />
      <circle cx={cx} cy={cy} r={75} strokeWidth={1.6} />
      <circle cx={cx} cy={cy} r={70} strokeWidth={1.6} />
      <g strokeWidth={1.1}>
        {SPOKES.map((s, i) => (
          <line key={i} className="spoke" x1={cx + s.x1} y1={cy + s.y1} x2={cx + s.x2} y2={cy + s.y2} />
        ))}
      </g>
      <circle cx={cx} cy={cy} r={17} fill={PAPER} strokeWidth={3.5} />
      <circle cx={cx} cy={cy} r={8} fill={INK} strokeWidth={0} />
    </g>
  )
}

function Tube({ d, w, fill = PAPER }: { d: string; w: number; fill?: string }) {
  return (
    <>
      <path d={d} strokeWidth={w + 4} />
      <path d={d} strokeWidth={w} stroke={fill} />
    </>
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
  const last = useRef(0)
  const uid = useId().replace(/:/g, '')
  const reduced = useSyncExternalStore(subscribeMotion, reducedNow, () => false)

  useLayoutEffect(() => {
    const el = root.current
    if (!el || reduced) return
    // hide before first paint so the finished bike never flashes
    const parts = Array.from(el.querySelectorAll<SVGElement>('[data-part]'))
    parts.forEach((p) => (p.style.opacity = '0'))
    const t = build(el)
    tl.current = t
    last.current = Date.now()
    if (autoplay) t.play()
    else {
      t.seek(t.duration)
      parts.forEach((p) => p.style.removeProperty('opacity'))
    }
    return () => {
      t.revert()
      parts.forEach((p) => p.style.removeProperty('opacity'))
      tl.current = null
    }
  }, [autoplay, reduced])

  // hover, focus and click all land here; one gesture restarts once
  const replay = useCallback(() => {
    const now = Date.now()
    if (!tl.current || now - last.current < REPLAY_GAP) return
    last.current = now
    tl.current.restart()
  }, [])

  const tankD = 'M398 262C410 232 440 208 500 198C560 188 625 190 652 214C664 228 658 250 640 258C600 272 480 276 398 262Z'

  return (
    <button
      type="button"
      aria-label="Replay bike assembly animation"
      aria-describedby={`${uid}-hint`}
      onMouseEnter={replay}
      onFocus={replay}
      onClick={replay}
      className={`block cursor-pointer rounded-md border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-red ${className ?? ''}`}
    >
      <span id={`${uid}-hint`} className="sr-only">
        Hover over or focus the bike to watch it assemble again.
      </span>
      <svg
        ref={root}
        viewBox="0 0 1000 600"
        className="block h-auto w-full max-h-full"
        aria-hidden="true"
        focusable="false"
        fill="none"
        stroke={INK}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <defs>
          <linearGradient id={`${uid}-beam`} gradientUnits="userSpaceOnUse" x1={788} y1={0} x2={988} y2={0}>
            <stop offset="0" stopColor={RED} stopOpacity={0.4} />
            <stop offset="1" stopColor={RED} stopOpacity={0} />
          </linearGradient>
          <clipPath id={`${uid}-tank`}>
            <path d={tankD} />
          </clipPath>
        </defs>

        {/* blueprint layer: grid, dimension lines */}
        <g data-part="blueprint-grid" style={BOX} stroke={RED} strokeWidth={0.8} opacity={0}>
          {GRID_X.map((x) => (
            <line key={`v${x}`} x1={x} y1={20} x2={x} y2={580} opacity={x % 250 === 0 ? 0.3 : 0.14} />
          ))}
          {GRID_Y.map((y) => (
            <line key={`h${y}`} x1={20} y1={y} x2={980} y2={y} opacity={y % 250 === 0 ? 0.3 : 0.14} />
          ))}
        </g>
        <g data-part="dimension-lines" style={BOX} stroke={RED} strokeWidth={1.3} opacity={0}>
          <path d="M200 520H790" />
          <path d="M212 514L200 520L212 526M778 514L790 520L778 526" />
          <path d="M200 488V534M790 488V534" />
          <path d="M935 100V475" />
          <path d="M929 112L935 100L941 112M929 463L935 475L941 463" />
          <path d="M600 94H948M900 475H948" opacity={0.6} />
          <path d="M200 262V498M90 380H310M790 262V498M680 380H900" opacity={0.5} />
          <path d="M302 380A102 102 0 1 1 98 380A102 102 0 1 1 302 380M892 380A102 102 0 1 1 688 380A102 102 0 1 1 892 380" opacity={0.55} />
        </g>

        <g data-part="ground" style={BOX}>
          <ellipse cx={495} cy={480} rx={410} ry={8} fill={INK} stroke="none" opacity={0.08} />
          <path d="M40 475H960" strokeWidth={2} opacity={0.35} />
        </g>

        <g data-part="speed-lines" stroke={RED} strokeWidth={5}>
          <line className="speed" x1={24} y1={318} x2={104} y2={318} />
          <line className="speed" x1={6} y1={346} x2={70} y2={346} />
          <line className="speed" x1={34} y1={374} x2={92} y2={374} />
          <line className="speed" x1={12} y1={402} x2={66} y2={402} />
          <line className="speed" x1={40} y1={428} x2={84} y2={428} />
        </g>

        {/* wheels */}
        <g data-part="rear-wheel" style={BOX}>
          <WheelArt cx={200} cy={380} />
        </g>
        <g data-part="front-wheel" style={BOX}>
          <WheelArt cx={790} cy={380} />
        </g>
        <g data-part="rear-brake" style={BOX} fill={PAPER}>
          <circle cx={200} cy={380} r={26} strokeWidth={3.5} />
          <circle cx={200} cy={380} r={19} strokeWidth={1.6} />
          <path d="M200 380L224 402" strokeWidth={5} />
          <circle cx={200} cy={380} r={6} fill={INK} />
        </g>
        <g data-part="front-disc" style={BOX}>
          <circle cx={790} cy={380} r={38} strokeWidth={3} fill="none" />
          <circle cx={790} cy={380} r={25} strokeWidth={1.5} />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6
            return <circle key={i} cx={f(790 + Math.cos(a) * 31.5)} cy={f(380 + Math.sin(a) * 31.5)} r={2.4} strokeWidth={1.3} />
          })}
          <path d="M812 346Q830 344 836 362L826 374Q818 366 808 368Z" fill={RED} strokeWidth={2.5} />
        </g>

        <g data-part="rear-fender" style={BOX}>
          <Tube d="M98 362A108 108 0 0 1 300 345" w={6} />
          <ellipse cx={95} cy={368} rx={5} ry={9} fill={RED} strokeWidth={2} />
        </g>
        <g data-part="number-plate" style={BOX}>
          <rect x={118} y={258} width={74} height={46} rx={8} fill={WHITE} strokeWidth={4} transform="rotate(-10 155 281)" />
          <rect x={125} y={265} width={60} height={32} rx={4} strokeWidth={1.2} transform="rotate(-10 155 281)" />
        </g>

        {/* frame, swingarm, shocks */}
        <g data-part="frame" style={BOX}>
          <Tube d="M652 238L338 268" w={7} />
          <Tube d="M648 246L525 392L335 398" w={7} />
          <Tube d="M338 268L326 398" w={7} />
          <Tube d="M345 270L232 292" w={6} />
          <Tube d="M332 330L238 296" w={5} />
          <Tube d="M642 214L664 248" w={10} />
        </g>
        <g data-part="swingarm" style={BOX} fill={PAPER}>
          <path d="M332 378L204 373Q196 380 204 388L332 394Q338 386 332 378Z" strokeWidth={4} />
          <path d="M300 381H212" strokeWidth={1.5} />
        </g>
        <g data-part="shock-far" style={BOX}>
          <g transform="translate(14 -4)" opacity={0.65}>
            <Tube d="M240 372L250 342" w={6} />
            <path d="M254 330L268 290" strokeWidth={4} />
            <path className="spring" d={coil(247, 351, 264, 303, 9, 9)} stroke={RED} strokeWidth={2.6} style={BOX_TOP} />
          </g>
        </g>
        <g data-part="shock-near" style={BOX}>
          <Tube d="M240 372L250 342" w={6} />
          <path d="M254 330L268 290" strokeWidth={4} />
          <path className="spring" d={coil(247, 351, 264, 303, 9, 9)} stroke={RED} strokeWidth={3} style={BOX_TOP} />
          <circle cx={268} cy={290} r={5} fill={PAPER} strokeWidth={2.5} />
          <circle cx={240} cy={372} r={5} fill={PAPER} strokeWidth={2.5} />
        </g>
        <g data-part="side-panel" style={BOX} fill={PAPER}>
          <path d="M262 308H328Q336 308 334 318L328 352Q326 362 316 362H274Q262 362 262 350Z" strokeWidth={4} />
          <circle cx={298} cy={334} r={10} fill="none" stroke={RED} strokeWidth={3} />
          <path d="M274 320H322M274 350H318" strokeWidth={1.6} />
        </g>

        {/* engine */}
        <g data-part="crankcase" style={BOX} fill={PAPER}>
          <path d="M365 345H492L508 385Q508 410 484 410H388Q364 410 364 385Z" strokeWidth={5} />
          <circle cx={452} cy={380} r={21} strokeWidth={3} />
          <circle cx={452} cy={380} r={12} stroke={RED} strokeWidth={2.4} />
          <path d="M366 366H500" strokeWidth={1.6} />
        </g>
        <g data-part="cylinder" style={BOX} fill={PAPER}>
          <rect x={410} y={288} width={60} height={62} strokeWidth={3} />
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} className="fin" x={399} y={290 + i * 7.5} width={82} height={4.5} rx={2.2} strokeWidth={1.8} />
          ))}
          <rect x={400} y={270} width={80} height={22} rx={5} strokeWidth={4} />
          <path d="M412 276H468" stroke={RED} strokeWidth={3} />
        </g>
        <g data-part="carburettor" style={BOX} fill={PAPER}>
          <path d="M476 314H500" strokeWidth={9} />
          <rect x={482} y={300} width={22} height={28} rx={4} strokeWidth={3.5} />
          <rect x={488} y={292} width={10} height={8} rx={2} strokeWidth={2.5} />
          <circle cx={493} cy={336} r={9} strokeWidth={3} />
        </g>
        <g data-part="air-filter" style={BOX} fill={PAPER}>
          <path d="M504 314H514" strokeWidth={8} />
          <rect x={512} y={296} width={46} height={36} rx={10} strokeWidth={4} />
          <path d="M526 298V330M540 298V330" strokeWidth={1.6} />
          <path d="M533 297V331" stroke={RED} strokeWidth={4} />
        </g>
        <g data-part="kickstarter" style={BOX} fill={PAPER}>
          <path d="M396 354L360 330" strokeWidth={6} />
          <rect x={346} y={323} width={18} height={8} rx={3} strokeWidth={3} transform="rotate(-30 355 327)" />
          <circle cx={396} cy={354} r={5} strokeWidth={2.5} />
        </g>

        <g data-part="exhaust" style={BOX} fill={PAPER}>
          <Tube d="M468 322C530 336 548 436 470 448L344 452" w={7} />
          <rect x={462} y={314} width={10} height={18} rx={2} strokeWidth={2.5} />
          <path d="M344 442L164 432Q114 428 102 446Q106 464 156 466L344 468Z" strokeWidth={4.5} />
          <path d="M186 434V466M174 433V466" strokeWidth={1.4} />
          <path d="M250 438V467" stroke={RED} strokeWidth={7} strokeLinecap="butt" />
          <circle cx={111} cy={449} r={5} fill={INK} strokeWidth={0} />
        </g>

        {/* drivetrain */}
        <g data-part="rear-sprocket" style={BOX}>
          <circle cx={200} cy={380} r={35} strokeWidth={6} strokeDasharray="5 5" />
          <circle cx={200} cy={380} r={32} strokeWidth={2.4} />
          {Array.from({ length: 5 }, (_, i) => {
            const a = (i * Math.PI * 2) / 5
            return <circle key={i} cx={f(200 + Math.cos(a) * 25)} cy={f(380 + Math.sin(a) * 25)} r={3} strokeWidth={1.4} />
          })}
        </g>
        <g data-part="front-sprocket" style={BOX} fill={PAPER}>
          <circle cx={400} cy={390} r={16} strokeWidth={5} strokeDasharray="5 5" fill="none" />
          <circle cx={400} cy={390} r={12} strokeWidth={2.4} />
          <circle cx={400} cy={390} r={4} fill={INK} />
        </g>
        <g data-part="chain" style={BOX}>
          <path className="chain-run" d={CHAIN} strokeWidth={7} />
          <path className="chain-links" d={CHAIN} stroke={PAPER} strokeWidth={2.6} strokeDasharray="3.5 4.5" strokeLinecap="butt" />
        </g>

        {/* front end */}
        <g data-part="front-fender" style={BOX}>
          <Tube d="M692 340A108 108 0 0 1 892 335" w={6} />
        </g>
        <g data-part="fork" style={BOX}>
          <path d={`M${fp(0)}L${fp(110)}`} strokeWidth={13} />
          <path d={`M${fp(0)}L${fp(110)}`} strokeWidth={8} stroke={PAPER} />
          <path d={`M${fp(30)}L${fp(88)}`} strokeWidth={19} />
          <path d={`M${fp(30)}L${fp(88)}`} strokeWidth={14} stroke={WHITE} />
          <path d={FORK_RIBS} strokeWidth={1.4} />
          <path d={`M${fp(100)}L${fp(FL)}`} strokeWidth={19} />
          <path d={`M${fp(100)}L${fp(FL)}`} strokeWidth={13} stroke={PAPER} />
          <path d="M636 222L674 236" strokeWidth={10} />
          <circle cx={790} cy={380} r={9} fill={PAPER} strokeWidth={3.5} />
        </g>

        <g data-part="footpegs" style={BOX} fill={PAPER}>
          <path d="M424 400L438 420" strokeWidth={5} />
          <rect x={430} y={418} width={30} height={9} rx={4.5} strokeWidth={3} />
          <rect x={456} y={418} width={8} height={9} rx={3} fill={RED} strokeWidth={2} />
        </g>
        <g data-part="side-stand" style={BOX}>
          <path d="M388 404L338 432" strokeWidth={6} />
          <path d="M326 436L344 428" strokeWidth={9} />
        </g>

        {/* body */}
        <g data-part="seat" style={BOX}>
          <path d="M222 284C226 262 330 252 396 252C412 252 414 270 398 274C340 282 280 292 224 292Z" fill={INK} strokeWidth={3} />
          <path d="M232 276C270 262 340 258 392 258" stroke={RED} strokeWidth={2} />
          <g stroke={PAPER} strokeWidth={1.6} opacity={0.35}>
            {[
              [250, 267, 284], [270, 263, 283], [290, 260, 282], [310, 258, 281], [330, 257, 280], [350, 255, 279], [370, 254, 278],
            ].map(([x, y1, y2]) => (
              <path key={x} d={`M${x} ${y1}L${x} ${y2}`} />
            ))}
          </g>
        </g>

        <g data-part="cables" style={BOX} strokeWidth={2.6}>
          <path d="M566 200C540 236 536 280 496 298" />
          <path d="M606 168C600 214 570 246 506 296" />
          <path d="M646 178C700 190 800 250 818 350" stroke={RED} />
        </g>

        <g data-part="tank" style={BOX}>
          <path d={tankD} fill={PAPER} strokeWidth={5} />
          <g clipPath={`url(#${uid}-tank)`}>
            <rect x={380} y={252} width={300} height={40} fill={INK} stroke="none" opacity={0.07} />
            <g className="tank-stripe" style={BOX_LEFT}>
              <path d="M410 238C490 212 590 205 668 228" stroke={RED} strokeWidth={14} strokeLinecap="butt" />
              <path d="M410 228C490 202 590 195 668 218M410 248C490 222 590 215 668 238" strokeWidth={1.2} />
            </g>
          </g>
          <path d={tankD} strokeWidth={5} />
          <ellipse cx={560} cy={193} rx={18} ry={6} fill={WHITE} strokeWidth={3} />
          <circle cx={560} cy={193} r={2.6} fill={RED} strokeWidth={0} />
        </g>

        <g data-part="headlamp-beam" style={BOX} stroke="none">
          <path d="M788 248L988 180V316Z" fill={`url(#${uid}-beam)`} />
          <path d="M790 248L985 214M790 248L985 248M790 248L985 282" stroke={RED} strokeWidth={1.2} opacity={0.35} />
        </g>
        <g data-part="headlamp" style={BOX}>
          <path d="M711 255L690 262M728 284L712 286" strokeWidth={5} />
          <circle cx={748} cy={248} r={38} fill={WHITE} strokeWidth={4.5} />
          <circle cx={748} cy={248} r={33} fill={PAPER} strokeWidth={1.5} />
          <circle cx={748} cy={248} r={26} fill={WHITE} strokeWidth={2.5} />
          <circle cx={748} cy={248} r={10} fill={PAPER} stroke={RED} strokeWidth={2.5} />
          <path d="M730 236A22 22 0 0 1 748 226" strokeWidth={2} />
        </g>
        <g data-part="gauges" style={BOX}>
          <path d="M650 214L672 204" strokeWidth={5} />
          <circle cx={690} cy={184} r={25} fill={WHITE} strokeWidth={4} />
          <circle cx={690} cy={184} r={20} fill={PAPER} strokeWidth={1.2} />
          <path d={ticks(690, 184, 15, 19, 9, -120, 120)} strokeWidth={1.4} />
          <path className="needle" d="M690 184L690 167" stroke={RED} strokeWidth={2.6} style={{ ...BOX_PIVOT, transform: 'rotate(60deg)' }} />
          <circle cx={690} cy={184} r={3} fill={INK} />
          <circle cx={732} cy={178} r={18} fill={WHITE} strokeWidth={3.5} />
          <circle cx={732} cy={178} r={14} fill={PAPER} strokeWidth={1} />
          <path d={ticks(732, 178, 10, 13, 7, -120, 120)} strokeWidth={1.2} />
          <path className="needle" d="M732 178L732 166" stroke={RED} strokeWidth={2.2} style={{ ...BOX_PIVOT, transform: 'rotate(35deg)' }} />
          <circle cx={732} cy={178} r={2.4} fill={INK} />
        </g>
        <g data-part="handlebar" style={BOX}>
          <Tube d="M652 216C650 190 640 170 616 164L586 162" w={4} />
          <path d="M590 162L566 160" strokeWidth={12} />
          <path d="M566 160L562 160" strokeWidth={12} stroke={RED} />
          <rect x={596} y={154} width={14} height={16} rx={3} fill={PAPER} strokeWidth={3} />
        </g>
        <g data-part="levers" style={BOX} fill={PAPER}>
          <path d="M598 170C586 176 574 186 566 200" strokeWidth={4.5} />
          <path d="M606 170C598 182 590 192 586 206" strokeWidth={4.5} />
          <circle cx={565} cy={202} r={4} strokeWidth={2.5} />
          <circle cx={585} cy={208} r={4} strokeWidth={2.5} />
        </g>
        <g data-part="mirrors" style={BOX}>
          <path d="M602 156L586 116" strokeWidth={3.5} />
          <ellipse cx={580} cy={106} rx={17} ry={11} fill={WHITE} strokeWidth={4} transform="rotate(-25 580 106)" />
          <ellipse cx={580} cy={106} rx={11} ry={6} fill={PAPER} strokeWidth={1} transform="rotate(-25 580 106)" />
          <path d="M572 108L582 103" stroke={RED} strokeWidth={1.4} />
        </g>

        <g data-part="exhaust-puffs" style={BOX} opacity={0} fill={PAPER}>
          {[0, 1, 2].map((i) => (
            <circle key={i} className="puff" cx={92 - i * 8} cy={450 - i * 4} r={9} strokeWidth={2} opacity={0} style={BOX} />
          ))}
        </g>

        <g data-part="bolts" style={BOX}>
          {BOLTS.map(([x, y]) => (
            <g key={`${x}-${y}`} className="bolt" style={BOX}>
              <circle cx={x} cy={y} r={5} fill={WHITE} strokeWidth={2} />
              <path d={`M${x - 3} ${y}H${x + 3}`} strokeWidth={1.8} />
            </g>
          ))}
        </g>
      </svg>
    </button>
  )
}
