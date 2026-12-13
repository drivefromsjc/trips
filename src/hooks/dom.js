// Small browser hooks.
import { useEffect, useState } from 'react';

/** True once the element has come within `rootMargin` of the viewport (latches; never goes back to false). */
export function useInView(ref, rootMargin = '0px') {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (seen || !el) return;
    if (!('IntersectionObserver' in window)) { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, seen]);
  return seen;
}

/** Id of the section currently in the reading zone (scroll spy). */
export function useActiveSection(ids, rootMargin = '-15% 0px -68% 0px') {
  const [active, setActive] = useState(null);
  const key = ids.join('|');
  useEffect(() => {
    const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); }), { rootMargin });
    ids.forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, rootMargin]);
  return active;
}

export function useOnlineStatus() {
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  useEffect(() => {
    const up = () => setOnline(true), down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  return online;
}

const setMeta = (name, content) => {
  if (!content) return;
  let el = document.querySelector(`meta[name="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el); }
  el.content = content;
};

/** Per-page <title>, description and theme colour. */
export function useDocumentMeta({ title, description, themeColor }) {
  useEffect(() => {
    if (title) document.title = title;
    setMeta('description', description);
    setMeta('theme-color', themeColor);
  }, [title, description, themeColor]);
}

/** After content renders, honour a #fragment from the URL (content is rendered client-side, so the browser can't). */
export function useScrollToHashOnce(ready) {
  useEffect(() => {
    if (!ready || !location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
  }, [ready]);
}
