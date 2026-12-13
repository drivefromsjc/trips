import { useEffect, useRef } from 'react';
import { validISO, shortDateYear } from '../../lib/dates.js';

/**
 * Departure-date picker. The input is uncontrolled so partially-typed dates aren't fought by React;
 * only complete valid dates are committed, and an invalid value is reverted on blur.
 */
export function DateControl({ start, plannedStart, plannedRange, message, onChange, onReset, onRefresh }) {
  const input = useRef(null);
  useEffect(() => { if (input.current && input.current.value !== start) input.current.value = start; }, [start]);

  return (
    <section className="date-control wrap" aria-label="Customize trip dates">
      <div className="date-control-inner">
        <div>
          <div className="eyebrow">Make it your journey</div>
          <h2>Choose your departure date.</h2>
          <p>The route stays the same. Daily dates, daylight and weather update for your selected dates. The date is saved only in this browser.</p>
        </div>
        <div className="date-control-actions">
          <label htmlFor="tripStartDate">Trip starts</label>
          <input
            ref={input} type="date" id="tripStartDate" defaultValue={start}
            onChange={e => { if (validISO(e.target.value)) onChange(e.target.value); }}
            onBlur={e => { if (!validISO(e.target.value)) e.target.value = start; }}
          />
          <button type="button" className="pillbtn secondary-btn" onClick={onReset}>Reset to {shortDateYear(plannedStart)}</button>
          <button type="button" className="pillbtn" onClick={onRefresh}>↻ Refresh weather</button>
          <small role="status" aria-live="polite">{message}</small>
        </div>
      </div>
      <p className="date-caution">
        <strong>Important:</strong> The sightseeing times, holiday notes and reservations were planned for {plannedRange}.
        Moving the dates does not automatically update opening hours, closure notices, or booked tickets. Verify these again for your new dates.
      </p>
    </section>
  );
}
