import { cn } from "@/lib/utils";

interface ClassBadgeProps {
  classType: {
    code?: string;
    name: string;
    color?: string | null;
  } | null | undefined;
  className?: string;
}

export function ClassBadge({ classType, className }: ClassBadgeProps) {
  if (!classType) return null;

  const raw = classType.color?.trim() ?? "";
  const hex = /^#[0-9A-Fa-f]{6}$/.test(raw) ? raw : "#94A3B8";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-tight",
        className
      )}
      style={{
        backgroundColor: `${hex}20`,
        borderColor: `${hex}66`,
        color: hex,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: hex }}
      />
      <span>{classType.name}</span>
    </span>
  );
}
