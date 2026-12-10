"use client";

import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from "react";
import { vibrate } from "@/lib/haptics";

const base =
  "flex min-h-[56px] items-center justify-center gap-2 rounded-2xl px-4 text-base font-semibold transition active:scale-[0.98] disabled:opacity-50";

type Variant = "primary" | "secondary" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-ok text-bg",
  secondary: "border border-line bg-card text-ink",
  danger: "bg-danger text-white",
};

interface CommonProps {
  variant?: Variant;
  className?: string;
  children: ReactNode;
}

export function ActionButton({
  variant = "primary",
  className = "",
  children,
  onClick,
  ...rest
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      onClick={(e) => {
        vibrate(30);
        onClick?.(e);
      }}
      className={`${base} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function ActionLink({
  variant = "primary",
  className = "",
  children,
  onClick,
  ...rest
}: CommonProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...rest}
      onClick={(e) => {
        vibrate(30);
        onClick?.(e);
      }}
      className={`${base} ${variants[variant]} ${className}`}
    >
      {children}
    </a>
  );
}

/** Fast förankrad knappyta längst ner på skärmen. */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 border-t border-line bg-bg/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
      {children}
    </div>
  );
}
