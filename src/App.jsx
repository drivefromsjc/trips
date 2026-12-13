import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import LandingPage from './pages/LandingPage.jsx';
import TripPage from './pages/TripPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import { UpdatePrompt } from './components/layout/UpdatePrompt.jsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { StatusCard } from './components/common/StatusCard.jsx';

/** Old links used index.html?trip=<id>; send them to /trips/<id>. */
function Home() {
  const [params] = useSearchParams();
  const legacy = params.get('trip');
  return legacy ? <Navigate to={`/trips/${encodeURIComponent(legacy)}`} replace /> : <LandingPage />;
}

/** Start each new page at the top (hash links inside a page are left alone). */
function ScrollReset() {
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function App() {
  return (
    <ErrorBoundary fallback={e => <StatusCard title="Something went wrong" detail={e.message} />}>
      <ScrollReset />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/index.html" element={<Home />} />
        <Route path="/trips" element={<Navigate to="/" replace />} />
        <Route path="/trips/:tripId" element={<TripPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <UpdatePrompt />
    </ErrorBoundary>
  );
}
