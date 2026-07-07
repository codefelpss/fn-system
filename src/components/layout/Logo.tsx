import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showName?: boolean;
}

export function Logo({ className, showName = true }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary shadow-gold">
        <span className="font-serif text-lg font-semibold text-primary">FN</span>
      </div>
      {showName && (
        <div className="flex flex-col leading-tight">
          <span className="font-serif text-base font-semibold">FN Texturas</span>
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Texturas Marmorizadas
          </span>
        </div>
      )}
    </div>
  );
}
