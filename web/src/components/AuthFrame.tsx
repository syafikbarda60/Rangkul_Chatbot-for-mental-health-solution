import { Logo } from "./Logo";

export function AuthFrame({ title, lead, children, aside }: { title: string; lead: string; children: React.ReactNode; aside: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_0.9fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Logo />
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
          <p className="mt-2 text-ink-soft">{lead}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <aside className="hidden flex-col justify-end bg-pen p-12 text-white lg:flex">{aside}</aside>
    </div>
  );
}

/** Where to go after login: the page the guard bounced from, if it is ours. */
export function nextPath() {
  const p = new URLSearchParams(window.location.search).get("lanjut");
  return p && p.startsWith("/") && !p.startsWith("//") ? p : "/dashboard";
}
