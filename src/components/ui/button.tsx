import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "muted" | "danger";
};

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50",
        variant === "primary" && "bg-primary text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700",
        variant === "muted" && "border border-slate-200 bg-white hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800",
        variant === "danger" && "bg-danger text-white hover:bg-red-600",
        className
      )}
      {...props}
    />
  );
}
