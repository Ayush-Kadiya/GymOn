export default function Loader({ label = 'LOADING' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-5">
      <div className="flex items-end gap-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="block w-3 bg-volt"
            style={{ height: 18 + (i % 3) * 14, animation: `barpulse .8s ${i * 0.09}s infinite ease-in-out` }}
          />
        ))}
      </div>
      <p className="font-mono text-xs tracking-[0.4em] text-bone/60">{label}…</p>
    </div>
  );
}
