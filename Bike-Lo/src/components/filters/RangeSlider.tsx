interface RangeSliderProps {
  idPrefix: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: [number, number];
  format: (v: number) => string;
  onChange: (v: [number, number]) => void;
}

// Two native range inputs share one track. The inputs ignore the pointer; only their thumbs take it.
const thumb =
  "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-brand-red [&::-webkit-slider-thumb]:bg-white " +
  "[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-brand-red [&::-moz-range-thumb]:bg-white " +
  "focus-visible:[&::-webkit-slider-thumb]:ring-2 focus-visible:[&::-webkit-slider-thumb]:ring-brand-ink focus-visible:[&::-webkit-slider-thumb]:ring-offset-2 " +
  "focus-visible:[&::-moz-range-thumb]:outline-2 focus-visible:[&::-moz-range-thumb]:outline-offset-2 focus-visible:[&::-moz-range-thumb]:outline-brand-ink";

export default function RangeSlider({ idPrefix, label, min, max, step, value, format, onChange }: RangeSliderProps) {
  const [lo, hi] = value;
  const span = max - min || 1;
  const left = ((lo - min) / span) * 100;
  const right = 100 - ((hi - min) / span) * 100;
  const common = `pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent focus-visible:outline-none ${thumb}`;
  return (
    <div className="px-2.5">
      <div className="relative h-5">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line" />
        <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-brand-red" style={{ left: `${left}%`, right: `${right}%` }} />
        <input
          id={`${idPrefix}-min`}
          type="range"
          aria-label={`${label}, minimum`}
          aria-valuetext={format(lo)}
          min={min}
          max={max}
          step={step}
          value={lo}
          onChange={(e) => onChange([Math.min(Number(e.target.value), hi), hi])}
          className={`${common} ${lo > max - span * 0.1 ? "z-20" : "z-10"}`}
        />
        <input
          id={`${idPrefix}-max`}
          type="range"
          aria-label={`${label}, maximum`}
          aria-valuetext={format(hi)}
          min={min}
          max={max}
          step={step}
          value={hi}
          onChange={(e) => onChange([lo, Math.max(Number(e.target.value), lo)])}
          className={`${common} z-10`}
        />
      </div>
    </div>
  );
}
