import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AppHeader } from "@/components/app-header";
import { DashboardClient } from "@/components/dashboard-client";

export const metadata = { title: "Your boards — SyncBoard" };

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin?callbackUrl=/dashboard");
  const { user } = session;
  return (
    <div className="min-h-screen">
      <AppHeader user={user} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <DashboardClient userName={user.name} />
      </main>
    </div>
  );
}
