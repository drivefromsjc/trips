import { PageShell } from '../components/layout/PageShell.jsx';
import { StatusCard } from '../components/common/StatusCard.jsx';
import { useDocumentMeta } from '../hooks/dom.js';
import { SITE } from '../config/site.js';

export default function NotFoundPage() {
  useDocumentMeta({ title: `Page not found — ${SITE.name}` });
  return (
    <PageShell footer={SITE.name}>
      <StatusCard title="Page not found" detail="That page doesn’t exist. Pick a trip from the list instead." />
    </PageShell>
  );
}
