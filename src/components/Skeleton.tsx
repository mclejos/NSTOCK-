export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="bakery-card animate-pulse space-y-3">
      <div className="h-4 w-2/5 rounded-lg bg-cream-dark" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded-lg bg-cream-dark/80 ${idx === lines - 1 ? 'w-3/5' : 'w-full'}`}
        />
      ))}
    </div>
  );
}
