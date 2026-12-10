"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./HeroBanner.module.css";


const d = (v: string) => ({ "--d": v }) as React.CSSProperties;

export default function HeroBanner({ lang, t }: { lang: string; t: Record<string, string> }) {
  const STATS = [
    { to: 500, suf: "+", label: t.bnProducts },
    { to: 1200, suf: "+", label: t.bnClients },
    { to: 10, suf: t.bnYrs, label: t.bnExp },
  ];
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const statRefs = useRef<(HTMLElement | null)[]>([]);
  const [imgFailed, setImgFailed] = useState(false);

  /* 1) Particle network */
  useEffect(() => {
    const hero = heroRef.current;
    const c = canvasRef.current;
    const ctx = c?.getContext("2d");
    if (!hero || !c || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -999, y: -999 };
    type P = { x: number; y: number; vx: number; vy: number; r: number };
    let w = 0;
    let h = 0;
    let pts: P[] = [];
    let raf = 0;
    let visible = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const size = () => {
      w = hero.clientWidth;
      h = hero.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((w * h) / 18000);
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 0.6,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = "rgba(150,190,255,.7)";
        ctx.fill();
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i];
          const b = pts[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 120) {
            ctx.strokeStyle = `rgba(120,170,255,${0.22 * (1 - dist / 120)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        const m = Math.hypot(pts[i].x - mouse.x, pts[i].y - mouse.y);
        if (m < 170) {
          ctx.strokeStyle = `rgba(167,200,255,${0.5 * (1 - m / 170)})`;
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(draw);
    };

    const start = () => {
      if (!raf && !reduce) raf = requestAnimationFrame(draw);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const onMove = (e: MouseEvent) => {
      const r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -999;
    };

    size();
    window.addEventListener("resize", size);
    hero.addEventListener("mousemove", onMove);
    hero.addEventListener("mouseleave", onLeave);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(hero);
    if (visible) start();

    return () => {
      stop();
      io.disconnect();
      window.removeEventListener("resize", size);
      hero.removeEventListener("mousemove", onMove);
      hero.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  /* 2) 3D tilt (direct style updates, no state) */
  useEffect(() => {
    const v = visualRef.current;
    const s = stageRef.current;
    if (!v || !s) return;
    const onMove = (e: MouseEvent) => {
      const r = v.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      s.style.transform = `rotateY(${px * 16}deg) rotateX(${-py * 16}deg)`;
    };
    const onLeave = () => {
      s.style.transform = "rotateY(0) rotateX(0)";
    };
    v.addEventListener("mousemove", onMove);
    v.addEventListener("mouseleave", onLeave);
    return () => {
      v.removeEventListener("mousemove", onMove);
      v.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  /* 3) Count-up numbers */
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now() + 1400;
    const dur = 1800;
    const tick = (t: number) => {
      const k = Math.min(Math.max((t - t0) / dur, 0), 1);
      const e = 1 - Math.pow(1 - k, 3);
      STATS.forEach((s, i) => {
        const el = statRefs.current[i];
        if (el) el.textContent = Math.round(s.to * e).toLocaleString("en-US") + (k > 0 ? s.suf : "");
      });
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.bnYrs]);

  return (
    <section className={styles.hero} ref={heroRef}>
      <div className={`${styles.blob} ${styles.b1}`} />
      <div className={`${styles.blob} ${styles.b2}`} />
      <canvas className={styles.net} ref={canvasRef} aria-hidden="true" />

      <div className={styles.wrap}>
        <div>
          <span className={`${styles.eyebrow} ${styles.in}`}>
            <i />
            {t.bnEyebrow}
          </span>
          <h1>
            <span className={styles.w} style={d(".15s")}>{t.bnW1}</span>{" "}
            <span className={styles.w} style={d(".28s")}>{t.bnW2}</span>{" "}
            <span className={styles.w} style={d(".4s")}>{t.bnW3}</span>
            <br />
            <span className={styles.grad} style={d(".55s")}>
              {t.bnGrad}
              <span className={styles.uline} />
            </span>
          </h1>
          <p className={`${styles.lead} ${styles.in}`} style={d(".9s")}>
            {t.bnLeadPre} <b>{t.bnLeadBold}</b> {t.bnLeadPost}
          </p>

          <div className={`${styles.btns} ${styles.in}`} style={d("1.05s")}>
            <Link className={`${styles.btn} ${styles.primary}`} href={`/${lang}/shop`}>
              {t.bnExplore}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <Link className={`${styles.btn} ${styles.ghost}`} href={`/${lang}/contact`}>
              <span className={styles.play}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="#cfe2ff">
                  <path d="M6 4l14 8-14 8z" />
                </svg>
              </span>
              {t.bnTalk}
            </Link>
          </div>

          <div className={`${styles.stats} ${styles.in}`} style={d("1.2s")}>
            {STATS.map((s, i) => (
              <div className={styles.stat} key={s.label}>
                <b>
                  <em ref={(el) => { statRefs.current[i] = el; }}>0</em>
                </b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`${styles.visual} ${styles.in}`} style={d(".4s")} ref={visualRef}>
          <div className={styles.stage} ref={stageRef}>
            <div className={styles.glow} />
            <div className={`${styles.ring} ${styles.r2}`} />
            <div className={`${styles.ring} ${styles.r1}`} />
            <div className={`${styles.ring} ${styles.r3}`} />

            <div className={styles.core}>
              {!imgFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/brain.png" alt="" width={250} height={250} onError={() => setImgFailed(true)} />
              ) : (
                <svg className={styles.fallback} viewBox="0 0 200 200">
                  <defs>
                    <radialGradient id="heroBrainG" cx="50%" cy="50%">
                      <stop offset="0" stopColor="#9cc4ff" />
                      <stop offset="1" stopColor="#1d4ed8" />
                    </radialGradient>
                  </defs>
                  <circle cx="100" cy="100" r="70" fill="url(#heroBrainG)" opacity=".25" stroke="#7cb0ff" strokeWidth="1.5" />
                  <g stroke="#9cc4ff" strokeWidth="1.2" opacity=".8">
                    <path d="M100 60L65 90M100 60L140 85M65 90L75 135M140 85L128 135M75 135L128 135M100 60L100 105M100 105L75 135M100 105L128 135M65 90L100 105M140 85L100 105" />
                  </g>
                  <g fill="#dbeafe">
                    <circle cx="100" cy="60" r="5" />
                    <circle cx="65" cy="90" r="5" />
                    <circle cx="140" cy="85" r="5" />
                    <circle cx="75" cy="135" r="5" />
                    <circle cx="128" cy="135" r="5" />
                    <circle cx="100" cy="105" r="7" />
                  </g>
                </svg>
              )}
            </div>

            <div className={styles.orbit}>
              <div className={styles.chip}><span><svg viewBox="0 0 24 24"><path d="M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z" /></svg></span></div>
              <div className={styles.chip}><span><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M2 20h20" /></svg></span></div>
              <div className={styles.chip}><span><svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></svg></span></div>
              <div className={styles.chip}><span><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></svg></span></div>
              <div className={styles.chip}><span><svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="7" rx="1.5" /><rect x="4" y="14" width="16" height="7" rx="1.5" /><path d="M8 6.5h.01M8 17.5h.01" /></svg></span></div>
              <div className={styles.chip}><span><svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg></span></div>
            </div>

            <div className={`${styles.card} ${styles.c1}`}>
              <div style={{ "--fd": "0s" } as React.CSSProperties}>
                <span className={styles.ic}><svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg></span>
                <span><strong>{t.bnSecure}</strong><small>{t.bnSecureSub}</small></span>
              </div>
            </div>

            <div className={`${styles.card} ${styles.c2}`}>
              <div style={{ "--fd": "1s" } as React.CSSProperties}>
                <span className={styles.bars}><i /><i /><i /><i /></span>
                <span><strong>{t.bnUptime}</strong><small>{t.bnUptimeSub}</small></span>
              </div>
            </div>

            <div className={`${styles.card} ${styles.c3}`}>
              <div style={{ "--fd": "2s" } as React.CSSProperties}>
                <span className={styles.ic}><svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.5 1.5 0 1 0 0-.01M17 19a1.5 1.5 0 1 0 0-.01" /></svg></span>
                <span><strong>{t.bnDelivery}</strong><small>{t.bnDeliverySub}</small></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
