import { cn } from "@/lib/utils";
import type { PersonnelView } from "@/types/database";

export interface TriColor {
  primary: string;
  secondary: string;
  tertiary: string;
}

export function resolvePersonnelColors(p: {
  sub_group?: {
    primary_color: string;
    secondary_color: string;
    tertiary_color: string;
  } | null;
  group?: {
    primary_color: string;
    secondary_color: string;
    tertiary_color: string;
  } | null;
  faction?: {
    primary_color: string;
    secondary_color: string;
    tertiary_color: string;
  } | null;
}): TriColor {
  const source = p.sub_group ?? p.group ?? p.faction;
  return {
    primary: source?.primary_color ?? "#3f3f46",
    secondary: source?.secondary_color ?? "#27272a",
    tertiary: source?.tertiary_color ?? "#18181b",
  };
}

export function resolvePersonnelColorsStrict(
  p: Pick<PersonnelView, "sub_group" | "group" | "faction">
): TriColor {
  return resolvePersonnelColors(p);
}

export function TriColorBar({
  primary,
  secondary,
  tertiary,
  heightClass = "h-1.5",
  className,
}: {
  primary: string;
  secondary: string;
  tertiary: string;
  heightClass?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex w-full shrink-0", heightClass, className)}>
      <div className="h-full flex-1" style={{ backgroundColor: primary }} />
      <div className="h-full flex-1" style={{ backgroundColor: secondary }} />
      <div className="h-full flex-1" style={{ backgroundColor: tertiary }} />
    </div>
  );
}

export function TriColorSwatches({
  primary,
  secondary,
  tertiary,
  showHex = false,
  className,
}: {
  primary: string;
  secondary: string;
  tertiary: string;
  showHex?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-[10px] text-zinc-400",
        className
      )}
    >
      <div className="flex h-4 w-7 shrink-0 overflow-hidden rounded border border-zinc-700">
        <span className="h-full flex-1" style={{ backgroundColor: primary }} />
        <span
          className="h-full flex-1"
          style={{ backgroundColor: secondary }}
        />
        <span className="h-full flex-1" style={{ backgroundColor: tertiary }} />
      </div>
      {showHex && (
        <span className="truncate">
          {primary} / {secondary} / {tertiary}
        </span>
      )}
    </div>
  );
}
