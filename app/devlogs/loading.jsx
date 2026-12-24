export default function Loading() {
  return <div className="mx-auto min-h-[60vh] max-w-6xl px-6 py-14 text-white"><div className="h-8 w-48 animate-pulse rounded bg-white/10" /><div className="mt-6 space-y-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-white/5" />)}</div></div>;
}