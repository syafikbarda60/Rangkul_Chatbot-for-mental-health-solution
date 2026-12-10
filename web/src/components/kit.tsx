"use client";
// Rangkul's page-level pieces, built on the shadcn primitives in ./ui.
import { PenStroke, useInk } from "./ink";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Icon } from "./Icon";
import { Input } from "./ui/input";

export { btn, input, panel } from "./styles";

export function PageHeader({ title, lead, actions }: { title: string; lead?: string; actions?: React.ReactNode }) {
  const ink = useInk<HTMLDivElement>();
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div ref={ink} className="max-w-2xl">
        {/* the landing's heading voice: a serif initial, a serif lead (DESIGN.md, Typography); written in, then underlined in pen */}
        <h1 data-ink-text className="text-[2rem] leading-[1.05] md:text-[2.5rem]"><em className="font-serif text-[1.25em] font-normal leading-none">{title[0]}</em>{title.slice(1)}</h1>
        <PenStroke className="-mt-0.5 h-3 w-40 text-pen md:w-48" />
        {lead && <p className="mt-2 font-serif text-lg leading-snug text-ink-soft md:text-xl">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  );
}

/** The label wraps its control, so no id pairing is needed. */
export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Modal({ open, onClose, title, description, children, wide }: { open: boolean; onClose: () => void; title: string; description?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={cn(wide && "sm:max-w-2xl")}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : <DialogDescription className="sr-only">{title}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="neu-inset rounded-2xl px-5 py-8 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

/** A password field with a show/hide eye. Marked `data-password`, so the auth frame's slime can tell
 *  when you type it (eyes shut) and when you show it (one eye peeks). */
export function PasswordInput(props: Omit<React.ComponentProps<typeof Input>, "type">) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} data-password="" className="pr-12" />
      <button type="button" data-peek-toggle="" onClick={() => setShow((v) => !v)} aria-pressed={show}
        aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-ink-soft transition-colors hover:text-pen">
        <Icon name={show ? "eye-off" : "eye"} size={18} />
      </button>
    </div>
  );
}
