"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";

export function AcceptInvite({ token }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <Button
        size="lg"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const { boardId } = await api.acceptInvite(token);
            router.push(`/board/${boardId}`);
          } catch (e) {
            setError(e.message);
            setBusy(false);
          }
        }}
      >
        {busy ? "Joining…" : "Join board"}
      </Button>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </>
  );
}
