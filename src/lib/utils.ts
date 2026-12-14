import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function suggestNextCode(
  prefix: string,
  existingCodes: string[],
  padLength: number
): string {
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^${escapedPrefix}(\\d+)$`, "i");

  let maxNum = 0;
  for (const code of existingCodes) {
    const match = code.trim().match(pattern);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }

  return `${prefix}${String(maxNum + 1).padStart(padLength, "0")}`;
}

export function suggestPersonnelCode(existingCodes: string[]): string {
  const now = new Date();
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const prefix = `P${yy}${mm}`;
  return suggestNextCode(prefix, existingCodes, 4);
}
