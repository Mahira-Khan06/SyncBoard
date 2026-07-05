export default function BoardLoading() {
  return (
    <div className="flex flex-col h-screen overflow-hidden animate-pulse">
      {/* Fake header */}
      <div
        className="flex items-center gap-4 px-6 py-3 shrink-0"
        style={{
          background: "hsl(224 71% 5%)",
          borderBottom: "1px solid hsl(216 34% 17%)",
        }}
      >
        <div className="h-5 w-28 rounded-md" style={{ background: "hsl(222 47% 11%)" }} />
        <div className="h-4 w-4 rounded" style={{ background: "hsl(216 34% 17%)" }} />
        <div className="h-5 w-32 rounded-md" style={{ background: "hsl(222 47% 11%)" }} />
        <div className="flex-1" />
        <div className="flex gap-1">
          {[1, 2, 3].map((i) => (
            <div key={i} className="w-7 h-7 rounded-full" style={{ background: "hsl(222 47% 11%)" }} />
          ))}
        </div>
        <div className="h-6 w-14 rounded-full" style={{ background: "hsl(222 47% 11%)" }} />
      </div>

      {/* Fake columns */}
      <div className="flex gap-4 px-6 pt-4 flex-1 overflow-hidden">
        {[5, 3, 4].map((cardCount, colIdx) => (
          <div
            key={colIdx}
            className="flex flex-col rounded-xl shrink-0 w-72"
            style={{
              background: "hsl(224 71% 5%)",
              border: "1px solid hsl(216 34% 17%)",
            }}
          >
            {/* Column header */}
            <div
              className="flex items-center gap-2 px-3 py-2.5"
              style={{ borderBottom: "1px solid hsl(216 34% 17%)" }}
            >
              <div className="w-2 h-2 rounded-full" style={{ background: "hsl(216 34% 25%)" }} />
              <div className="h-4 w-24 rounded" style={{ background: "hsl(222 47% 11%)" }} />
              <div className="ml-auto h-5 w-8 rounded-full" style={{ background: "hsl(222 47% 11%)" }} />
            </div>
            {/* Fake cards */}
            <div className="p-2 space-y-2">
              {Array.from({ length: cardCount }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-lg p-3 space-y-2"
                  style={{
                    background: "hsl(224 71% 6%)",
                    border: "1px solid hsl(216 34% 17%)",
                    height: i % 3 === 0 ? 72 : 52,
                  }}
                >
                  <div
                    className="h-3 rounded"
                    style={{
                      background: "hsl(222 47% 11%)",
                      width: `${55 + (i * 17) % 40}%`,
                    }}
                  />
                  {i % 3 === 0 && (
                    <div className="h-2.5 rounded w-4/5" style={{ background: "hsl(216 34% 15%)" }} />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Fake activity log */}
        <div
          className="ml-auto rounded-xl w-72 shrink-0"
          style={{
            background: "hsl(224 71% 6%)",
            border: "1px solid hsl(216 34% 17%)",
            height: "calc(100vh - 120px)",
          }}
        >
          <div
            className="px-4 py-3 flex items-center gap-2"
            style={{ borderBottom: "1px solid hsl(216 34% 17%)" }}
          >
            <div className="w-2 h-2 rounded-full bg-emerald-400/30" />
            <div className="h-4 w-16 rounded" style={{ background: "hsl(222 47% 11%)" }} />
          </div>
          <div className="p-3 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex gap-2">
                <div className="w-6 h-6 rounded-full shrink-0" style={{ background: "hsl(222 47% 11%)" }} />
                <div className="space-y-1.5 flex-1">
                  <div className="h-2.5 rounded" style={{ background: "hsl(222 47% 11%)", width: `${50 + i * 10}%` }} />
                  <div className="h-2 rounded w-2/3" style={{ background: "hsl(216 34% 15%)" }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
