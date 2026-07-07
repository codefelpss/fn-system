import { cn } from "@/lib/utils";

interface MarbleBackgroundProps {
  className?: string;
  variant?: "full" | "hero";
}

/**
 * Fundo com veios de mármore sutis, gerado apenas com gradientes CSS e SVG —
 * sem dependência de imagens externas.
 */
export function MarbleBackground({ className, variant = "full" }: MarbleBackgroundProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        variant === "full" ? "bg-gradient-subtle" : "rounded-lg bg-gradient-subtle",
        className
      )}
    >
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage: `
            radial-gradient(ellipse 80% 50% at 20% 10%, hsl(38 45% 45% / 0.08), transparent 60%),
            radial-gradient(ellipse 60% 40% at 85% 30%, hsl(32 25% 90% / 0.5), transparent 55%),
            radial-gradient(ellipse 70% 60% at 50% 90%, hsl(38 45% 45% / 0.06), transparent 60%)
          `,
        }}
      />
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <path
          d="M -50 120 C 200 80, 350 220, 600 150 S 950 40, 1250 160"
          stroke="hsl(38 45% 45% / 0.18)"
          strokeWidth="1.5"
        />
        <path
          d="M -50 320 C 250 380, 400 260, 650 340 S 1000 420, 1250 320"
          stroke="hsl(38 45% 45% / 0.12)"
          strokeWidth="1"
        />
        <path
          d="M -50 560 C 220 500, 420 620, 700 540 S 980 460, 1250 580"
          stroke="hsl(220 10% 20% / 0.06)"
          strokeWidth="2"
        />
        <path
          d="M 100 -50 C 180 250, 60 450, 220 800"
          stroke="hsl(38 45% 45% / 0.1)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
