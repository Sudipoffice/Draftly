export default function DocumentLoading() {
  return (
    <div className="min-h-screen bg-canvas">
      <div className="h-28 border-b border-slate-200 bg-white" />
      <main className="px-2 py-6 sm:px-6 lg:py-10">
        <div className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white px-6 py-10 shadow-sm sm:px-14 sm:py-14">
          <div className="h-6 w-1/2 animate-pulse rounded bg-slate-200" />
          <div className="mt-6 space-y-3">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="h-4 animate-pulse rounded bg-slate-100"
                style={{ width: `${70 + ((index * 7) % 30)}%` }}
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
