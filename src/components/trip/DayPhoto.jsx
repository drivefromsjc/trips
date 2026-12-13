import { useRef, useState } from 'react';
import { useInView } from '../../hooks/dom.js';
import { useCommonsPhoto } from '../../hooks/useCommonsPhoto.js';
import { ExternalLink } from '../common/ExternalLink.jsx';

/** Lazily searches Wikimedia Commons once the card is near the viewport. */
export function DayPhoto({ query, fallback }) {
  const box = useRef(null);
  const near = useInView(box, '550px');
  const photo = useCommonsPhoto(query, near, fallback);
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="day-photo" ref={box}>
      {photo.src && <img src={photo.src} alt={`Illustrative view: ${query}`} className={loaded ? 'loaded' : ''} onLoad={() => setLoaded(true)} />}
      {photo.status !== 'none' && (
        <div className="photo-credit">
          {photo.status === 'ready' ? <ExternalLink href={photo.href}>{photo.credit}</ExternalLink>
            : photo.status === 'fallback' ? photo.credit
            : 'Loading location photograph…'}
        </div>
      )}
    </div>
  );
}
