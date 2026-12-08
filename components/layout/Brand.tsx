import { FileText } from "lucide-react";

import { cn } from "@/lib/utils/cn";

interface BrandProps {
  className?: string;
  showWordmark?: boolean;
}

export function Brand({ className, showWordmark = true }: BrandProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
        <FileText className="size-5" strokeWidth={2.2} />
      </span>
      {showWordmark ? (
        <span className="text-lg font-semibold tracking-tight text-slate-900">
          Draftly
        </span>
      ) : null}
    </span>
  );
}
