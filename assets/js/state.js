// Per-trip persistence in localStorage (all access is guarded; the page works without it).
// Optional `legacyStorage` in the trip file lets a trip adopt keys written by older versions.
import { validISO } from './dates.js';

export function createStore(tripId, legacy = {}) {
  const key = n => `trip:${tripId}:${n}`;
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
  return {
    getStart() {
      const v = read(key('start')) ?? (legacy.start ? read(legacy.start) : null);
      return validISO(v) ? v : null;
    },
    setStart(iso) { write(key('start'), iso); },
    getChecklist() {
      try { const v = JSON.parse(read(key('checklist')) ?? (legacy.checklist ? read(legacy.checklist) : null) ?? '[]'); return Array.isArray(v) ? v : []; }
      catch { return []; }
    },
    setChecklist(arr) { write(key('checklist'), JSON.stringify(arr)); },
  };
}
