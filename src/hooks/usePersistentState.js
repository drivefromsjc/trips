import { useCallback, useState } from 'react';

const read = key => { try { return key ? localStorage.getItem(key) : null; } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode / quota */ } };

const JSON_CODEC = { parse: JSON.parse, stringify: JSON.stringify };
export const RAW_CODEC = { parse: s => s, stringify: s => s };

/**
 * useState backed by localStorage (per device). Works without storage.
 * @param {string} key            storage key
 * @param {*} initial             value when nothing valid is stored
 * @param {object} [opts]
 * @param {string} [opts.legacyKey] older key to adopt when `key` is empty
 * @param {(v:any)=>boolean} [opts.validate]
 * @param {{parse:Function, stringify:Function}} [opts.codec] defaults to JSON
 */
export function usePersistentState(key, initial, { legacyKey, validate = () => true, codec = JSON_CODEC } = {}) {
  const [value, setValue] = useState(() => {
    for (const k of [key, legacyKey]) {
      const raw = read(k);
      if (raw == null) continue;
      try { const v = codec.parse(raw); if (validate(v)) return v; } catch { /* ignore corrupt value */ }
    }
    return initial;
  });

  const set = useCallback(next => {
    setValue(prev => {
      const v = typeof next === 'function' ? next(prev) : next;
      write(key, codec.stringify(v));
      return v;
    });
  }, [key, codec]);

  return [value, set];
}
