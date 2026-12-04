import * as React from "react"
import { cn } from "@/lib/utils"

// Fields are wells pressed into the surface.
export const fieldClass =
  "w-full min-w-0 rounded-xl neu-inset px-3.5 text-sm text-foreground transition-shadow outline-none placeholder:text-muted-foreground/80 focus-visible:shadow-[inset_4px_4px_9px_var(--neu-lo),inset_-4px_-4px_9px_var(--neu-hi),0_0_0_2px_var(--pen)] disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:shadow-[inset_4px_4px_9px_var(--neu-lo),inset_-4px_-4px_9px_var(--neu-hi),0_0_0_2px_var(--redink)]"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldClass, "h-10 py-2 file:border-0 file:bg-transparent file:text-sm file:font-medium", className)}
      {...props}
    />
  )
}

export { Input }
