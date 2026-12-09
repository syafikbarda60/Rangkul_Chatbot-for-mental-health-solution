"use client";
// A text field with our own suggestion list (in place of the browser's <datalist>): the notebook-page look of the
// dropdowns, filtered as you type. Free text still works, so a new subject is just typed in.
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { fieldClass } from "./input";

type Props = Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange"> & {
  options: string[];
  value?: string;
  defaultValue?: string;
  onValue?: (v: string) => void;
};

export function Suggest({ options, value, defaultValue = "", onValue, className, ...props }: Props) {
  const [own, setOwn] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const id = useId();
  const v = value ?? own;
  const q = v.trim().toLowerCase();
  // A value that is already one of the options shows them all, so switching is one tap.
  const exact = options.some((o) => o.toLowerCase() === q);
  const shown = options.filter((o) => !q || exact || o.toLowerCase().includes(q)).slice(0, 8);
  const set = (next: string) => { setOwn(next); onValue?.(next); };
  const pick = (o: string) => { set(o); setOpen(false); setActive(-1); };

  return (
    <div className="relative">
      <input
        {...props}
        value={v}
        onChange={(e) => { set(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault(); setOpen(true);
            setActive((a) => (e.key === "ArrowDown" ? Math.min(a + 1, shown.length - 1) : Math.max(a - 1, 0)));
          } else if (e.key === "Enter" && open && active >= 0) { e.preventDefault(); pick(shown[active]); }
          else if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); }
        }}
        role="combobox"
        aria-expanded={open && shown.length > 0}
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        className={cn(fieldClass, "h-10", className)}
      />
      {open && shown.length > 0 && (
        <ul id={id} role="listbox" className="rk-menu absolute inset-x-0 top-full z-50 mt-2 max-h-64 overflow-y-auto">
          {shown.map((o, i) => (
            <li
              key={o}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o === v}
              data-active={i === active || undefined}
              onMouseDown={(e) => { e.preventDefault(); pick(o); }}
              className="rk-menu-item"
            >
              {o}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
