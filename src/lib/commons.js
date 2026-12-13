// Wikimedia Commons image search: returns the best thumbnail with a credit link, memoised per query.
const memo = new Map();

export function fetchCommonsPhoto(query) {
  if (!memo.has(query)) {
    const p = (async () => {
      const q = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: query, gsrnamespace: '6', gsrlimit: '9', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '1300', format: 'json', origin: '*' });
      const res = await fetch('https://commons.wikimedia.org/w/api.php?' + q, { signal: AbortSignal.timeout(12000) });
      if (!res.ok) throw new Error('Wikimedia API unavailable');
      const json = await res.json();
      const first = Object.values(json?.query?.pages || {})
        .filter(x => x.imageinfo?.[0]?.thumburl && /\.(jpe?g|png|webp)$/i.test(x.title))
        .sort((a, b) => (a.index || 999) - (b.index || 999))[0];
      if (!first) throw new Error('No image result');
      const info = first.imageinfo[0];
      return {
        src: info.thumburl,
        href: info.descriptionurl || 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(first.title),
        credit: 'Photo: Wikimedia Commons · ' + first.title.replace(/^File:/, '').replace(/_/g, ' ').substring(0, 66),
      };
    })();
    memo.set(query, p);
    p.catch(() => memo.delete(query));
  }
  return memo.get(query);
}
