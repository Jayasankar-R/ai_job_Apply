import * as React from "react";
import { twMerge } from "tailwind-merge";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    return (
      <button
        className={twMerge(
          "inline-flex items-center justify-center rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
          variant === "default" &&
            "bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-500/10",
          variant === "destructive" &&
            "bg-red-950/40 text-red-400 border border-red-900/50 hover:bg-red-900/20",
          variant === "outline" &&
            "border border-slate-800 bg-transparent text-slate-300 hover:bg-slate-850 hover:text-white",
          variant === "secondary" &&
            "bg-slate-800 text-slate-200 hover:bg-slate-700",
          variant === "ghost" &&
            "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100",
          variant === "link" &&
            "text-indigo-400 underline-offset-4 hover:underline",
          size === "default" && "h-10 px-4 py-2",
          size === "sm" && "h-9 rounded-md px-3",
          size === "lg" && "h-11 rounded-md px-8",
          size === "icon" && "h-10 w-10",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
