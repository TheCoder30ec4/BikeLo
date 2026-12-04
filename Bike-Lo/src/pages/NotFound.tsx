import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 pt-20 text-center">
      <h1 className="text-5xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
        404
      </h1>
      <p className="text-lg">We could not find that page.</p>
      <Link to="/" className="font-bold underline">
        Back to home
      </Link>
    </div>
  );
}
