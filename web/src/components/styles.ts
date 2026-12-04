// Class strings for links and native elements that should look like the shadcn primitives.
// Server-safe: no "use client", so server components (the landing page) can import them.
import { buttonVariants } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";

export const btn = {
  primary: buttonVariants(),
  ghost: buttonVariants({ variant: "outline" }),
  quiet: buttonVariants({ variant: "ghost", size: "sm" }),
  danger: buttonVariants({ variant: "destructive" }),
};
export const input = `${fieldClass} py-2.5`;
export const panel = "rounded-2xl neu-raised";
