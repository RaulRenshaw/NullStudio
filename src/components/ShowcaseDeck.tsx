// ─────────────────────────────────────────────────────────────────────────────
// ShowcaseDeck — carrossel corrigido
//
// Problema original: `progress` estava no array de deps do useEffect de autoplay.
// Isso fazia o intervalo ser destruído e recriado a cada tick de 40ms, causando
// atualizações em loop que pareciam "piscar" e trocas muito rápidas.
//
// Solução: usar useRef para armazenar o timestamp de início e remover `progress`
// das deps. O progress é calculado via ref, sem causar re-render excessivo.
// ─────────────────────────────────────────────────────────────────────────────

import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { OptimizedImage } from "./OptimizedImage"; // ajuste o path conforme seu projeto

// ── Tipagem ──────────────────────────────────────────────────────────────────
interface ShowcaseItem {
  id: string;
  title: string;
  category: string;
  subtitle: string;
  price: number;
  originalPrice?: number;
  badge?: string;
  image: string;
  video?: string;
  product: any;
}

const AUTOPLAY_MS = 5000; // aumentado para 5s — mais confortável visualmente

// ── Componente ───────────────────────────────────────────────────────────────
export const ShowcaseDeck: React.FC<{
  items: ShowcaseItem[];
  onSelect: (product: any) => void;
  onAdd: (product: any) => void;
}> = ({ items, onSelect, onAdd }) => {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1);
  const [progress, setProgress] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [mobileVideoOpen, setMobileVideoOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const SWIPE_THRESHOLD = 90;

  const total = items.length;
  const current = items[active];
  const prev = items[(active - 1 + total) % total];
  const next = items[(active + 1) % total];

  // ── Autoplay estável ──────────────────────────────────────────────────────
  // Usamos refs para evitar que mudanças de estado reiniciem o intervalo.
  const isPausedRef = useRef(false);
  const startedAtRef = useRef(Date.now());
  const activeRef = useRef(active);
  activeRef.current = active;

  // Sincroniza a pausa sem recriar o intervalo
  useEffect(() => {
    isPausedRef.current = isHovering || isVideoPlaying || mobileVideoOpen;
    if (!isPausedRef.current) {
      // Retoma: reseta o timestamp para que o progresso comece do zero
      startedAtRef.current = Date.now();
      setProgress(0);
    }
  }, [isHovering, isVideoPlaying, mobileVideoOpen]);

  useEffect(() => {
    if (total <= 1) return;

    startedAtRef.current = Date.now();
    setProgress(0);

    const interval = setInterval(() => {
      if (isPausedRef.current) return;

      const elapsed = Date.now() - startedAtRef.current;
      const ratio = Math.min(1, elapsed / AUTOPLAY_MS);

      setProgress(ratio);

      if (ratio >= 1) {
        // Avança slide e reinicia timer
        setDirection(1);
        setActive((v) => (v + 1) % total);
        startedAtRef.current = Date.now();
        setProgress(0);
      }
    }, 50); // 50ms é suficiente para barra de progresso suave, sem sobrecarga

    return () => clearInterval(interval);
  // Recria apenas quando `total` muda (novos items) ou `active` muda manualmente
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, active]);

  // ── Vídeo ─────────────────────────────────────────────────────────────────
  const startVideo = useCallback(async () => {
    if (!current?.video) return;
    setIsHovering(true);
    const video = videoRef.current;
    if (!video) return;
    try {
      video.currentTime = 0;
      await video.play();
      setIsVideoPlaying(true);
    } catch {
      setIsVideoPlaying(false);
      setIsHovering(false);
    }
  }, [current?.video]);

  const stopVideo = useCallback(() => {
    setIsHovering(false);
    const video = videoRef.current;
    if (video) { video.pause(); video.currentTime = 0; }
    setIsVideoPlaying(false);
  }, []);

  // ── Navegação ─────────────────────────────────────────────────────────────
  const goTo = useCallback((index: number) => {
    setDirection(index > activeRef.current ? 1 : -1);
    setActive(index);
    // O useEffect acima detecta a mudança em `active` e reseta o timer
  }, []);

  const nextSlide = useCallback(() => goTo((activeRef.current + 1) % total), [goTo, total]);
  const prevSlide = useCallback(() => goTo((activeRef.current - 1 + total) % total), [goTo, total]);

  if (!current) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 72 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
      className="showcase-area relative z-10 mt-10 overflow-hidden pb-16 md:mt-14 md:pb-20"
    >
      <div className="mx-auto max-w-[1500px] px-4 md:px-8">
        <div className="relative overflow-visible px-1 pb-2 pt-1 md:px-2">

          {/* Setas desktop */}
          <div className="relative mb-5 flex items-center justify-end">
            <div className="hidden items-center gap-2 md:flex">
              <button
                aria-label="Produto anterior"
                onClick={prevSlide}
                className="group flex h-14 w-14 items-center justify-center rounded-full border border-[var(--showcase-border)] bg-[var(--showcase-surface)] transition hover:scale-110 hover:border-[var(--showcase-primary)] hover:bg-[var(--showcase-primary-soft)]"
              >
                <ArrowLeft className="text-[var(--showcase-text-primary)] transition-transform group-hover:-translate-x-1 group-hover:text-[var(--showcase-primary)]" />
              </button>
              <button
                aria-label="Próximo produto"
                onClick={nextSlide}
                className="group flex h-14 w-14 items-center justify-center rounded-full border border-[var(--showcase-border)] bg-[var(--showcase-surface)] transition hover:scale-110 hover:border-[var(--showcase-primary)] hover:bg-[var(--showcase-primary-soft)]"
              >
                <ArrowRight className="text-[var(--showcase-text-primary)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--showcase-primary)]" />
              </button>
            </div>
          </div>

          {/* Cards: prev | main | next */}
          <div className="relative grid grid-cols-1 items-center gap-2 md:grid-cols-[14%_1fr_14%] md:gap-4">
            {/* Side: prev */}
            <button
              type="button"
              onClick={prevSlide}
              className="showcase-side-card group hidden h-[420px] -rotate-1 overflow-hidden rounded-2xl border border-[var(--showcase-border)] bg-[var(--showcase-surface-secondary)] shadow-[var(--showcase-shadow-sm)] transition md:block"
            >
              <OptimizedImage src={prev.image} alt={prev.title} className="h-full w-full transition duration-500 group-hover:scale-105" objectFit="cover" />
            </button>

            {/* Main card */}
            <AnimatePresence mode="wait">
              <motion.article
                key={current.id}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: direction > 0 ? 56 : -56, scale: 0.97 }}
                animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: direction > 0 ? -56 : 56, scale: 0.97 }}
                transition={{ type: "spring", stiffness: 280, damping: 28, mass: 0.85 }}
                className="showcase-card relative overflow-hidden rounded-[24px] shadow-[0_24px_56px_rgba(0,0,0,0.28),0_0_0_1px_rgba(26,83,53,0.2)]"
                onMouseEnter={startVideo}
                onMouseLeave={stopVideo}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.28}
                dragMomentum={false}
                whileDrag={{ scale: 0.985 }}
                onDragStart={() => setIsHovering(true)}
                onDragEnd={(_, info) => {
                  setIsHovering(false);
                  if (info.offset.x <= -SWIPE_THRESHOLD) { nextSlide(); return; }
                  if (info.offset.x >= SWIPE_THRESHOLD) { prevSlide(); return; }
                }}
                style={{ touchAction: "pan-y" }}
              >
                <div className="grid h-full grid-cols-1 md:grid-cols-[56%_44%]">
                  {/* Imagem / vídeo */}
                  <button
                    type="button"
                    onClick={() => onSelect(current.product)}
                    className="relative h-[220px] w-full cursor-pointer text-left md:h-full"
                    aria-label={`Abrir produto ${current.title}`}
                  >
                    <OptimizedImage
                      src={current.image}
                      alt={current.title}
                      className={`h-full w-full transition-opacity duration-500 ${isVideoPlaying ? "opacity-0" : "opacity-100"}`}
                      objectFit="cover"
                    />
                    {current.video && (
                      <video
                        ref={videoRef}
                        src={current.video}
                        poster={current.image}
                        muted loop playsInline preload="metadata"
                        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${isVideoPlaying ? "opacity-100" : "opacity-0"}`}
                      />
                    )}
                    {isVideoPlaying && (
                      <span className="absolute left-3 top-3 rounded bg-[var(--showcase-primary)]/90 px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-white">Reproduzindo demo</span>
                    )}
                    {current.badge && (
                      <span className="absolute bottom-3 left-3 rounded bg-[var(--showcase-danger)] px-2 py-1 text-[10px] font-bold text-white">{current.badge}</span>
                    )}
                  </button>

                  {/* Info */}
                  <div className="relative flex flex-col justify-between bg-[linear-gradient(180deg,var(--showcase-surface),var(--showcase-surface-secondary))] p-4 md:p-7">
                    <motion.div
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.32, delay: 0.12 }}
                    >
                      <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[var(--showcase-primary)]">
                        VOID DROP / {String(active + 1).padStart(2, "0")}
                      </p>
                      <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-[var(--showcase-text-secondary)]">{current.category}</p>
                      <h3 className="mt-3 text-2xl font-extrabold text-[var(--showcase-text-primary)] md:text-3xl">{current.title}</h3>
                      <p className="mt-2 text-sm text-[var(--showcase-text-secondary)]">{current.subtitle}</p>
                    </motion.div>

                    <motion.div
                      className="mt-4 md:mt-5"
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.2 }}
                    >
                      <div className="mb-4 flex items-end gap-2">
                        {current.originalPrice && (
                          <span className="text-sm text-[var(--showcase-text-muted)] line-through">
                            R${current.originalPrice.toFixed(2).replace(".", ",")}
                          </span>
                        )}
                        <span className="showcase-price">R${current.price.toFixed(2).replace(".", ",")}</span>
                      </div>
                      <p className="showcase-installments mb-4">ou 12x de R${(current.price / 12).toFixed(2).replace(".", ",")}</p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => onSelect(current.product)}
                          className="rounded-lg border border-[var(--showcase-border)] px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--showcase-text-primary)] hover:border-[var(--showcase-primary)] hover:text-[var(--showcase-primary)] md:px-4 md:text-xs"
                        >
                          Ver detalhes
                        </button>
                        <button
                          onClick={() => onAdd(current.product)}
                          className="showcase-cta-primary rounded-lg px-3 py-2 text-[11px] font-bold uppercase tracking-wider md:px-4 md:text-xs"
                        >
                          Comprar agora
                        </button>
                        {current.video && (
                          <button
                            type="button"
                            className="col-span-2 rounded-lg border border-[var(--showcase-primary)]/45 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--showcase-primary)] md:hidden"
                            onClick={async () => {
                              setMobileVideoOpen((open) => !open);
                              const video = videoRef.current;
                              if (!video) return;
                              if (!mobileVideoOpen) {
                                try { video.currentTime = 0; await video.play(); setIsVideoPlaying(true); }
                                catch { setIsVideoPlaying(false); }
                              } else {
                                video.pause(); video.currentTime = 0; setIsVideoPlaying(false);
                              }
                            }}
                          >
                            {mobileVideoOpen ? "Pausar demo" : "Assistir demo"}
                          </button>
                        )}
                      </div>
                    </motion.div>
                  </div>
                </div>
              </motion.article>
            </AnimatePresence>

            {/* Side: next */}
            <button
              type="button"
              onClick={nextSlide}
              className="showcase-side-card group hidden h-[420px] rotate-1 overflow-hidden rounded-2xl border border-[var(--showcase-border)] bg-[var(--showcase-surface-secondary)] shadow-[var(--showcase-shadow-sm)] transition md:block"
            >
              <OptimizedImage src={next.image} alt={next.title} className="h-full w-full transition duration-500 group-hover:scale-105" objectFit="cover" />
            </button>
          </div>

          {/* Barra de progresso / dots */}
          <div className="mt-6 flex w-full justify-center">
            <div className="inline-flex items-center gap-3 rounded-full border border-[var(--showcase-border)] bg-[var(--showcase-surface)] px-4 py-2 shadow-[var(--showcase-shadow-sm)]">
              {items.map((item, index) => (
                <button
                  key={item.id}
                  aria-label={`Ir para produto ${index + 1}`}
                  onClick={() => goTo(index)}
                  className="flex items-center gap-2"
                >
                  <span className={`text-[11px] font-mono ${index === active ? "text-[var(--showcase-primary)]" : "text-[var(--showcase-text-muted)]"}`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="h-2 w-20 overflow-hidden rounded-full bg-[var(--showcase-border)]">
                    <span
                      className={`block h-full rounded-full transition-[width] duration-75 ${index === active ? "bg-[var(--showcase-primary)]" : "bg-[var(--showcase-border-hover)]"}`}
                      style={{ width: index === active ? `${Math.max(4, progress * 100)}%` : "18%" }}
                    />
                  </span>
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>
    </motion.section>
  );
};
