import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { CATEGORIES, CATEGORY_ORDER } from '@/lib/categories';
import { cn } from '@/lib/cn';
import { EMPTY_FILTERS, type EventFilters, type FilterErrors, validateFilters } from './filters';

export interface FilterPanelProps {
  /** The applied filters; remount the panel (key) to reset its draft when they change. */
  value: EventFilters;
  onApply: (filters: EventFilters) => void;
  submitLabel?: string;
  className?: string;
}

/** Edits a draft of the filters and applies it in one go. */
export function FilterPanel({
  value,
  onApply,
  submitLabel = 'Apply filters',
  className,
}: FilterPanelProps) {
  const [draft, setDraft] = useState(value);
  const [errors, setErrors] = useState<FilterErrors>({});
  const set = (patch: Partial<EventFilters>) => setDraft((d) => ({ ...d, ...patch }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = validateFilters(draft);
    setErrors(found);
    if (Object.keys(found).length === 0) onApply({ ...draft, page: 1 });
  };

  const reset = () => {
    setErrors({});
    setDraft({ ...EMPTY_FILTERS, q: value.q });
    onApply({ ...EMPTY_FILTERS, q: value.q });
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      className={cn('flex flex-col gap-4', className)}
      aria-label="Filters"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-headline-sm">Filters</h2>
        <button
          type="button"
          onClick={reset}
          className="text-label-md text-primary hover:text-primary-hover"
        >
          Reset all
        </button>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-label-md">Category</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_ORDER.map((category) => {
            const { label, Icon, text, solid } = CATEGORIES[category];
            const selected = draft.category === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={selected}
                onClick={() => set({ category: selected ? '' : category })}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-label-md',
                  selected
                    ? cn(solid, 'text-on-primary')
                    : 'border border-border bg-surface text-on-surface hover:bg-background',
                )}
              >
                <Icon className={cn('h-3.5 w-3.5', !selected && text)} aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <TextField
        label="Venue"
        placeholder="e.g. Mumbai"
        value={draft.venue}
        onChange={(e) => set({ venue: e.target.value })}
      />

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-label-md">Date range</legend>
        <div className="grid grid-cols-2 gap-2">
          <TextField
            label="From"
            type="date"
            value={draft.from}
            onChange={(e) => set({ from: e.target.value })}
          />
          <TextField
            label="To"
            type="date"
            value={draft.to}
            error={errors.to}
            onChange={(e) => set({ to: e.target.value })}
          />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-label-md">Price range (₹)</legend>
        <div className="grid grid-cols-2 gap-2">
          <TextField
            label="Min"
            inputMode="decimal"
            placeholder="0"
            value={draft.minPrice}
            error={errors.minPrice}
            onChange={(e) => set({ minPrice: e.target.value })}
          />
          <TextField
            label="Max"
            inputMode="decimal"
            placeholder="Any"
            value={draft.maxPrice}
            error={errors.maxPrice}
            onChange={(e) => set({ maxPrice: e.target.value })}
          />
        </div>
        <p className="text-body-sm text-on-surface-secondary">Leave empty for any price</p>
      </fieldset>

      <Button type="submit" className="w-full">
        {submitLabel}
      </Button>
    </form>
  );
}
