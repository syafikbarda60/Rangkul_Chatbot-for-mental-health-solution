"use client";
// A 12-second Remotion loop of the core flow, cut like a motion-graphics piece: a kinetic title,
// a circle wipe into the UI, trim-path strokes, a pulse ring on the heavy day, blocks that travel on
// arcs with motion blur, and a logo lockup. Rendered live in the page by @remotion/player.
import { Player, type PlayerRef } from "@remotion/player";
import { useEffect, useRef, useState } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";

const FPS = 30;
const DURATION = 360;
const W = 1200, H = 720;

const INK = "#1b2333", SOFT = "#485063", PEN = "#3346d3", RED = "#b93a27", STONE = "#e9e5de";
const raised = "7px 7px 16px #c6bfb3, -7px -7px 16px #ffffff";
const raisedSm = "3px 3px 7px #c6bfb3, -3px -3px 7px #ffffff";
const inset = "inset 4px 4px 9px #c6bfb3, inset -4px -4px 9px #ffffff";

// The two curves After Effects users reach for: a soft ease-out for arrivals, ease-in-out for travel.
const OUT = Easing.bezier(0.22, 1, 0.36, 1);
const TRAVEL = Easing.bezier(0.65, 0, 0.35, 1);

const ANNOUNCEMENT = "Basis Data: ERD sistem perpustakaan, kumpul Kamis 23.59. Statistika: laporan uji-t, Kamis. Pemrograman Web: landing page, Kamis.";
const TASKS = [
  { t: "ERD sistem perpustakaan", c: "Basis Data", col: PEN, to: 0 },
  { t: "Laporan praktikum uji-t", c: "Statistika", col: "#1f6e4c", to: 1 },
  { t: "Landing page responsif", c: "Pemrograman Web", col: "#b0548a", to: 2 },
];
const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum"];
const THU = 3;

/** frame -> 0..1 between two keyframes on a curve, clamped like a held keyframe. */
const key = (f: number, a: number, b: number, ease = OUT) => interpolate(f, [a, b], [0, 1], { easing: ease, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
/** Velocity-based blur, the cheap stand-in for AE's motion blur switch. */
const blur = (p: number, max = 6) => `blur(${(Math.sin(p * Math.PI) * max).toFixed(2)}px)`;

/** Words rising out of a mask, one after another: AE's "position from below + track matte". */
function MaskedWords({ text, at, f, size, weight = 500, color = INK, stagger = 4 }: { text: string; at: number; f: number; size: number; weight?: number; color?: string; stagger?: number }) {
  return (
    <span style={{ display: "inline-flex", flexWrap: "wrap", gap: `0 ${size * 0.26}px` }}>
      {text.split(" ").map((w, i) => {
        const p = key(f, at + i * stagger, at + i * stagger + 18);
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", padding: `0 ${size * 0.06}px ${size * 0.2}px`, margin: `0 ${-size * 0.06}px ${-size * 0.2}px` }}>
            <span style={{ display: "inline-block", fontSize: size, fontWeight: weight, color, letterSpacing: `${-0.03 + (1 - p) * 0.06}em`, transform: `translateY(${(1 - p) * 110}%)` }}>{w}</span>
          </span>
        );
      })}
    </span>
  );
}

function TitleCard({ f }: { f: number }) {
  const ring = key(f, 0, 30);
  const out = key(f, 44, 60, TRAVEL);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: 1 - out, transform: `scale(${1 + out * 0.06})` }}>
      {/* shape layer: a stroked ring that draws on, then a filled dot that scales from its centre */}
      <svg width={420} height={420} viewBox="0 0 420 420" style={{ position: "absolute" }}>
        <circle cx={210} cy={210} r={180} fill="none" stroke={PEN} strokeOpacity={0.18} strokeWidth={3} strokeDasharray={1131} strokeDashoffset={1131 * (1 - ring)} transform="rotate(-90 210 210)" />
        <circle cx={210} cy={210} r={10 * key(f, 18, 34)} fill="#f5e663" />
      </svg>
      <div style={{ textAlign: "center" }}>
        <MaskedWords text="Tempel. Lihat. Terima." at={6} f={f} size={86} stagger={7} />
        <div style={{ marginTop: 18 }}><MaskedWords text="tiga langkah dari pengumuman ke jadwal" at={24} f={f} size={28} weight={400} color={SOFT} stagger={2} /></div>
      </div>
    </AbsoluteFill>
  );
}

function Ui({ f }: { f: number }) {
  const typed = Math.round(interpolate(f, [62, 118], [0, ANNOUNCEMENT.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const press = (at: number) => interpolate(f, [at, at + 4, at + 10], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const readPress = press(124), acceptPress = press(232);
  const wire = key(f, 128, 150, TRAVEL);         // trim path from the button to the task list
  const pulse = key(f, 176, 206);                 // ring around the heavy day
  const bubble = key(f, 188, 206);
  const travel = (j: number) => key(f, 240 + j * 6, 270 + j * 6, TRAVEL);

  // Column centres inside the week panel (24px padding, 5 columns, 12px gaps).
  const colX = (i: number) => `calc(24px + (100% - 48px - 48px) / 5 * ${i + 0.5} + 12px * ${i})`;
  const BLOCK_W = "calc((100% - 96px) / 5 - 16px)";

  return (
    <AbsoluteFill style={{ padding: 48 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40, height: "100%" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 22, position: "relative" }}>
          <MaskedWords text="Tempel pengumuman" at={58} f={f} size={26} />
          <div style={{ boxShadow: inset, borderRadius: 24, padding: 24, fontSize: 21, lineHeight: 1.5, height: 170, color: SOFT }}>
            {ANNOUNCEMENT.slice(0, typed)}
            {f < 122 && <span style={{ opacity: f % 16 < 8 ? 1 : 0, color: PEN }}>|</span>}
          </div>
          <div style={{ alignSelf: "flex-start", background: PEN, color: "#fff", borderRadius: 999, padding: "14px 28px", fontSize: 20, fontWeight: 500, boxShadow: readPress > 0 ? "inset 3px 3px 7px #2433a3" : raisedSm, transform: `scale(${1 - readPress * 0.05})` }}>
            Ubah jadi task
          </div>
          {/* trim path: a stroke that draws from the button down into the list */}
          <svg width={60} height={70} viewBox="0 0 60 70" style={{ position: "absolute", left: 90, top: 300 }}>
            <path d="M6 2 C6 40, 30 30, 30 66" fill="none" stroke={PEN} strokeWidth={3} strokeLinecap="round" strokeDasharray={80} strokeDashoffset={80 * (1 - wire)} opacity={1 - key(f, 170, 186)} />
          </svg>
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 34 }}>
            {TASKS.map((k, i) => {
              const p = key(f, 146 + i * 7, 170 + i * 7);
              return (
                <div key={k.t} style={{ boxShadow: raisedSm, borderRadius: 20, padding: "15px 20px", display: "flex", alignItems: "center", gap: 14, opacity: p, transform: `translateX(${(1 - p) * -60}px)`, filter: blur(p) }}>
                  <span style={{ background: k.col, color: "#fff", borderRadius: 10, padding: "4px 12px", fontSize: 16, fontWeight: 500 }}>{k.c}</span>
                  <span style={{ fontSize: 20, fontWeight: 500, flex: 1 }}>{k.t}</span>
                  <span style={{ fontSize: 17, color: f > 262 ? SOFT : RED }}>{f > 262 ? DAYS[k.to] + " 19:00" : "Kam"}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <MaskedWords text="Minggu ini" at={64} f={f} size={26} />
          <div style={{ boxShadow: raised, borderRadius: 28, padding: 24, height: 250, position: "relative" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, height: "100%" }}>
              {DAYS.map((d, i) => (
                <div key={d} style={{ boxShadow: inset, borderRadius: 18, padding: 8, display: "flex", flexDirection: "column-reverse" }}>
                  <div style={{ textAlign: "center", fontSize: 17, fontWeight: 500, color: i === THU && f < 270 ? RED : INK }}>{d}</div>
                </div>
              ))}
            </div>
            {/* pulse ring on Thursday: a shape layer scaling out while its stroke fades */}
            <div style={{ position: "absolute", left: colX(THU), top: "50%", width: 120, height: 120, marginLeft: -60, marginTop: -60, borderRadius: "50%", border: `3px solid ${RED}`, opacity: pulse > 0 && pulse < 1 ? 1 - pulse : 0, transform: `scale(${0.4 + pulse * 1.3})` }} />
            {/* the three deadlines: drop onto Thursday, then travel on arcs to the evenings before */}
            {TASKS.map((k, j) => {
              const drop = key(f, 150 + j * 8, 172 + j * 8);
              const t = travel(j);
              const fromBottom = 62 + j * 38, toBottom = 62;
              const x = interpolate(t, [0, 1], [THU, k.to]);
              const bottom = interpolate(t, [0, 1], [fromBottom, toBottom]) + Math.sin(t * Math.PI) * 70 + (1 - drop) * 120;
              return (
                <div key={j} style={{ position: "absolute", left: colX(x), bottom, width: BLOCK_W, height: 30, marginLeft: `calc(${BLOCK_W} / -2)`, borderRadius: 9, background: k.col, opacity: drop, filter: blur(t, 4), boxShadow: "2px 2px 5px #c6bfb3" }} />
              );
            })}
          </div>
          <div style={{ boxShadow: raisedSm, borderRadius: "28px 28px 28px 8px", padding: 22, opacity: bubble, transform: `translateY(${(1 - bubble) * 24}px) scale(${0.94 + bubble * 0.06})`, transformOrigin: "bottom left" }}>
            <MaskedWords text="Kamis ada tiga tenggat sekaligus. Mau aku cicil mulai Senin malam?" at={194} f={f} size={20} weight={400} stagger={1} />
            <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
              <span style={{ background: PEN, color: "#fff", borderRadius: 999, padding: "10px 22px", fontSize: 18, fontWeight: 500, boxShadow: acceptPress > 0 ? "inset 3px 3px 7px #2433a3" : raisedSm, transform: `scale(${1 - acceptPress * 0.06})` }}>
                {f > 240 ? "Masuk ke kalender" : "Terima jadwal"}
              </span>
              <span style={{ boxShadow: raisedSm, borderRadius: 999, padding: "10px 22px", fontSize: 18, fontWeight: 500 }}>Cerita dulu</span>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

function EndCard({ f }: { f: number }) {
  const draw = key(f, 296, 322, TRAVEL);
  const mark = key(f, 290, 306);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 26, flexDirection: "column" }}>
      {/* the mark (components/Logo): the arms draw in, the one held rises, then the head and the arc */}
      <svg width={150} height={150} viewBox="0 0 64 64" style={{ transform: `scale(${0.6 + mark * 0.4}) rotate(${(1 - mark) * -20}deg)`, opacity: mark }}>
        <path d="M18.8 16.6A22 22 0 0 0 19.6 49.4M45.2 16.6A22 22 0 0 1 44.4 49.4" fill="none" stroke={PEN} strokeWidth="8" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
        <g fill="#18b8a0" style={{ transformOrigin: "32px 56px", transform: `scale(${key(f, 306, 320)})` }}>
          <path d="M19.3 31.4C19.3 39.6 24.6 43.2 32 43.2S44.7 39.6 44.7 31.4" fill="none" stroke="#18b8a0" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M24.6 41.2C27 43.6 26.9 50 21.7 54.2Q32 57.4 42.3 54.2C37.1 50 37 43.6 39.4 41.2Z" />
        </g>
        <circle cx="32" cy="32.4" r="7" fill={PEN} style={{ transformOrigin: "32px 32.4px", transform: `scale(${key(f, 312, 326)})` }} />
        <path d="M23.6 11.6Q32 6.6 40.4 11.6" fill="none" stroke="#ffb81f" strokeWidth="4.6" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - key(f, 316, 330)} />
      </svg>
      <MaskedWords text="Rangkul" at={304} f={f} size={72} />
      <span style={{ fontFamily: "var(--font-yellowtail), cursive" }}><MaskedWords text="Plan it. Feel it. Live it." at={314} f={f} size={34} weight={400} color={SOFT} stagger={3} /></span>
    </AbsoluteFill>
  );
}

function Flow() {
  const f = useCurrentFrame();
  // circle wipe in (title -> UI) and out (UI -> end card), like a mask path animating its radius
  const wipeIn = key(f, 44, 70, TRAVEL);
  const wipeOut = key(f, 278, 298, TRAVEL);
  const fadeAll = 1 - key(f, DURATION - 12, DURATION);
  return (
    <AbsoluteFill style={{ background: STONE, fontFamily: "var(--font-rethink), system-ui, sans-serif", color: INK, opacity: fadeAll }}>
      {f < 62 && <TitleCard f={f} />}
      {f >= 40 && f < 300 && (
        <AbsoluteFill style={{ clipPath: `circle(${wipeIn * 75 * (1 - wipeOut)}% at 50% 50%)`, transform: `scale(${1 - wipeOut * 0.08})`, filter: wipeOut > 0 ? `blur(${wipeOut * 4}px)` : undefined }}>
          <Ui f={f} />
        </AbsoluteFill>
      )}
      {f >= 286 && <EndCard f={f} />}
    </AbsoluteFill>
  );
}

export function FlowVideo() {
  const ref = useRef<PlayerRef>(null);
  const box = useRef<HTMLDivElement>(null);
  const [reduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);

  // Plays only while on screen; under reduced motion it rests on a finished frame of the UI.
  useEffect(() => {
    if (reduced || !box.current) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? ref.current?.play() : ref.current?.pause()), { threshold: 0.3 });
    io.observe(box.current);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <div ref={box} role="img" aria-label="Demo: pengumuman ditempel, Rangkul membuat tiga task yang semuanya jatuh di hari Kamis, lalu memindahkan blok belajarnya ke Senin sampai Rabu malam.">
      <Player
        ref={ref}
        component={Flow}
        durationInFrames={DURATION}
        fps={FPS}
        compositionWidth={W}
        compositionHeight={H}
        initialFrame={reduced ? 272 : 0}
        autoPlay={!reduced}
        initiallyMuted // silent demo; unmuted, the player waits for an AudioContext a browser only resumes after a click
        loop
        controls={false}
        clickToPlay={false}
        acknowledgeRemotionLicense
        style={{ width: "100%", aspectRatio: `${W} / ${H}` }}
      />
    </div>
  );
}
