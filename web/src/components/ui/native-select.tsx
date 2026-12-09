import * as React from "react"
import { cn } from "@/lib/utils"
import { Icon } from "@/components/Icon"
import { fieldClass } from "./input"

type NativeSelectProps = Omit<React.ComponentProps<"select">, "size"> & {
  size?: "sm" | "default"
}

// A native <select> keeps forms and keyboard working; only the look is ours (.rk-select in globals.css).
function NativeSelect({ className, size = "default", ...props }: NativeSelectProps) {
  return (
    <div
      className={cn("group/native-select relative w-full has-[select:disabled]:opacity-50", className)}
      data-slot="native-select-wrapper"
      data-size={size}
    >
      <select
        data-slot="native-select"
        data-size={size}
        className={cn(fieldClass, "rk-select h-10 appearance-none pr-10 data-[size=sm]:h-9 data-[size=sm]:rounded-xl data-[size=sm]:px-3 data-[size=sm]:text-sm")}
        {...props}
      />
      <Icon name="down" size={16} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground transition-transform duration-200 group-has-[select:open]/native-select:rotate-180 group-has-[select:open]/native-select:text-pen" />
    </div>
  )
}

function NativeSelectOption(props: React.ComponentProps<"option">) {
  return <option data-slot="native-select-option" {...props} />
}

export { NativeSelect, NativeSelectOption }
