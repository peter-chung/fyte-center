import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Joins class names and lets later Tailwind classes override earlier ones
// (shadcn/ui components use this to accept a className prop).
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
