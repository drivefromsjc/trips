export function DayNav({ days, activeId }) {
  return (
    <nav className="side" aria-label="Jump to day">
      <div className="side-label">Jump to a day</div>
      {days.map((d, i) => (
        <a key={i} className={'daylink' + (activeId === d.anchor ? ' active' : '')} href={'#' + d.anchor} aria-current={activeId === d.anchor ? 'location' : undefined}>
          <span>{String(i + 1).padStart(2, '0')}</span><b>{d.dateLabel}</b>{d.to}
        </a>
      ))}
    </nav>
  );
}
