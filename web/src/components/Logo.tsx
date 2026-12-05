import Link from "next/link";

// Two arms held round a small dot, under a yellow arc: someone held, a day looked after.
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      {/* the mark from public/landing/brand/logo-mark.svg, also the favicon */}
      <rect width="64" height="64" rx="16" fill="var(--pen)" />
      <path d="M23 19C14.5 25 14.5 39 23 45M41 19C49.5 25 49.5 39 41 45" fill="none" stroke="#fff" strokeWidth="5.2" strokeLinecap="round" />
      <circle cx="32" cy="32" r="5.4" fill="#fff" />
      <path d="M25.5 15.5C29.5 12.6 34.5 12.6 38.5 15.5" fill="none" stroke="var(--stabilo)" strokeWidth="4.4" strokeLinecap="round" />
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
