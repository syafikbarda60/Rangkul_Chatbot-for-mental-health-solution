"use client";
import Link from "next/link";
import { useState } from "react";
import { CrisisCard } from "@/components/CrisisCard";
import { btn, Modal, PageHeader, panel } from "@/components/kit";
import { fmtDayLong } from "@/lib/format";
import { INSTRUMENTS, OPTIONS, scoreLevel, type InstrumentCode } from "@/lib/instruments";
import { act, uid, useRangkul } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export default function Asesmen() {
  const { assessments } = useRangkul();
  const [code, setCode] = useState<InstrumentCode | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<{ score: number; risk: boolean } | null>(null);

  const inst = code ? INSTRUMENTS[code] : null;
  const total = inst?.questions.length ?? 0;
  const complete = answers.filter((a) => a !== undefined).length === total;

  function start(c: InstrumentCode) { setCode(c); setAnswers([]); setIndex(0); setResult(null); }
  function submit() {
    if (!code || !inst) return;
    const score = answers.reduce((a, b) => a + b, 0);
    act((s) => s.assessments.unshift({ id: uid(), code, score, level: scoreLevel(code, score).label, createdAt: new Date().toISOString() }));
    setResult({ score, risk: inst.riskItem >= 0 && answers[inst.riskItem] > 0 });
    setConfirming(false);
  }

  if (code && inst && result) {
    const lvl = scoreLevel(code, result.score);
    return (
      <>
        <PageHeader title={inst.name} lead="Hasil ini gambaran kondisimu, bukan diagnosis." />
        <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
          <section className={`${panel} p-6`}>
            <p className="text-ink-soft">Skor {result.score} dari {total * 3}</p>
            <p className="mt-1 font-display text-3xl font-medium">{lvl.label}</p>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-pen" style={{ width: `${(result.score / (total * 3)) * 100}%` }} /></div>
            <p className="mt-4 leading-relaxed">{lvl.note}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/konsultasi" className={btn.primary}>Cari psikolog terdekat</Link>
              <Link href="/curhat" className={btn.ghost}>Ceritakan ke Rangkul</Link>
              <Button onClick={() => setCode(null)} variant="ghost" size="sm">Kembali</Button>
            </div>
          </section>
          {result.risk && <CrisisCard />}
        </div>
      </>
    );
  }

  if (code && inst) {
    const answered = answers[index] !== undefined;
    return (
      <>
        <PageHeader title={inst.name} lead="Jawab sesuai yang kamu alami selama dua minggu terakhir." />
        <section className={`${panel} mx-auto max-w-2xl p-5 sm:p-6`}>
          <div className="flex justify-between text-sm font-medium text-ink-soft"><span>Pertanyaan {index + 1} dari {total}</span><span>{answers.filter((a) => a !== undefined).length} dijawab</span></div>
          <Progress className="mt-3" value={((index + 1) / total) * 100} aria-label="Kemajuan asesmen" />
          <p className="mt-6 text-sm text-ink-soft">Seberapa sering kamu terganggu oleh hal berikut?</p>
          <h2 className="mt-1 text-lg font-medium leading-snug">{inst.questions[index]}</h2>
          <div className="mt-6 space-y-3.5" role="radiogroup" aria-label={inst.questions[index]}>
            {OPTIONS.map((o, v) => (
              <button
                key={o}
                role="radio"
                aria-checked={answers[index] === v}
                onClick={() => { const next = [...answers]; next[index] = v; setAnswers(next); if (index < total - 1) setTimeout(() => setIndex(index + 1), 180); }}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left font-medium transition-[box-shadow,transform,color] duration-150 ${answers[index] === v ? "neu-inset-sm text-pen" : "neu-raised-sm hover:-translate-y-px"}`}
              >
                <span className="neu-inset-sm grid size-5 place-items-center rounded-full">
                  {answers[index] === v && <span className="size-2.5 rounded-full bg-pen" />}
                </span>
                {o}
              </button>
            ))}
          </div>
          <div className="mt-6 flex justify-between gap-2">
            <Button onClick={() => (index === 0 ? setCode(null) : setIndex(index - 1))} variant="outline">{index === 0 ? "Keluar" : "Sebelumnya"}</Button>
            {index < total - 1 ? (
              <Button onClick={() => setIndex(index + 1)} disabled={!answered}>Berikutnya</Button>
            ) : (
              <Button onClick={() => setConfirming(true)} disabled={!complete}>Lihat hasil</Button>
            )}
          </div>
        </section>
        <Modal open={confirming} onClose={() => setConfirming(false)} title="Lihat hasil sekarang?">
          <p className="text-ink-soft">Pastikan jawabanmu sesuai dengan yang kamu alami dua minggu terakhir.</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button onClick={() => setConfirming(false)} variant="outline">Periksa lagi</Button>
            <Button onClick={submit}>Lihat hasil</Button>
          </div>
        </Modal>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Asesmen" lead="Kuesioner singkat untuk memahami kondisimu. Hasilnya bukan diagnosis, dan hanya bisa kamu lihat sendiri." />
      <div className="grid gap-4 md:grid-cols-2">
        {(Object.keys(INSTRUMENTS) as InstrumentCode[]).map((c) => (
          <section key={c} className={`${panel} flex flex-col p-6`}>
            <h2 className="text-lg font-medium">{INSTRUMENTS[c].name}</h2>
            <p className="mt-2 flex-1 text-ink-soft">{INSTRUMENTS[c].about}</p>
            <p className="mt-3 text-sm text-ink-soft">Sekitar {Math.ceil(INSTRUMENTS[c].questions.length / 3)} menit</p>
            <Button onClick={() => start(c)} className="mt-4 self-start">Mulai</Button>
          </section>
        ))}
      </div>
      <section className="mt-6">
        <h2 className="mb-3 text-base font-medium">Riwayat</h2>
        {assessments.length === 0 ? (
          <p className="text-ink-soft">Belum ada asesmen. Hasilmu akan tercatat di sini supaya kamu bisa melihat perubahannya.</p>
        ) : (
          <ul className={`${panel} divide-y divide-line`}>
            {assessments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                <span className="font-semibold">{INSTRUMENTS[a.code].name}</span>
                <span className="text-sm capitalize text-ink-soft">{fmtDayLong(a.createdAt)}</span>
                <span className="rounded-lg bg-pen-wash px-2.5 py-0.5 text-sm font-semibold text-pen">{a.level}, skor {a.score}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
