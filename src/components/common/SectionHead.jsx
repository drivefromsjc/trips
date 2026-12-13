export function SectionHead({ eyebrow, title, intro, eyebrowStyle }) {
  return (
    <div className="section-head">
      {eyebrow && <div className="eyebrow" style={eyebrowStyle}>{eyebrow}</div>}
      {title && <h2>{title}</h2>}
      {intro && <p>{intro}</p>}
    </div>
  );
}
