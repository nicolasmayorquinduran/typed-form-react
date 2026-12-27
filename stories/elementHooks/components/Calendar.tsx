import { type KeyboardEvent, useEffect, useRef, useState } from "react";

interface CalendarProps {
  /** Every day is like the value of a native date: `"2026-05-04"`. */
  readonly selected: string;
  readonly min?: string;
  readonly max?: string;
  readonly onSelect: (day: string) => void;
}

const steps: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/** A month of buttons. The arrows move one day or one week. */
export function Calendar({ selected, min = "", max = "9999-12-31", onSelect }: CalendarProps) {
  const [active, setActive] = useState(selected || today());
  const activeRef = useRef<HTMLButtonElement>(null);
  const shouldFocus = useRef(true);
  useEffect(() => {
    if (shouldFocus.current) activeRef.current?.focus();
    shouldFocus.current = false;
  }, [active]);

  const move = (event: KeyboardEvent) => {
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    shouldFocus.current = true;
    setActive(addDays(active, step));
  };

  return (
    <>
      <div className="ds-calendar-title">
        <button type="button" aria-label="Previous month" onClick={() => setActive(addMonths(active, -1))}>
          ‹
        </button>
        <strong aria-live="polite">{format(active, { month: "long", year: "numeric" })}</strong>
        <button type="button" aria-label="Next month" onClick={() => setActive(addMonths(active, 1))}>
          ›
        </button>
      </div>
      <div className="ds-calendar" onKeyDown={move}>
        {daysOfMonth(active).map((day, i) => {
          const isOut = day < min || day > max;
          return (
            <button
              key={day}
              ref={day === active ? activeRef : undefined}
              type="button"
              tabIndex={day === active ? 0 : -1}
              aria-label={format(day, { dateStyle: "long" })}
              aria-pressed={day === selected}
              // Not `disabled`: the arrows have to go through it.
              aria-disabled={isOut}
              style={i === 0 ? { gridColumnStart: weekdayOf(day) } : undefined}
              onClick={() => !isOut && onSelect(day)}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
    </>
  );
}

// Always in UTC, so the time zone can't change the day.
const parse = (day: string) => new Date(`${day}T00:00:00Z`);
const write = (date: Date) => date.toISOString().slice(0, 10);
const format = (day: string, options: Intl.DateTimeFormatOptions) => parse(day).toLocaleDateString(undefined, { ...options, timeZone: "UTC" });
/** From 1, Monday, to 7. */
const weekdayOf = (day: string) => parse(day).getUTCDay() || 7;

function today(): string {
  const now = new Date();
  return write(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

function addDays(day: string, days: number): string {
  const date = parse(day);
  date.setUTCDate(date.getUTCDate() + days);
  return write(date);
}

/** The same day of another month, or its last one: from January 31 to February 28. */
function addMonths(day: string, months: number): string {
  const date = parse(day);
  const [year, month] = [date.getUTCFullYear(), date.getUTCMonth() + months];
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return write(new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), last))));
}

function daysOfMonth(day: string): readonly string[] {
  const first = `${day.slice(0, 8)}01`;
  return Array.from({ length: 31 }, (_, i) => addDays(first, i)).filter((other) => other.slice(0, 7) === day.slice(0, 7));
}
