import { Inline } from '../common/Inline.jsx';

export function TripHero({ trip, range }) {
  const { hero } = trip;
  const lines = hero.headline?.length ? hero.headline : [trip.title];
  return (
    <section className="hero">
      {hero.image?.url && <img className="hero-photo" src={hero.image.url} alt={hero.image.alt || ''} />}
      <div className="hero-inner">
        <div className="eyebrow">{hero.eyebrow || 'A road trip'} · <span>{range}</span></div>
        <h1>{lines.map((l, i) => <span key={i}>{i > 0 && <br />}<Inline text={l} /></span>)}</h1>
        {hero.summary && <p>{hero.summary}</p>}
        <a href="#itinerary" className="hero-cta">{hero.cta || 'Explore the journey ↓'}</a>
      </div>
      {hero.image?.credit && <div className="hero-credit">{hero.image.credit}</div>}
    </section>
  );
}
