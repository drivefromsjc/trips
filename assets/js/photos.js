// Lazy day photos from Wikimedia Commons (with source credit) and a trip-level fallback image.
import { $$ } from './util.js';

export function initPhotos(trip) {
  const fallbackUrl = trip.photos?.fallback || trip.hero?.image?.url || '';
  const fallbackCredit = trip.photos?.fallbackCredit || 'Illustrative landscape';

  async function loadCommons(img) {
    const container = img.closest('.day-photo'), credit = container.querySelector('.photo-credit');
    try {
      const p = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: img.dataset.imgquery, gsrnamespace: '6', gsrlimit: '9', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '1300', format: 'json', origin: '*' });
      const rsp = await fetch('https://commons.wikimedia.org/w/api.php?' + p, { signal: AbortSignal.timeout(12000) });
      if (!rsp.ok) throw Error('Wikimedia API unavailable');
      const json = await rsp.json();
      const images = Object.values(json?.query?.pages || {}).filter(x => x.imageinfo?.[0]?.thumburl && /\.(jpe?g|png|webp)$/i.test(x.title)).sort((a, b) => (a.index || 999) - (b.index || 999));
      const first = images[0]; if (!first) throw Error('No image result');
      const info = first.imageinfo[0];
      img.onload = () => img.classList.add('loaded'); img.src = info.thumburl;
      const title = first.title.replace(/^File:/, '').replace(/_/g, ' ');
      credit.textContent = '';
      const a = document.createElement('a');
      a.href = info.descriptionurl || ('https://commons.wikimedia.org/wiki/' + encodeURIComponent(first.title));
      a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Photo: Wikimedia Commons · ' + title.substring(0, 66);
      credit.appendChild(a);
    } catch {
      const fb = img.dataset.fallback || fallbackUrl;
      if (fb) { img.onload = () => img.classList.add('loaded'); img.src = fb; credit.textContent = fallbackCredit; }
      else credit.remove();   // no photo available; the card keeps its gradient background
    }
  }

  const io = new IntersectionObserver((entries, o) => entries.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); loadCommons(e.target); } }), { rootMargin: '550px' });
  $$('.commons-photo').forEach(img => io.observe(img));
}
