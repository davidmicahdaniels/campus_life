import { useEffect, useState } from 'react';
import { onSlowRequest } from '../../services/api';

/** The hosted API sleeps when idle; the first request can take up to a minute. Tell people instead of leaving a blank wait. */
export default function WakeBanner() {
  const [slow, setSlow] = useState(false);
  useEffect(() => onSlowRequest(setSlow), []);
  if (!slow) return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-4 z-[60] mx-auto w-[calc(100%-2rem)] max-w-md border border-line bg-surface px-4 py-3 text-sm shadow-card">
      <p className="font-semibold">Waking up the server…</p>
      <p className="mt-0.5 text-muted">It was idle, so the first request can take up to a minute. Thanks for waiting.</p>
    </div>
  );
}
