export default function Loading() {
  return <div className="mx-auto min-h-[60vh] max-w-6xl px-6 py-14 text-white"><div className="h-8 w-48 animate-pulse rounded bg-white/10" /><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-xl bg-white/5" />)}</div></div>;
}