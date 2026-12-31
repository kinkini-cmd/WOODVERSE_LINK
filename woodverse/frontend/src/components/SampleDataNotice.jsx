import { Info } from "lucide-react";

// Shown wherever a portal screen is not connected to live records yet, so demo figures
// can never be mistaken for real business results.
export function SampleDataNotice({ children }) {
  return (
    <p role="note" className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100">
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
