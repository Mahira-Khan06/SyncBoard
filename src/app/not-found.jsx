import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-5 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="text-muted">That page doesn’t exist, or you don’t have access to it.</p>
      <Link href="/dashboard" className="rounded-xl bg-primary px-4 py-2 text-primary-foreground">
        Back to your boards
      </Link>
    </main>
  );
}
