import { Skeleton } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56 bg-[#182131]" />
        <Skeleton className="h-4 w-80 bg-[#182131]" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="h-32 rounded-xl bg-[#111827]" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl bg-[#111827]" />
    </div>
  );
}
