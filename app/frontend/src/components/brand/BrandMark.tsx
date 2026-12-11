import { Compass } from "lucide-react";

export function BrandMark({ className = "h-8 w-8", iconClassName = "h-4 w-4" }: { className?: string; iconClassName?: string }) {
  return (
    <span className={`inline-flex items-center justify-center rounded-xl bg-terracotta-500 text-white shadow-sm shadow-terracotta-500/30 ${className}`}>
      <Compass className={iconClassName} />
    </span>
  );
}
