import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 pt-20 text-center">
      <p className="text-8xl text-brand-red" style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontWeight: 900 }} aria-hidden="true">
        404
      </p>
      <h1 className="text-5xl text-brand-ink">Wrong turn</h1>
      <p className="max-w-sm text-lg text-ink-muted">That page does not exist. Head back and pick a route that does.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link to="/">Back to home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/bikes">Browse bikes</Link>
        </Button>
      </div>
    </div>
  );
}
