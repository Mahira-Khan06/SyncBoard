export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-950 text-white">
      <div className="text-center space-y-4">
        <h1 className="text-5xl font-bold tracking-tight">
          Sync<span className="text-violet-400">Board</span>
        </h1>
        <p className="text-gray-400 text-lg max-w-md">
          Real-time collaborative Kanban with live presence indicators.
        </p>
        <div className="mt-8 px-4 py-2 rounded-full bg-violet-600/20 text-violet-300 text-sm border border-violet-600/30 inline-block">
          🚧 Commit #01 — Scaffold complete
        </div>
      </div>
    </main>
  );
}