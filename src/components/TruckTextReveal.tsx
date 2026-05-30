import React from "react";
import { motion, useReducedMotion } from "motion/react";

interface TruckTextRevealProps {
  text: string;
  eyebrow?: string;
  subtitle?: string;
}

const DURATION = 3.6;
const REPEAT_DELAY = 2.4;

// Timeline única — todos os elementos usam exatamente isso
const T = {
  duration: DURATION,
  repeat: Infinity,
  repeatDelay: REPEAT_DELAY,
  ease: "linear",
} as const;

// O caminhão vai de -18vw a 115vw em DURATION segundos.
// Para sincronizar clip-path com a posição real do caminhão precisamos mapear:
//   t=0      → caminhão em -18vw  (fora da esquerda)
//   t=0.08   → caminhão entra na viewport (x≈0)
//   t=0.82   → caminhão sai da viewport (x≈100vw)
//   t=1      → caminhão em 115vw (fora da direita)
//
// O eraser e o reveal de texto usam a mesma faixa 0.08–0.82.
// O reveal do texto começa logo DEPOIS do caminhão (pequeno offset positivo).
// O eraser fica na FRENTE do caminhão (pequeno offset negativo no clip).

const PARTICLES: Array<{ ox: number; oy: number; size: number; delay: number }> = [
  { ox: -14, oy: -8,  size: 3.5, delay: 0.00 },
  { ox: -36, oy:  5,  size: 2.5, delay: 0.14 },
  { ox: -60, oy: -3,  size: 4.0, delay: 0.27 },
  { ox: -84, oy: 12,  size: 2.5, delay: 0.40 },
  { ox: -110,oy: -6,  size: 3.0, delay: 0.54 },
  { ox: -138,oy:  3,  size: 2.0, delay: 0.68 },
];

export const TruckTextReveal: React.FC<TruckTextRevealProps> = ({ text, eyebrow, subtitle }) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden border-b border-[#14211b] bg-[#050706]">

      {/* ── Fundo verde — varre da esquerda junto com o caminhão ── */}
      {!shouldReduceMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#071a0e]"
          animate={{
            clipPath: [
              "inset(0 100% 0 0%)",  // t=0.08 — começa quando caminhão entra
              "inset(0 0%   0 0%)",  // t=0.82 — completo quando caminhão sai
              "inset(0 0%   0 0%)",  // t=1    — mantém até repeatDelay acabar
            ],
          }}
          transition={{ ...T, times: [0.08, 0.82, 1] }}
        >
          <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.1)_1px,transparent_1px)] [background-size:40px_40px]" />
        </motion.div>
      )}

      {/* Glow radial fixo */}
      <div className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(circle_at_14%_50%,rgba(34,197,94,0.08),transparent_30%)]" />

      {/* ── Conteúdo centralizado ── */}
      <div className="relative z-10 flex min-h-[72px] flex-col items-center justify-center px-4 py-4 md:min-h-[88px] md:py-5">

        {(eyebrow || subtitle) && (
          <div className="mb-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5">
            {eyebrow && (
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#22c55e] md:text-[11px]">
                {eyebrow}
              </span>
            )}
            {eyebrow && subtitle && <span className="text-[10px] text-white/20">·</span>}
            {subtitle && (
              <span className="text-[10px] font-medium tracking-wide text-white/45 md:text-[11px]">
                {subtitle}
              </span>
            )}
          </div>
        )}

        {/* ── Título ── */}
        <div className="relative inline-block">
          {/* Camada base branca */}
          <h2
            className="relative z-10 text-2xl font-extrabold leading-none tracking-[-0.04em] text-white md:text-4xl"
            aria-label={text}
          >
            {text}
          </h2>

          {!shouldReduceMotion && (
            <>
              {/*
                Reveal verde — clip abre da esquerda para a direita.
                Começa ligeiramente DEPOIS do caminhão (times[0] = 0.10)
                para o verde aparecer imediatamente atrás dele, não na frente.
              */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20"
                animate={{
                  clipPath: [
                    "inset(0 100% 0 0)",   // t=0.10 — nada visível ainda
                    "inset(0 0%   0 0)",   // t=0.82 — tudo verde
                    "inset(0 0%   0 0)",   // t=1    — mantém
                  ],
                }}
                transition={{ ...T, times: [0.10, 0.82, 1] }}
              >
                <h2 className="whitespace-nowrap text-2xl font-extrabold leading-none tracking-[-0.04em] text-[#22c55e] [text-shadow:0_0_22px_rgba(34,197,94,.55),0_0_48px_rgba(34,197,94,.2)] md:text-4xl">
                  {text}
                </h2>
              </motion.div>

              {/*
                Eraser — faixa escura que fica EXATAMENTE na frente do caminhão.
                Move de -130% a +140% em linear, mesma timeline.
                Opacity: aparece em t=0.08, some em t=0.82.
              */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-[-4px] z-30 w-16 bg-[linear-gradient(90deg,transparent_0%,#050706_30%,#050706_70%,transparent_100%)] md:w-24"
                animate={{
                  x:       ["-130%", "160%"],
                  opacity: [0, 1, 1, 0],
                }}
                transition={{ ...T, times: [0.08, 0.10, 0.80, 0.82] }}
              />
            </>
          )}
        </div>
      </div>

      {/* ── Caminhão ── */}
      {!shouldReduceMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1/2 z-40 h-16 w-48 -translate-y-1/2 md:h-20 md:w-64"
          animate={{
            x:       ["-18vw", "115vw"],
            opacity: [0, 1, 1, 0],
          }}
          transition={{ ...T, times: [0.06, 0.08, 0.82, 0.84] }}
        >
          {/* Rastro largo */}
          <div className="absolute right-16 top-1/2 h-5 w-44 -translate-y-1/2 bg-[linear-gradient(90deg,transparent,rgba(34,197,94,0.28),rgba(34,197,94,0.05),transparent)] blur-xl md:w-60" />
          {/* Linha fina */}
          <div className="absolute right-[68px] top-1/2 h-px w-40 -translate-y-1/2 bg-[linear-gradient(90deg,transparent,#22c55e_55%,rgba(255,255,255,0.75),transparent)] opacity-80 md:w-56" />

          {/* Partículas */}
          {PARTICLES.map((p, i) => (
            <motion.span
              key={i}
              className="absolute left-24 top-1/2 rounded-full bg-[#d8ffe8] shadow-[0_0_10px_rgba(34,197,94,0.75)]"
              style={{ width: p.size, height: p.size, marginLeft: p.ox, marginTop: p.oy }}
              animate={{
                opacity: [0, 0.9, 0],
                scale:   [0.4, 1.1, 0.2],
                filter:  ["blur(0px)", "blur(0.5px)", "blur(3px)"],
                x:       [0, -26 - i * 4],
                y:       [0, p.oy > 0 ? 7 : -7],
              }}
              transition={{
                duration: 1.0,
                repeat: Infinity,
                repeatDelay: 0.2,
                delay: p.delay,
                ease: "easeOut",
              }}
            />
          ))}

          {/* SVG caminhão */}
          <svg
            viewBox="0 0 188 76"
            className="absolute right-0 top-1/2 h-14 w-40 -translate-y-1/2 drop-shadow-[0_0_16px_rgba(255,255,255,0.18)] md:h-18 md:w-48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M22 45H108V20H30C25.4 20 22 23.4 22 28V45Z" stroke="white" strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M108 28H134L154 45H108V28Z"                 stroke="white" strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M30 45H160"                                  stroke="white" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M120 34H133L142 42H120V34Z"                 stroke="white" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M36 20V12H78V20"                            stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="78" y1="20" x2="78" y2="45"               stroke="white" strokeWidth="1.4" strokeDasharray="3 3" opacity="0.45" />
            <circle cx="52"  cy="53" r="9.5" stroke="white" strokeWidth="2.8" />
            <circle cx="52"  cy="53" r="2.5" fill="#22c55e" />
            <circle cx="132" cy="53" r="9.5" stroke="white" strokeWidth="2.8" />
            <circle cx="132" cy="53" r="2.5" fill="#22c55e" />
            <path d="M12 34H2M15 25H6M16 54H4" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
            <circle cx="160" cy="38" r="3"   fill="#22c55e" opacity="0.9" />
            <circle cx="160" cy="38" r="6"   stroke="#22c55e" strokeWidth="1" opacity="0.3" />
          </svg>
        </motion.div>
      )}

      {shouldReduceMotion && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent,rgba(34,197,94,.8),transparent)]" />
      )}
    </section>
  );
};
