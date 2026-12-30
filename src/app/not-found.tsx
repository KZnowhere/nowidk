import Link from "next/link";
export default function NotFound() {
  return (
    <main className="empty">
      <h1>Experiment not found</h1>
      <Link className="primary" href="/">
        Explore experiments
      </Link>
    </main>
  );
}
