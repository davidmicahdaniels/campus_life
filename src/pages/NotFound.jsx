import { Compass } from 'lucide-react';
import Button from '../components/common/Button';
import { useDocumentTitle } from '../hooks/useApi';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-6 text-center">
      <Compass size={32} className="shrink-0 text-brand mb-5" />
      <p className="text-sm font-bold text-brand">Error 404</p>
      <h1 className="mt-2 text-3xl font-bold">We couldn't find that page</h1>
      <p className="mt-2 max-w-md text-muted">The page you're looking for doesn't exist or may have moved.</p>
      <div className="mt-6 flex gap-2"><Button to="/">Go home</Button><Button variant="secondary" onClick={() => window.history.back()}>Go back</Button></div>
    </div>
  );
}
