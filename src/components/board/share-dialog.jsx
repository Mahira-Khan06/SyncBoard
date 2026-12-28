"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Check, Copy, Link2, UserMinus, UserPlus } from "lucide-react";
import { api } from "@/lib/apiClient";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export function ShareDialog({ boardId, members, me, isOwner, open, onClose, onChanged }) {
  const { toast } = useToast();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  const invite = useMutation({
    mutationFn: () => api.createInvite(boardId),
    onSuccess: ({ path }) => setLink(`${window.location.origin}${path}`),
    onError: (e) => toast({ variant: "error", title: "Couldn't create link", description: e.message }),
  });
  const add = useMutation({
    mutationFn: () => api.addMember(boardId, email),
    onSuccess: () => {
      setEmail("");
      onChanged();
      toast({ variant: "success", title: "Member added" });
    },
    onError: (e) => toast({ variant: "error", title: "Couldn't add member", description: e.message }),
  });
  const remove = useMutation({
    mutationFn: (userId) => api.removeMember(boardId, userId),
    onSuccess: (_d, userId) => {
      if (userId === me.id) router.replace("/dashboard");
      else onChanged();
    },
    onError: (e) => toast({ variant: "error", title: "Couldn't remove", description: e.message }),
  });

  return (
    <Modal open={open} onClose={onClose} title="Share this board" wide>
      {isOwner && (
        <div className="mb-5 space-y-4">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) add.mutate();
            }}
          >
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@example.com" aria-label="Teammate e-mail" />
            <Button type="submit" disabled={!email.trim() || add.isPending}>
              <UserPlus className="h-4 w-4" /> Add
            </Button>
          </form>

          <div className="rounded-2xl bg-porcelain p-3">
            <p className="mb-2 text-sm font-medium">Or share an invite link (valid 7 days)</p>
            {link ? (
              <div className="flex gap-2">
                <Input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Invite link" />
                <Button
                  variant="outline"
                  onClick={async () => {
                    await navigator.clipboard?.writeText(link);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => invite.mutate()} disabled={invite.isPending}>
                <Link2 className="h-4 w-4" /> Create invite link
              </Button>
            )}
          </div>
        </div>
      )}

      <h3 className="mb-2 text-sm font-semibold text-muted">Members ({members.length})</h3>
      <ul className="space-y-1">
        {members.map((m) => (
          <li key={m.id} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-porcelain">
            <Avatar user={m} size={32} />
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {m.name} {m.id === me.id && <span className="text-muted">(you)</span>}
            </span>
            <Badge tone={m.role === "owner" ? "warn" : "ok"}>{m.role}</Badge>
            {m.role !== "owner" && (isOwner || m.id === me.id) && (
              <button
                onClick={() => remove.mutate(m.id)}
                className="cursor-pointer rounded-lg p-1.5 text-muted hover:bg-peony hover:text-danger"
                aria-label={m.id === me.id ? "Leave board" : `Remove ${m.name}`}
                title={m.id === me.id ? "Leave board" : "Remove"}
              >
                <UserMinus className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </Modal>
  );
}
