export default function BusinessPageLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-pulse">
      <div>
        <div className="h-7 w-48 rounded bg-slate-200" />
        <div className="mt-2 h-4 w-80 rounded bg-slate-100" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 rounded-2xl border border-[#E5E7EB] bg-white p-5"
          >
            <div className="h-4 w-32 rounded bg-slate-200" />
            <div className="mt-3 h-3 w-48 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
