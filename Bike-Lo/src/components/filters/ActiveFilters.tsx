import { X } from "lucide-react";
import type { ActiveChip } from "./types";

interface ActiveFiltersProps {
  chips: ActiveChip[];
  onRemove: (chip: ActiveChip) => void;
  onClearAll: () => void;
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red";

export default function ActiveFilters({ chips, onRemove, onClearAll }: ActiveFiltersProps) {
  if (chips.length === 0) return null;
  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((c) => (
        <li key={c.key}>
          <button
            type="button"
            onClick={() => onRemove(c)}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-brand-red bg-white py-1 pl-3 pr-2 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-red hover:text-white motion-reduce:transition-none ${focusRing}`}
          >
            {c.label}
            <X className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Remove filter {c.label}</span>
          </button>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={onClearAll}
          className={`min-h-9 cursor-pointer rounded-md px-2 text-sm font-bold text-brand-red underline underline-offset-2 ${focusRing}`}
        >
          Clear all
        </button>
      </li>
    </ul>
  );
}
