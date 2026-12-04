import { Compass } from 'lucide-react';
import Button from '../components/common/Button';
import { useDocumentTitle } from '../hooks/useApi';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-6 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Compass size={32} /></span>
      <p className="text-sm font-bold uppercase tracking-widest text-brand">Error 404</p>
      <h1 className="mt-2 text-3xl font-extrabold">We couldn’t find that page</h1>
      <p className="mt-2 max-w-md text-muted">The page you’re looking for doesn’t exist or may have moved.</p>
      <div className="mt-6 flex gap-2"><Button to="/">Go home</Button><Button variant="secondary" onClick={() => window.history.back()}>Go back</Button></div>
    </div>
  );
}
