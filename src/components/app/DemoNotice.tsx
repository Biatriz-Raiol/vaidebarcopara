import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DemoNotice({ compact = false }: { compact?: boolean }) {
  return compact ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> dados de demonstração
    </span>
  ) : (
    <aside role="status" className="mb-5 flex items-center gap-2 border-l-4 border-accent bg-accent-soft px-4 py-3 text-sm font-semibold text-primary-deep">
      <Info className="h-4 w-4 shrink-0" aria-hidden="true" /> dados de demonstração
    </aside>
  );
}

export function AmbienteSelector({ demo, onChange }: { demo: boolean; onChange: (demo: boolean) => void }) {
  return <div role="tablist" aria-label="Origem dos dados" className="mb-4 flex gap-1 border-b border-border">
    {[{ value: true, label: "Demonstração" }, { value: false, label: "Dados reais" }].map((item) => (
      <Button key={item.label} role="tab" aria-selected={demo === item.value} variant="ghost"
        className={demo === item.value ? "rounded-none border-b-2 border-primary text-primary" : "rounded-none text-muted-foreground"}
        onClick={() => onChange(item.value)}>{item.label}</Button>
    ))}
  </div>;
}