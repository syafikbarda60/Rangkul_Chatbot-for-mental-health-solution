// Rangkul's signature: the week as seven columns, each task stacked as a block on its deadline day.
export interface ChartDay { key: string; label: string; date: string; today: boolean; items: { title: string; color: string }[] }

const PILE = 3; // three or more deadlines on one day reads as "padat"

export function WeekChart({ days, compact = false }: { days: ChartDay[]; compact?: boolean }) {
  const rows = Math.max(4, ...days.map((d) => d.items.length));
  const block = compact ? 22 : 30;
  return (
    <div role="img" aria-label={days.map((d) => `${d.label} ${d.date}: ${d.items.length} tugas`).join(", ")} className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
      {days.map((d, i) => {
        const heavy = d.items.length >= PILE;
        return (
          <div key={d.key} className="neu-inset-sm flex flex-col rounded-2xl px-1 pb-2 pt-2 sm:px-1.5">
            <div className="flex flex-col-reverse gap-1" style={{ height: rows * (block + 4) }}>
              {d.items.map((it, j) => (
                <div
                  key={j}
                  title={it.title}
                  className="bar-rise rounded-lg shadow-[2px_2px_5px_var(--neu-lo),-1px_-1px_3px_var(--neu-hi)]"
                  style={{ height: block, background: it.color, animationDelay: `${i * 60 + j * 90}ms` }}
                />
              ))}
            </div>
            <div className="mt-2 text-center leading-tight">
              <div className={`mx-auto w-fit rounded-md px-1.5 text-xs font-medium capitalize sm:text-sm ${heavy ? "text-redink" : ""} ${d.today ? "bg-stabilo" : ""}`}>{d.label}</div>
              <div className="text-[0.7rem] text-ink-soft sm:text-xs">{d.date}</div>
              {heavy && <div className="mt-0.5 text-[0.65rem] font-medium text-redink sm:text-xs">padat</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
