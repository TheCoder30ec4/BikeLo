import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import InsuranceForm from "@/components/insurance/InsuranceForm";

export default function Insurance() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <div className="container mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <header>
          <h1 className="text-5xl text-brand-ink sm:text-6xl">Get insured</h1>
          <p className="mt-4 max-w-sm text-base text-ink-muted sm:text-lg">
            Send your bike's details and its RC card or invoice. We email you an insurance quote.
          </p>
        </header>

        {isLoading ? (
          <p role="status" className="text-ink-muted">Loading...</p>
        ) : isAuthenticated ? (
          <InsuranceForm />
        ) : (
          <section aria-labelledby="ins-gate" className="rounded-lg border border-line bg-white p-6 sm:p-8">
            <h2 id="ins-gate" className="text-3xl text-brand-ink">Log in to request a quote</h2>
            <p className="mt-2 text-ink-muted">We send the quote to your account email.</p>
            <Button asChild className="mt-5 bg-brand-red text-white hover:bg-brand-red-deep">
              <Link to="/login" state={{ from: location.pathname }}>Log in to request a quote</Link>
            </Button>
          </section>
        )}
      </div>
    </div>
  );
}
