"use client";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Loader2 } from "lucide-react";

export function CreateBoardModal({ onClose, onCreate, loading }) {
  const [name, setName] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    // Close on Escape
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  function handleSubmit(e) {
    e.preventDefault();
    if (name.trim() && !loading) onCreate(name.trim());
  }

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(5, 8, 20, 0.8)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Modal */}
      <div
        className="w-full max-w-sm rounded-2xl p-6 space-y-5"
        style={{
          background: "hsl(224 71% 7%)",
          border: "1px solid hsl(216 34% 20%)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-base" style={{ color: "hsl(213 31% 91%)" }}>
            Create new board
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 transition-colors"
            style={{ color: "hsl(215 16% 57%)" }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium" style={{ color: "hsl(215 16% 57%)" }}>
              Board name
            </label>
            <Input
              ref={inputRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Product Roadmap Q3"
              maxLength={100}
              style={{
                background: "hsl(224 71% 5%)",
                borderColor: name ? "hsl(263 70% 50%)" : "hsl(216 34% 20%)",
              }}
            />
          </div>

          <p className="text-xs" style={{ color: "hsl(215 16% 40%)" }}>
            We&apos;ll create 3 default columns: To Do, In Progress, and Done.
            You can customise them after.
          </p>

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="flex-1"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 gap-2"
              disabled={!name.trim() || loading}
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : null}
              Create board
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
