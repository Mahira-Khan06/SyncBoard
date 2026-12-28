import Link from "next/link";
import { LogOut } from "lucide-react";
import { signOut } from "@/auth";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/ui/avatar";

export function AppHeader({ user }) {
  async function out() {
    "use server";
    await signOut({ redirectTo: "/" });
  }
  return (
    <header className="flex items-center justify-between border-b border-border bg-surface/80 px-4 py-3 backdrop-blur sm:px-6">
      <Link href="/dashboard" aria-label="SyncBoard dashboard">
        <Logo />
      </Link>
      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-muted sm:block">{user.name}</span>
        <Avatar user={{ id: user.id, name: user.name, image: user.image }} size={30} />
        <form action={out}>
          <button className="cursor-pointer rounded-lg p-2 text-muted hover:bg-black/5 hover:text-foreground" aria-label="Sign out" title="Sign out">
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </header>
  );
}
