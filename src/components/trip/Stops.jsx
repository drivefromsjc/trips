// Emphasised stop tags. Extend this set to highlight more tag types.
export const EMPHASIS_TAGS = new Set(['Highlight', 'Reservation']);

export function StopTimeline({ stops }) {
  return (
    <ol className="stops">
      {stops.map((s, i) => (
        <li key={i} className={'stop' + (EMPHASIS_TAGS.has(s.tag) ? ' highlight' : '')}>
          <div className="stop-time">{s.time} {s.tag && <span className="tag">{s.tag}</span>}</div>
          <h4>{s.title}</h4>
          {s.desc && <p>{s.desc}</p>}
        </li>
      ))}
    </ol>
  );
}

export function TimelineTable({ stops }) {
  return (
    <table className="time-table">
      <tbody>{stops.map((s, i) => <tr key={i}><td>{s.time}</td><td>{s.title}</td></tr>)}</tbody>
    </table>
  );
}
