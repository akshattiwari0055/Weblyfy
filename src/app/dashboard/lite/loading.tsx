export default function LiteLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="h-20 rounded-2xl border border-[#E5E7EB] bg-white p-5">
        <div className="h-5 w-48 rounded bg-slate-200" />
        <div className="mt-2 h-3.5 w-72 rounded bg-slate-100" />
      </div>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 rounded-2xl border border-[#E5E7EB] bg-white p-4"
          >
            <div className="h-3 w-20 rounded bg-slate-100" />
            <div className="mt-3 h-7 w-12 rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="h-64 rounded-2xl border border-[#E5E7EB] bg-white p-5">
        <div className="h-4 w-36 rounded bg-slate-200" />
        <div className="mt-4 space-y-3">
          <div className="h-14 rounded-xl bg-slate-100" />
          <div className="h-14 rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
