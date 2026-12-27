export default function PublicBusinessLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] animate-pulse">
      <div className="h-44 bg-slate-200" />
      <div className="mx-auto max-w-3xl px-4 py-6 space-y-4">
        <div className="h-10 rounded-xl bg-white border border-[#E5E7EB]" />
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-[#E5E7EB] bg-white p-4"
            >
              <div className="h-4 w-32 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-48 rounded bg-slate-100" />
              <div className="mt-4 h-4 w-16 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
