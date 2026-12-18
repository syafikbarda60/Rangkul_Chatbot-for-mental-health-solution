import Link from "next/link";
import { useId } from "react";

// Two arms held round someone who lifts theirs, under a warm arc: someone held, a day looked after.
// The mark from public/landing/brand/logo-mark.svg (also the favicon and app icons). Each copy names its own
// gradients: a gradient another, hidden copy defines would not paint here.
export function LogoMark({ size = 32 }: { size?: number }) {
  const id = useId();
  const [arm, body, sun] = ["arm", "body", "sun"].map((k) => `${id}${k}`);
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={arm} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d5cf5" /><stop offset="1" stopColor="#3346d3" /></linearGradient>
        <linearGradient id={body} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#18c79b" /><stop offset="1" stopColor="#19a2ad" /></linearGradient>
        <linearGradient id={sun} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffcb3d" /><stop offset="1" stopColor="#ffad0d" /></linearGradient>
      </defs>
      <path d="M18.8 16.6A22 22 0 0 0 19.6 49.4M45.2 16.6A22 22 0 0 1 44.4 49.4" fill="none" stroke={`url(#${arm})`} strokeWidth="8" strokeLinecap="round" />
      <path d="M23.6 11.6Q32 6.6 40.4 11.6" fill="none" stroke={`url(#${sun})`} strokeWidth="4.6" strokeLinecap="round" />
      <path d="M19.3 31.4C19.3 39.6 24.6 43.2 32 43.2S44.7 39.6 44.7 31.4" fill="none" stroke={`url(#${body})`} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M24.6 41.2C27 43.6 26.9 50 21.7 54.2Q32 57.4 42.3 54.2C37.1 50 37 43.6 39.4 41.2Z" fill={`url(#${body})`} />
      <circle cx="32" cy="32.4" r="7" fill={`url(#${arm})`} />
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
