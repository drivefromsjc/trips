import { useServiceWorker } from '../../pwa/useServiceWorker.js';

/** Registers the service worker and offers a reload when a new version of the app is deployed. */
export function UpdatePrompt() {
  const { offlineReady, needRefresh, update, dismiss } = useServiceWorker();
  if (!needRefresh && !offlineReady) return null;
  return (
    <div className="pwa-toast" role="status" aria-live="polite">
      <span>{needRefresh ? 'A new version is available.' : 'Ready to work offline.'}</span>
      {needRefresh && <button type="button" className="pillbtn" onClick={update}>Reload</button>}
      <button type="button" className="pillbtn secondary-btn" onClick={dismiss}>Dismiss</button>
    </div>
  );
}
