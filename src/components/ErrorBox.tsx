import { AlertTriangle } from 'lucide-react';

export default function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3 border-4 border-blaze bg-blaze/10 p-5">
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-6 w-6 text-blaze" />
        <p className="font-display text-2xl tracking-wide text-bone">SOMETHING SNAPPED</p>
      </div>
      <p className="font-mono text-xs text-bone/70">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-volt text-sm">TRY AGAIN</button>
      )}
    </div>
  );
}
