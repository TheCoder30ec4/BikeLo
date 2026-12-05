import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';

export default function Admin() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="min-h-screen px-4 py-20">
      <div className="container mx-auto max-w-4xl">
        <h1 className="text-5xl text-brand-ink mb-3">Admin dashboard</h1>
        <p className="mb-8 text-ink-muted">Welcome, {user.name}. You have administrator access.</p>

        <div className="grid gap-6 md:grid-cols-2">
          <section aria-labelledby="admin-bikes" className="bg-card border border-border rounded-lg p-6 flex flex-col">
            <h2 id="admin-bikes" className="text-3xl mb-2">Bikes</h2>
            <p className="text-sm text-ink-muted flex-1">
              Browse the catalog or add a new listing with photos.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link to="/buy">View bikes</Link>
              </Button>
              <Button asChild>
                <Link to="/admin/add-bike">Add bike</Link>
              </Button>
            </div>
          </section>

          <section aria-labelledby="admin-parts" className="bg-card border border-border rounded-lg p-6 flex flex-col">
            <h2 id="admin-parts" className="text-3xl mb-2">Spare parts</h2>
            <p className="text-sm text-ink-muted flex-1">
              Browse the parts catalog or add a new part with photos.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link to="/parts">View parts</Link>
              </Button>
              <Button asChild>
                <Link to="/admin/add-part">Add part</Link>
              </Button>
            </div>
          </section>

          <section aria-labelledby="admin-users" className="bg-card border border-border rounded-lg p-6 flex flex-col">
            <h2 id="admin-users" className="text-3xl mb-2">User management</h2>
            <p className="text-sm text-ink-muted flex-1">
              View registered users and change their roles.
            </p>
            <div className="mt-4">
              <Button asChild variant="outline">
                <Link to="/admin/users">Open users</Link>
              </Button>
            </div>
          </section>

          <section aria-labelledby="admin-insurance" className="bg-card border border-border rounded-lg p-6 flex flex-col">
            <h2 id="admin-insurance" className="text-3xl mb-2">Insurance requests</h2>
            <p className="text-sm text-ink-muted flex-1">
              See quote requests and open the uploaded RC card or invoice.
            </p>
            <div className="mt-4">
              <Button asChild variant="outline">
                <Link to="/admin/insurance">Open requests</Link>
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
