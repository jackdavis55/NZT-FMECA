import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ComponentProps } from "react";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section data-slot="card" className={twMerge(clsx("card", className))} {...props} />;
}
