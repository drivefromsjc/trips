/** Headline numbers. Uses `stats` from the YAML, otherwise derives days / overnight stops. */
export function TripStats({ trip }) {
  const stats = trip.stats?.length ? trip.stats : [
    { value: String(trip.days.length), label: 'Days exploring' },
    { value: String(new Set(trip.days.map(d => d.to).filter(Boolean)).size), label: 'Overnight stops' },
  ];
  return (
    <div className="stats" style={{ '--stat-cols': stats.length }}>
      {stats.map(s => <div className="stat" key={s.label}><b>{s.value}</b><span>{s.label}</span></div>)}
    </div>
  );
}
