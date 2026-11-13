import { Ship } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, size = "md" }: { className?: string; size?: "md" | "lg" }) {
  const lg = size === "lg";
  return (
    <span className={cn("inline-flex items-center gap-2 font-display font-bold", className)}>
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-2xl bg-accent-gradient text-accent-foreground shadow-lift",
          lg ? "h-14 w-14" : "h-9 w-9",
        )}
      >
        <Ship className={cn("animate-bob", lg ? "h-8 w-8" : "h-5 w-5")} aria-hidden="true" />
      </span>
      <span className={cn("tracking-tight", lg ? "text-3xl" : "text-xl")}>Vai de Barco</span>
    </span>
  );
}
