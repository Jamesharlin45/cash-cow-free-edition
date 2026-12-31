import { useEffect, useRef } from 'react';
import type { DateOption } from '../types';

interface DateStripProps {
  dates: DateOption[];
  selectedDateId: string;
  onSelectDate: (dateId: string) => void;
  matchCounts: Record<string, number>;
}

export function DateStrip({
  dates,
  selectedDateId,
  onSelectDate,
  matchCounts,
}: DateStripProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = scrollRef.current;
    const pill = document.getElementById(`date-pill-${selectedDateId}`);
    if (!container || !pill) return;
    const targetLeft = Math.max(0, pill.offsetLeft - container.clientWidth / 2 + pill.clientWidth / 2);
    container.scrollTo({ left: targetLeft, behavior: 'smooth' });
  }, [selectedDateId]);

  return (
    <section className="date-strip-section" aria-label="Match dates">
      <div ref={scrollRef} className="date-strip-scroll scrollbar-none">
        {dates.map((d) => {
          const isActive = d.id === selectedDateId;
          const count = matchCounts[d.id] || 0;
          return (
            <button
              key={d.id}
              id={`date-pill-${d.id}`}
              type="button"
              className={`date-pill-btn ${isActive ? 'active' : ''}`}
              onClick={() => onSelectDate(d.id)}
              aria-pressed={isActive}
              aria-label={`${d.relativeLabel ?? d.month} ${d.dayName} ${d.dayNumber}, ${count} free tips`}
            >
              <div className="date-pill-body">
                {d.relativeLabel ? (
                  <span className="date-pill-rel">{d.relativeLabel}</span>
                ) : (
                  <span className="date-pill-month">{d.month}</span>
                )}
                <span className="date-pill-day">{d.dayName}</span>
                <div className="date-pill-circle">{d.dayNumber}</div>
              </div>
              {count > 0 && <span className="date-count-badge">{count}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
