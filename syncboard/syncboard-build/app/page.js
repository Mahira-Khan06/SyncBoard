export default function Home() {
  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center p-8"
      style={{
        background:
          "radial-gradient(ellipse at 60% 20%, hsl(263 70% 10%) 0%, hsl(224 71% 4%) 70%)",
      }}
    >
      <div className="w-full max-w-md space-y-8 text-center">
        {/* Live badge */}
        <div className="space-y-3">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
            style={{
              borderColor: "hsl(263 70% 50% / 0.3)",
              background: "hsl(263 70% 50% / 0.1)",
              color: "hsl(263 70% 75%)",
            }}
          >
            <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" />
            Live collaboration enabled
          </div>

          <h1
            className="text-6xl font-bold tracking-tight"
            style={{ color: "hsl(213 31% 91%)" }}
          >
            Sync
            <span style={{ color: "hsl(263 70% 65%)" }}>Board</span>
          </h1>

          <p
            className="text-base leading-relaxed"
            style={{ color: "hsl(215 16% 57%)" }}
          >
            Real-time Kanban where every drag, edit, and move is broadcast to
            your whole team.
          </p>
        </div>

        {/* Feature pills */}
        <div className="flex flex-wrap justify-center gap-2">
          {[
            "Live presence",
            "Optimistic UI",
            "Race condition safe",
            "WIP limits",
            "Activity log",
          ].map((feature) => (
            <span
              key={feature}
              className="rounded-full px-3 py-1 text-xs"
              style={{
                background: "hsl(222 47% 11%)",
                color: "hsl(215 16% 57%)",
                border: "1px solid hsl(216 34% 17%)",
              }}
            >
              {feature}
            </span>
          ))}
        </div>

        {/* Auth Card */}
        <div
          className="space-y-3 rounded-xl p-6"
          style={{
            background: "hsl(224 71% 6%)",
            border: "1px solid hsl(216 34% 17%)",
          }}
        >
          <p
            className="text-sm"
            style={{ color: "hsl(215 16% 57%)" }}
          >
            Sign in to access your boards
          </p>

          <form method="POST" action="/api/auth/signin/github">
            <input type="hidden" name="csrfToken" value="" />
            <button
              type="submit"
              className="flex items-center justify-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm font-medium transition-opacity hover:opacity-90"
              style={{
                background: "hsl(213 31% 91%)",
                color: "hsl(224 71% 4%)",
              }}
            >
              <GithubIcon />
              Continue with GitHub
            </button>
          </form>

          <form method="POST" action="/api/auth/signin/google">
            <input type="hidden" name="csrfToken" value="" />
            <button
              type="submit"
              className="flex items-center justify-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm font-medium transition-opacity hover:opacity-90"
              style={{
                background: "hsl(222 47% 11%)",
                color: "hsl(213 31% 91%)",
                border: "1px solid hsl(216 34% 17%)",
              }}
            >
              <GoogleIcon />
              Continue with Google
            </button>
          </form>
        </div>

        <p
          className="text-xs"
          style={{ color: "hsl(215 16% 40%)" }}
        >
          Built to showcase real-time engineering
        </p>
      </div>
    </main>
  );
}

function GithubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}