import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function Parts() {
  return (
    <div className="container mx-auto px-4 pt-28 pb-16 max-w-3xl">
      <h1 className="text-5xl sm:text-6xl text-brand-ink mb-4">Spare parts</h1>
      <p className="text-lg text-ink-muted mb-8">
        The parts catalog is not open yet. Until it is, browse the bikes we have listed.
      </p>
      <Button asChild>
        <Link to="/bikes">Browse bikes</Link>
      </Button>
    </div>
  );
}
