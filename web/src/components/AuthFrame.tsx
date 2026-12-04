import { Logo, LogoMark } from "./Logo";

export function AuthFrame({ title, lead, children, aside }: { title: string; lead: string; children: React.ReactNode; aside: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_0.9fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Logo />
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="text-2xl font-medium sm:text-3xl">{title}</h1>
          <p className="mt-2 text-ink-soft">{lead}</p>
          <div className="neu-raised mt-6 rounded-2xl p-5 sm:p-6">{children}</div>
        </div>
      </div>
      <aside className="neu-inset m-6 hidden flex-col justify-end rounded-3xl p-12 lg:flex">
        <span className="neu-raised mb-auto grid size-20 place-items-center rounded-2xl"><LogoMark size={52} /></span>
        {aside}
      </aside>
    </div>
  );
}

/** Where to go after login: the page the guard bounced from, if it is ours. */
export function nextPath() {
  const p = new URLSearchParams(window.location.search).get("lanjut");
  return p && p.startsWith("/") && !p.startsWith("//") ? p : "/dashboard";
}
