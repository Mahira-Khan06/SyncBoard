import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { auth } from "@/auth";
import { Logo } from "@/components/logo";

export default async function Home() {
  const session = await auth();
  if (session?.user?.id) redirect("/dashboard");

  const features = [
    { icon: Users, title: "Live presence", text: "See who is on the board, right now." },
    { icon: Lock, title: "Card locks", text: "“Ana is moving this…” — no more clashing drags." },
    { icon: RefreshCw, title: "Optimistic UI", text: "Moves feel instant and snap back safely if the server says no." },
    { icon: ShieldCheck, title: "Conflict-safe", text: "Versioned writes: the loser of a race gets a clear 409, never silent data loss." },
  ];

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-5 py-6">
      <header className="flex items-center justify-between">
        <Logo />
        <Link href="/signin" className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-[#ad5d45]">
          Sign in
        </Link>
      </header>

      <section className="grid flex-1 items-center gap-10 py-14 md:grid-cols-2">
        <div>
          <p className="mb-3 inline-block rounded-full bg-peony px-3 py-1 text-xs font-semibold text-[#8a3b2a]">
            Real-time Kanban for small teams
          </p>
          <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Move work forward, <span className="text-clay">together</span>, in real time.
          </h1>
          <p className="mt-4 max-w-md text-lg text-muted">
            Every card move, edit and new task shows up for everyone else instantly, with no refresh and no overwritten work.
          </p>
          <Link href="/signin" className="mt-8 inline-flex h-12 items-center rounded-xl bg-primary px-6 font-medium text-primary-foreground shadow hover:bg-[#ad5d45]">
            Get started
          </Link>
        </div>

        <div aria-hidden className="relative rounded-3xl bg-porcelain p-4 shadow-xl">
          <div className="grid grid-cols-3 gap-3">
            {[
              ["To do", ["Design tokens", "Write onboarding copy"], "bg-rosewood/40"],
              ["In progress", ["Realtime sync", "Invite flow"], "bg-olive/50"],
              ["Done", ["Auth", "Dashboard"], "bg-eucalyptus/50"],
            ].map(([name, items, tone]) => (
              <div key={name} className="rounded-2xl bg-parchment/60 p-2">
                <p className={`mb-2 rounded-lg px-2 py-1 text-xs font-semibold ${tone}`}>{name}</p>
                <div className="space-y-2">
                  {items.map((t, i) => (
                    <div key={t} className="rounded-xl bg-surface p-2 text-xs shadow-sm">
                      {t}
                      {name === "In progress" && i === 0 && (
                        <span className="mt-1 block rounded-md bg-haze/40 px-1.5 py-0.5 text-[10px] font-semibold text-[#33454f]">
                          Ana is moving this…
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-3 pb-10 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl border border-border bg-surface p-4">
            <Icon className="mb-2 h-5 w-5 text-clay" aria-hidden />
            <h3 className="font-semibold">{title}</h3>
            <p className="text-sm text-muted">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
