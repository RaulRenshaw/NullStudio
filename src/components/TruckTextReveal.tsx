import React, { useEffect, useRef, useCallback } from "react";
import { useReducedMotion } from "motion/react";

interface Segment {
  text: string;
  type: "eyebrow" | "dot" | "main" | "brand";
}

const DEFAULT_SEGMENTS: Segment[] = [
  { text: "Entrega nacional", type: "eyebrow" },
  { text: "•", type: "dot" },
  { text: "Checkout seguro", type: "eyebrow" },
  { text: "•", type: "dot" },
  { text: "Garantia oficial", type: "main" },
  { text: "VOID", type: "brand" },
];

interface TruckTextRevealProps {
  subtitle?: string;
  eyebrow?: string;
  text?: string;
}

const DURATION = 4800;
const PAUSE = 3100;
const TOTAL = DURATION + PAUSE;

const T_START = 0.05;
const T_VISIBLE = 0.1;
const T_DONE = 0.76;
const T_FADE = 0.8;

const PARTICLE_DATA = [
  { ox: -18, oy: -12, drift: -34, delay: 0.05 },
  { ox: -42, oy: 6, drift: -44, delay: 0.2 },
  { ox: -68, oy: -2, drift: -52, delay: 0.36 },
  { ox: -96, oy: 13, drift: -60, delay: 0.54 },
  { ox: -126, oy: -8, drift: -70, delay: 0.72 },
  { ox: -158, oy: 3, drift: -80, delay: 0.9 },
];

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export const TruckTextReveal: React.FC<TruckTextRevealProps> = ({ subtitle, eyebrow, text }) => {
  const shouldReduceMotion = useReducedMotion();
  const segments: Segment[] = React.useMemo(() => {
    if (!subtitle && !text) return DEFAULT_SEGMENTS;

    const subtitleParts = String(subtitle || "")
      .split("·")
      .map((part) => part.trim())
      .filter(Boolean);

    const base: Segment[] = [];
    subtitleParts.forEach((part, index) => {
      base.push({ text: part, type: "eyebrow" });
      if (index < subtitleParts.length - 1) base.push({ text: "•", type: "dot" });
    });

    if (text?.trim()) {
      const words = text.trim().split(/\s+/);
      const brand = words.pop() || "";
      const main = words.join(" ");
      if (main) base.push({ text: main, type: "main" });
      if (brand) base.push({ text: brand, type: "brand" });
    }

    return base.length ? base : DEFAULT_SEGMENTS;
  }, [subtitle, text]);

  const sceneRef = useRef<HTMLDivElement>(null);
  const truckRef = useRef<HTMLDivElement>(null);
  const truckSvgRef = useRef<SVGSVGElement>(null);
  const ws1Ref = useRef<SVGGElement>(null);
  const ws2Ref = useRef<SVGGElement>(null);
  const beaconCoreRef = useRef<SVGCircleElement>(null);
  const beaconRingRef = useRef<SVGCircleElement>(null);
  const exhaustRef = useRef<SVGPathElement>(null);
  const truckBodyRef = useRef<SVGGElement>(null);
  const particleRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const segRefs = useRef<(HTMLDivElement | null)[]>([]);
  const greenRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const rafRef = useRef<number>(0);
  const startTimeRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const wheelAngleRef = useRef(0);
  const particleStartRef = useRef<number | null>(null);
  const cachedSegRectsRef = useRef<{ left: number; right: number }[] | null>(null);

  const updateSegRects = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const sceneRect = scene.getBoundingClientRect();
    cachedSegRectsRef.current = segRefs.current.map((seg) => {
      if (!seg) return { left: 0, right: 0 };
      const r = seg.getBoundingClientRect();
      return { left: r.left - sceneRect.left, right: r.right - sceneRect.left };
    });
  }, []);

  useEffect(() => {
    if (shouldReduceMotion) return;

    setTimeout(updateSegRects, 100);
    window.addEventListener("resize", updateSegRects);
    return () => window.removeEventListener("resize", updateSegRects);
  }, [shouldReduceMotion, updateSegRects]);

  useEffect(() => {
    if (shouldReduceMotion) return;

    function animateParticles(now: number) {
      if (!particleStartRef.current) particleStartRef.current = now;
      const t = (now - particleStartRef.current) / 1150;
      PARTICLE_DATA.forEach((p, i) => {
        const el = particleRefs.current[i];
        if (!el) return;
        const local = ((t + (1 - p.delay)) % 1 + 1) % 1;
        const fade =
          local < 0.4
            ? local / 0.4
            : local < 0.7
            ? 0.86
            : 0.86 * (1 - (local - 0.7) / 0.3);
        const opacity = Math.max(0, fade) * 0.86;
        const scale =
          local < 0.4
            ? lerp(0.35, 1.15, local / 0.4)
            : lerp(1.15, 0.25, (local - 0.4) / 0.6);
        const dx = p.drift * local;
        const dy = (p.oy > 0 ? 8 : -8) * local;
        el.style.opacity = String(opacity);
        el.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
      });
    }

    function frame(now: number) {
      if (!startTimeRef.current) startTimeRef.current = now;
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const dt = now - lastTimeRef.current;
      lastTimeRef.current = now;

      let elapsed = now - startTimeRef.current;
      if (elapsed >= TOTAL) {
        startTimeRef.current = now;
        elapsed = 0;
        updateSegRects();
      }

      const inRun = elapsed < DURATION;
      const progress = inRun ? elapsed / DURATION : 1;

      // Truck opacity
      let truckOpacity = 0;
      if (progress >= T_START && progress < T_VISIBLE) {
        truckOpacity = (progress - T_START) / (T_VISIBLE - T_START);
      } else if (progress >= T_VISIBLE && progress < T_DONE) {
        truckOpacity = 1;
      } else if (progress >= T_DONE && progress < T_FADE) {
        truckOpacity = 1 - (progress - T_DONE) / (T_FADE - T_DONE);
      }

      const eased = easeInOutCubic(
        Math.min(Math.max((progress - T_START) / (T_FADE - T_START), 0), 1)
      );
      const truckXvw = lerp(-22, 112, eased);
      const sceneW = sceneRef.current?.offsetWidth ?? 800;
      const truckPx = (truckXvw / 100) * sceneW;

      const truck = truckRef.current;
      if (truck) {
        truck.style.opacity = String(truckOpacity);
        truck.style.transform = `translateX(${truckPx}px) translateY(-50%)`;
      }

      // Per-segment green reveal
      const truckRightEdge = truckPx + 220 - 18;
      const rects = cachedSegRectsRef.current;
      if (rects && truckOpacity > 0) {
        rects.forEach((r, i) => {
          const green = greenRefs.current[i];
          if (!green) return;
          const segW = r.right - r.left;
          if (truckRightEdge <= r.left) {
            green.style.clipPath = "inset(0 100% 0 0)";
            green.style.width = "0%";
          } else if (truckRightEdge >= r.right) {
            green.style.clipPath = "inset(0 0% 0 0)";
            green.style.width = "100%";
          } else {
            const revealed = truckRightEdge - r.left;
            const pct = 100 - (revealed / segW) * 100;
            green.style.clipPath = `inset(0 ${pct.toFixed(2)}% 0 0)`;
            green.style.width = `${(100 - pct).toFixed(2)}%`;
          }
        });
      }

      // Wheel spin
      if (truckOpacity > 0) {
        wheelAngleRef.current = (wheelAngleRef.current + dt * 0.49) % 360;
        if (ws1Ref.current)
          ws1Ref.current.style.transform = `rotate(${wheelAngleRef.current}deg)`;
        if (ws2Ref.current)
          ws2Ref.current.style.transform = `rotate(${wheelAngleRef.current}deg)`;
        animateParticles(now);
      }

      // Beacon pulse
      const pulse = 0.5 + 0.5 * Math.sin(now / 500);
      if (beaconCoreRef.current)
        beaconCoreRef.current.style.opacity = String(0.5 + 0.5 * pulse);
      if (beaconRingRef.current)
        beaconRingRef.current.style.opacity = String(0.1 + 0.3 * pulse);

      // Exhaust flicker
      if (exhaustRef.current)
        exhaustRef.current.style.opacity = String(
          0.4 + 0.6 * (0.5 + 0.5 * Math.sin(now / 380))
        );

      // Truck body pulse
      if (truckBodyRef.current)
        truckBodyRef.current.style.opacity = String(0.85 + 0.15 * pulse);

      // Bob
      if (truckSvgRef.current) {
        const bob =
          Math.sin(now / 410) * 1.4 + Math.sin(now / 230) * 0.6;
        truckSvgRef.current.style.marginTop = `${bob}px`;
      }

      rafRef.current = requestAnimationFrame(frame);
    }

    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [shouldReduceMotion, updateSegRects]);

  return (
    <section
      ref={sceneRef}
      className="relative overflow-hidden border-b border-[#14211b] bg-[#050706]"
      aria-label={[eyebrow, ...segments.map((s) => s.text)].filter(Boolean).join(" ")}
    >
      {/* Radial glow */}
      <div className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(circle_at_14%_50%,rgba(34,197,94,0.06),transparent_30%)]" />
      {/* Bottom accent line */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-px bg-[linear-gradient(90deg,transparent,rgba(34,197,94,.45),transparent)]" />

      {/* Text row */}
      <div className="relative z-10 flex min-h-[80px] md:min-h-[88px] items-center justify-center px-2 sm:px-4 md:px-5 py-4 md:py-5">
        <div className="flex max-w-full flex-col items-center justify-center gap-2 overflow-hidden">
          {eyebrow ? (
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-white/42">{eyebrow}</p>
          ) : null}
          <div className="flex max-w-full items-center justify-center flex-nowrap gap-0 leading-none overflow-hidden">
          {segments.map((seg, i) => {
            const baseClass =
              seg.type === "eyebrow"
                ? "font-mono text-[8px] md:text-[11px] uppercase tracking-[0.08em] md:tracking-[0.2em] text-white/38"
                : seg.type === "dot"
                ? "text-[12px] md:text-[18px] font-normal text-white/18 px-1 md:px-2.5"
                : seg.type === "brand"
                ? "ml-1 md:ml-1.5 text-[14px] md:text-[18px] font-bold tracking-[-0.01em] text-[#22c55e]"
                : "text-[14px] md:text-[18px] font-bold tracking-[-0.01em] text-white/72";

            const greenClass =
              seg.type === "eyebrow"
                ? "font-mono text-[8px] md:text-[11px] uppercase tracking-[0.08em] md:tracking-[0.2em] text-[#22c55e]"
                : seg.type === "dot"
                ? "text-[12px] md:text-[18px] font-normal text-[#22c55e] px-1 md:px-2.5"
                : seg.type === "brand"
                ? "ml-1 md:ml-1.5 text-[14px] md:text-[18px] font-bold tracking-[-0.01em] text-white"
                : "text-[14px] md:text-[18px] font-bold tracking-[-0.01em] text-[#22c55e]";

            return (
              <div
                key={i}
                ref={(el) => { segRefs.current[i] = el; }}
                className="relative inline-block leading-none whitespace-nowrap align-middle"
              >
                <span className={`${baseClass} block leading-none`}>{seg.text}</span>
                {!shouldReduceMotion && (
                  <span
                    ref={(el) => { greenRefs.current[i] = el; }}
                    className={`${greenClass} absolute inset-y-0 left-0 block leading-none overflow-hidden whitespace-nowrap`}
                    style={{ clipPath: "inset(0 100% 0 0)", width: "0%" }}
                    aria-hidden="true"
                  >
                    {seg.text}
                  </span>
                )}
              </div>
            );
          })}
          </div>
        </div>
      </div>

      {/* Truck */}
      {!shouldReduceMotion && (
        <div
          ref={truckRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1/2 z-40"
          style={{
            height: 72,
            width: 220,
            opacity: 0,
            transform: "translateX(-22vw) translateY(-50%)",
          }}
        >
          {/* Trail glow */}
          <div
            className="absolute"
            style={{
              right: 64,
              top: "50%",
              transform: "translateY(-50%)",
              height: 28,
              width: 200,
              borderRadius: "50%",
              background:
                "linear-gradient(90deg, transparent, rgba(34,197,94,0.25), transparent)",
              filter: "blur(14px)",
            }}
          />
          {/* Trail line */}
          <div
            className="absolute"
            style={{
              right: 70,
              top: "50%",
              transform: "translateY(-50%)",
              height: 1,
              width: 176,
              background:
                "linear-gradient(90deg, transparent, #22c55e 48%, rgba(255,255,255,.7), transparent)",
            }}
          />

          {/* Particles */}
          {PARTICLE_DATA.map((p, i) => (
            <span
              key={i}
              ref={(el) => { particleRefs.current[i] = el; }}
              className="absolute rounded-full bg-[#d8ffe8]"
              style={{
                width: [3.5, 2.5, 4, 2.2, 3, 2][i],
                height: [3.5, 2.5, 4, 2.2, 3, 2][i],
                left: 112,
                top: "50%",
                marginLeft: p.ox,
                marginTop: p.oy,
                boxShadow: "0 0 8px rgba(34,197,94,.8)",
                opacity: 0,
              }}
            />
          ))}

          {/* SVG Truck */}
          <svg
            ref={truckSvgRef}
            viewBox="0 0 196 80"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute right-0 top-1/2 -translate-y-1/2"
            style={{ height: 60, width: 172, overflow: "visible" }}
          >
            <defs>
              <filter id="gf" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="2.4" result="blur" />
                <feColorMatrix
                  in="blur"
                  type="matrix"
                  values="0 0 0 0 0.13 0 0 0 0 0.77 0 0 0 0 0.37 0 0 0 .85 0"
                />
                <feMerge>
                  <feMergeNode />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g
              ref={truckBodyRef}
              stroke="white"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M24 46H111V20H32C27.4 20 24 23.4 24 28V46Z" />
              <path d="M111 29H137L158 46H111V29Z" />
              <path d="M31 46H165" />
              <path d="M123 34H136L146 42H123V34Z" />
              <path d="M38 20V12H81V20" />
            </g>
            <path
              d="M82 20V46"
              stroke="white"
              strokeWidth="1.4"
              strokeDasharray="3 4"
              opacity="0.4"
            />

            <path
              ref={exhaustRef}
              d="M12 34H2M16 25H7M17 55H5"
              stroke="#22c55e"
              strokeWidth="2.2"
              strokeLinecap="round"
              filter="url(#gf)"
            />

            {/* Wheel 1 */}
            <g>
              <circle cx="54" cy="54" r="10" stroke="white" strokeWidth="2.8" />
              <g
                ref={ws1Ref}
                style={{ transformBox: "fill-box", transformOrigin: "54px 54px" }}
              >
                <path
                  d="M54 44V64M44 54H64"
                  stroke="white"
                  strokeWidth="1.4"
                  opacity="0.62"
                />
                <path
                  d="M47 47L61 61M61 47L47 61"
                  stroke="white"
                  strokeWidth="1.1"
                  opacity="0.38"
                />
              </g>
              <circle cx="54" cy="54" r="2.7" fill="#22c55e" filter="url(#gf)" />
            </g>

            {/* Wheel 2 */}
            <g>
              <circle cx="136" cy="54" r="10" stroke="white" strokeWidth="2.8" />
              <g
                ref={ws2Ref}
                style={{ transformBox: "fill-box", transformOrigin: "136px 54px" }}
              >
                <path
                  d="M136 44V64M126 54H146"
                  stroke="white"
                  strokeWidth="1.4"
                  opacity="0.62"
                />
                <path
                  d="M129 47L143 61M143 47L129 61"
                  stroke="white"
                  strokeWidth="1.1"
                  opacity="0.38"
                />
              </g>
              <circle cx="136" cy="54" r="2.7" fill="#22c55e" filter="url(#gf)" />
            </g>

            <circle
              ref={beaconCoreRef}
              cx="166"
              cy="39"
              r="3"
              fill="#22c55e"
              filter="url(#gf)"
            />
            <circle
              ref={beaconRingRef}
              cx="166"
              cy="39"
              r="7"
              stroke="#22c55e"
              strokeWidth="1"
              opacity="0.28"
            />
          </svg>
        </div>
      )}

      {/* Reduced motion fallback */}
      {shouldReduceMotion && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent,rgba(34,197,94,.8),transparent)]" />
      )}
    </section>
  );
};


