export default function DashboardLoading() {
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="px-5 py-5">
          <div className="h-7 w-28 animate-pulse rounded-lg bg-slate-200" />
        </div>
        <div className="space-y-2 px-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-9 animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>
        <div className="mt-auto border-t border-slate-200 p-3">
          <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="h-7 w-28 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-9 w-40 animate-pulse rounded-xl bg-slate-100" />
        </div>

        <div className="flex gap-2 border-b border-slate-200 bg-white px-3 py-2 lg:hidden">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-8 w-24 animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
          <div className="mt-2 h-4 w-48 animate-pulse rounded bg-slate-200" />
          <div className="mt-6 h-9 w-full max-w-sm animate-pulse rounded-lg bg-slate-100" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
