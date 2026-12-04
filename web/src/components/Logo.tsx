import Link from "next/link";

// Two arms closing around a small square: a task held, a person held.
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--color-pen)" />
      <path d="M9 21c-2.5-4-1-10 4-11.5" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M23 21c2.5-4 1-10-4-11.5" stroke="var(--color-stabilo)" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <rect x="13" y="14" width="6" height="6" rx="1.6" fill="#fff" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="Rangkul, ke halaman utama">
      <LogoMark />
      <span className="font-display text-[1.35rem] font-bold tracking-tight">Rangkul</span>
    </Link>
  );
}
