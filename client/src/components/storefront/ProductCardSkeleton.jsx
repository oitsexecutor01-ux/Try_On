export default function ProductCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col">
      <div className="aspect-[4/5] w-full rounded-2xl border border-neutral-200/70 bg-stone-100" />
      <div className="mt-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <div className="h-3 w-16 rounded bg-neutral-200" />
          <div className="h-3 w-14 rounded bg-neutral-200" />
        </div>
        <div className="h-4 w-3/4 rounded bg-neutral-200" />
        <div className="flex items-center justify-between pt-1">
          <div className="h-4 w-20 rounded bg-neutral-200" />
          <div className="h-7 w-24 rounded-full bg-neutral-200" />
        </div>
      </div>
    </div>
  );
}
