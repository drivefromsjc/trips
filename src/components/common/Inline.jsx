// Renders the tiny markup allowed in trip text — *em*, **bold**, [label](https://url) — as React elements.
// No innerHTML: everything else is plain text, so trip files can't inject markup.
const TOKEN = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*(.+?)\*\*|\*(.+?)\*/g;

export function Inline({ text }) {
  const s = String(text ?? '');
  const out = [];
  const re = new RegExp(TOKEN);
  let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    if (m[1]) out.push(<a key={m.index} className="inline" href={m[2]} target="_blank" rel="noopener">{m[1]}</a>);
    else if (m[3]) out.push(<strong key={m.index}>{m[3]}</strong>);
    else out.push(<em key={m.index}>{m[4]}</em>);
    last = re.lastIndex;
  }
  if (last < s.length) out.push(s.slice(last));
  return <>{out}</>;
}
