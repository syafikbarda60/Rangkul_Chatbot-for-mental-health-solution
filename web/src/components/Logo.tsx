import Link from "next/link";

// Two arms closing around a small square: a task held, a person held.
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" rx="10" fill="var(--pen)" />
      <path d="M9 21c-2.5-4-1-10 4-11.5" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M23 21c2.5-4 1-10-4-11.5" stroke="var(--stabilo)" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <rect x="13" y="14" width="6" height="6" rx="1.6" fill="#fff" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex min-h-10 items-center gap-2 rounded-xl" aria-label="Rangkul, ke halaman utama">
      <span className="neu-raised-sm grid size-9 place-items-center rounded-xl"><LogoMark size={26} /></span>
      <span className="text-lg font-medium tracking-tight">Rangkul</span>
    </Link>
  );
}
