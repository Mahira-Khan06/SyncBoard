import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="text-center space-y-6 max-w-lg">

        <div className="space-y-2">
          <h1 className="text-5xl font-bold tracking-tight">
            Sync<span className="text-primary">Board</span>
          </h1>
          <p className="text-muted-foreground text-lg">
            Real-time collaborative Kanban with live presence indicators.
          </p>
        </div>

        <div className="flex gap-2 justify-center flex-wrap">
          <Badge variant="outline">Next.js 16</Badge>
          <Badge variant="outline">React 19</Badge>
          <Badge variant="outline">Socket.io</Badge>
          <Badge variant="outline">MongoDB</Badge>
          <Badge variant="outline">shadcn/ui</Badge>
        </div>

        <Card className="text-left">
          <CardHeader>
            <CardTitle className="text-base">Coming soon</CardTitle>
            <CardDescription>Features being built commit by commit</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 text-sm text-muted-foreground">
            <p>✦ Drag &amp; drop with live presence locks</p>
            <p>✦ Optimistic updates with snap-back on failure</p>
            <p>✦ Atomic DB writes preventing race conditions</p>
            <p>✦ WIP limits per column</p>
            <p>✦ Real-time activity log</p>
          </CardContent>
        </Card>

        <Button size="lg" className="w-full" disabled>
          Sign in with GitHub
        </Button>

        <p className="text-xs text-muted-foreground">
          🚧 Commit #02 — shadcn/ui wired up
        </p>
      </div>
    </main>
  );
}