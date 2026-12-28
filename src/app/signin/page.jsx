import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { auth, demoEnabled, oauthProviders, signIn } from "@/auth";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function safePath(p) {
  return typeof p === "string" && p.startsWith("/") && !p.startsWith("//") ? p : "/dashboard";
}

export const metadata = { title: "Sign in — SyncBoard" };

export default async function SignInPage({ searchParams }) {
  const sp = await searchParams;
  const callbackUrl = safePath(sp?.callbackUrl);
  const session = await auth();
  if (session?.user?.id) redirect(callbackUrl);

  async function oauth(formData) {
    "use server";
    const provider = String(formData.get("provider"));
    if (!oauthProviders.some((p) => p.id === provider)) return;
    await signIn(provider, { redirectTo: safePath(formData.get("callbackUrl")) });
  }

  async function demo(formData) {
    "use server";
    const to = safePath(formData.get("callbackUrl"));
    try {
      await signIn("demo", {
        name: formData.get("name"),
        email: formData.get("email"),
        redirectTo: to,
      });
    } catch (e) {
      if (e instanceof AuthError) {
        redirect(`/signin?error=1&callbackUrl=${encodeURIComponent(to)}`);
      }
      throw e; // NEXT_REDIRECT
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-surface p-7 shadow-xl">
        <div className="mb-6 flex justify-center">
          <Logo size={34} />
        </div>
        <h1 className="text-center text-xl font-semibold">Welcome back</h1>
        <p className="mb-6 text-center text-sm text-muted">Sign in to open your boards.</p>

        {sp?.error && (
          <p role="alert" className="mb-4 rounded-xl bg-peony px-3 py-2 text-sm text-[#8a3b2a]">
            Sign-in failed. Please check your details and try again.
          </p>
        )}

        {oauthProviders.length > 0 && (
          <div className="space-y-2">
            {oauthProviders.map((p) => (
              <form key={p.id} action={oauth}>
                <input type="hidden" name="provider" value={p.id} />
                <input type="hidden" name="callbackUrl" value={callbackUrl} />
                <Button type="submit" variant="outline" size="lg" className="w-full justify-center">
                  Continue with {p.name}
                </Button>
              </form>
            ))}
          </div>
        )}

        {oauthProviders.length > 0 && demoEnabled && (
          <div className="my-5 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
          </div>
        )}

        {demoEnabled && (
          <form action={demo} className="space-y-3">
            <input type="hidden" name="callbackUrl" value={callbackUrl} />
            <label className="block text-sm font-medium">
              Your name
              <Input name="name" required maxLength={60} placeholder="Ana Rivera" className="mt-1" autoComplete="name" />
            </label>
            <label className="block text-sm font-medium">
              E-mail
              <Input name="email" type="email" required placeholder="ana@example.com" className="mt-1" autoComplete="email" />
            </label>
            <Button type="submit" size="lg" className="w-full justify-center">
              Continue
            </Button>
            <p className="text-center text-xs text-muted">
              Demo sign-in (no password) — shown because no GitHub/Google keys are configured. Use two different
              browsers/e-mails to try collaboration.
            </p>
          </form>
        )}

        {!demoEnabled && oauthProviders.length === 0 && (
          <p className="text-center text-sm text-muted">No sign-in provider is configured.</p>
        )}
      </div>
    </main>
  );
}
