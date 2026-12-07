import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pause,
  Play,
  RefreshCw,
} from "lucide-react";

export interface HomeJobsCarouselProps {
  jobs: any[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  onOpenJob: (job: any) => void;
  onViewAllJobs: () => void;
  onPrepareResume: () => void;
}

const AUTO_ADVANCE_MS = 6000;

function formatModalityDisplay(modality?: string): string {
  const s = String(modality || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (!s) return "";
  if (s === "remoto") return "Remota";
  if (s === "hibrido") return "Híbrida";
  if (s === "presencial") return "Presencial";
  return String(modality);
}

function formatLocationDisplay(job: any): string {
  const mod = String(job?.modality || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (mod === "remoto") return "Trabalho remoto";
  const city = String(job?.city || "").trim();
  const state = String(job?.state || "").trim();
  if (city && state) return `${city} - ${state}`;
  if (city) return city;
  const fallbackLoc = String(job?.location || "").trim();
  return fallbackLoc;
}

const GRADIENT_STYLES: Record<string, string> = {
  "royal-cyan": "from-[#071A4B] via-[#0647F7] to-[#0891B2]",
  "navy-sky": "from-[#0B256B] via-[#1D4ED8] to-[#0284C7]",
  "cobalt-gold": "from-[#091E54] via-[#0A4BF5] to-[#06B6D4]",
};

function CardGradientArtwork({
  title,
  companyName,
  variant = "royal-cyan",
}: {
  title?: string;
  companyName?: string;
  variant?: string;
}) {
  const grad = GRADIENT_STYLES[variant] || GRADIENT_STYLES["royal-cyan"];
  return (
    <div
      className={`w-full h-full bg-gradient-to-br ${grad} p-4 flex flex-col justify-between text-white relative overflow-hidden select-none`}
    >
      <div className="flex items-center justify-between gap-2 z-10">
        <span className="text-[11px] font-bold tracking-wide text-cyan-200 truncate">
          {companyName || "Oportunidade aberta"}
        </span>
        <span className="w-2.5 h-2.5 rounded-full bg-[#FFD21A] shrink-0" aria-hidden="true" />
      </div>
      <p className="z-10 font-display font-extrabold text-base leading-snug line-clamp-2 text-white">
        {title}
      </p>
      <svg
        viewBox="0 0 140 140"
        className="w-32 h-32 absolute -right-6 -bottom-6 text-cyan-300/15 pointer-events-none"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="70" cy="70" r="52" stroke="currentColor" strokeWidth="12" />
        <circle cx="70" cy="70" r="24" stroke="#FFD21A" strokeOpacity="0.35" strokeWidth="6" />
      </svg>
    </div>
  );
}

export const HomeJobsCarousel: React.FC<HomeJobsCarouselProps> = ({
  jobs,
  loading,
  error,
  onRetry,
  onOpenJob,
  onViewAllJobs,
  onPrepareResume,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const regionRef = useRef<HTMLDivElement | null>(null);

  const [hasOverflow, setHasOverflow] = useState(false);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    hasMoved: boolean;
  }>({ active: false, startX: 0, startScrollLeft: 0, hasMoved: false });

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);
  const programmaticScrollUntilRef = useRef(0);

  const displayedJobs = useMemo(() => (Array.isArray(jobs) ? jobs : []), [jobs]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    if (mq.addEventListener) {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  const getStepPixels = useCallback(() => {
    const track = trackRef.current;
    if (!track) return 320;
    const cards = track.querySelectorAll<HTMLElement>("[data-carousel-card]");
    if (cards.length >= 2) {
      return Math.max(200, cards[1].offsetLeft - cards[0].offsetLeft);
    }
    if (cards.length === 1) {
      return cards[0].offsetWidth + 16;
    }
    return 320;
  }, []);

  const syncScrollMetrics = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const overflow = track.scrollWidth > track.clientWidth + 6;
    setHasOverflow(overflow);
    setCanScrollPrev(track.scrollLeft > 8);
    setCanScrollNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 8);

    const step = getStepPixels();
    if (step > 0 && displayedJobs.length > 0) {
      const idx = Math.min(
        displayedJobs.length - 1,
        Math.max(0, Math.round(track.scrollLeft / step))
      );
      setActiveIndex(idx);
    } else {
      setActiveIndex(0);
    }
  }, [displayedJobs.length, getStepPixels]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    syncScrollMetrics();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => syncScrollMetrics());
      ro.observe(track);
    }
    window.addEventListener("resize", syncScrollMetrics);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener("resize", syncScrollMetrics);
    };
  }, [syncScrollMetrics, displayedJobs]);

  // Reset scroll cleanly when job list changes
  useEffect(() => {
    if (trackRef.current) {
      programmaticScrollUntilRef.current = Date.now() + 300;
      trackRef.current.scrollLeft = 0;
      syncScrollMetrics();
    }
  }, [displayedJobs.length, syncScrollMetrics]);

  const scrollByCard = useCallback(
    (direction: -1 | 1, isManualAction: boolean) => {
      const track = trackRef.current;
      if (!track) return;
      if (isManualAction) {
        setManualPaused(true);
      }

      const step = getStepPixels();
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const behavior: ScrollBehavior = reducedMotion ? "auto" : "smooth";
      programmaticScrollUntilRef.current = Date.now() + 650;

      if (direction === 1) {
        if (track.scrollLeft >= maxScroll - 10) {
          // Smooth return to the beginning without abrupt jump or duplicated cards
          track.scrollTo({ left: 0, behavior });
        } else {
          const nextLeft = Math.min(maxScroll, track.scrollLeft + step);
          track.scrollTo({ left: nextLeft, behavior });
        }
      } else {
        if (track.scrollLeft <= 10) {
          track.scrollTo({ left: maxScroll, behavior });
        } else {
          const prevLeft = Math.max(0, track.scrollLeft - step);
          track.scrollTo({ left: prevLeft, behavior });
        }
      }
    },
    [getStepPixels, reducedMotion]
  );

  const scrollToCardIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;
      setManualPaused(true);
      const cards = track.querySelectorAll<HTMLElement>("[data-carousel-card]");
      const target = cards[index];
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const left = target ? Math.min(maxScroll, target.offsetLeft) : 0;
      programmaticScrollUntilRef.current = Date.now() + 650;
      track.scrollTo({ left, behavior: reducedMotion ? "auto" : "smooth" });
    },
    [reducedMotion]
  );

  // Auto-advance every ~6s while active; stops permanently after manual interaction until "Retomar movimento"
  const autoAdvancePaused =
    reducedMotion ||
    manualPaused ||
    isHovering ||
    isFocusWithin ||
    isDragging ||
    !hasOverflow ||
    loading ||
    Boolean(error) ||
    displayedJobs.length <= 1;

  useEffect(() => {
    if (autoAdvancePaused) return;
    const timer = window.setInterval(() => {
      scrollByCard(1, false);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [autoAdvancePaused, scrollByCard]);

  // Desktop mouse drag without fighting mobile touch or vertical page scroll
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !hasOverflow) return;
    const track = trackRef.current;
    if (!track) return;

    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: track.scrollLeft,
      hasMoved: false,
    };
    setIsDragging(true);
  };

  useEffect(() => {
    if (!isDragging) return;

    const onMouseMove = (e: MouseEvent) => {
      const state = dragStateRef.current;
      const track = trackRef.current;
      if (!state.active || !track) return;

      const dx = e.clientX - state.startX;
      if (Math.abs(dx) > 6) {
        state.hasMoved = true;
        setManualPaused(true);
      }
      if (state.hasMoved) {
        e.preventDefault();
        track.scrollLeft = state.startScrollLeft - dx;
      }
    };

    const finishDrag = () => {
      const state = dragStateRef.current;
      const track = trackRef.current;
      const moved = state.hasMoved;
      state.active = false;
      state.hasMoved = false;
      setIsDragging(false);

      if (moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 160);

        if (track) {
          const step = getStepPixels();
          const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
          const snapped = Math.min(maxScroll, Math.max(0, Math.round(track.scrollLeft / step) * step));
          programmaticScrollUntilRef.current = Date.now() + 500;
          track.scrollTo({ left: snapped, behavior: reducedMotion ? "auto" : "smooth" });
        }
      }
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", finishDrag);
    window.addEventListener("blur", finishDrag);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", finishDrag);
      window.removeEventListener("blur", finishDrag);
    };
  }, [isDragging, getStepPixels, reducedMotion]);

  const handleClickCapture = (e: React.MouseEvent) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.touches.length !== 1) return;
    const dx = Math.abs(e.touches[0].clientX - touchStartRef.current.x);
    const dy = Math.abs(e.touches[0].clientY - touchStartRef.current.y);
    if (dx > 12 && dx > dy) {
      setManualPaused(true);
    }
  };

  const handleTrackWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) > 6) {
      setManualPaused(true);
    }
  };

  const handleTrackScroll = () => {
    syncScrollMetrics();
    if (Date.now() > programmaticScrollUntilRef.current && !dragStateRef.current.active) {
      // Any user-driven scroll settles without changing focus
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasOverflow) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollByCard(1, true);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollByCard(-1, true);
    }
  };

  const handleRegionBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    const nextFocused = e.relatedTarget as Node | null;
    if (!regionRef.current || !nextFocused || !regionRef.current.contains(nextFocused)) {
      setIsFocusWithin(false);
    }
  };

  return (
    <section
      id="vagas-disponiveis"
      aria-labelledby="home-jobs-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6"
    >
      <div
        ref={regionRef}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        onFocus={() => setIsFocusWithin(true)}
        onBlur={handleRegionBlur}
        onKeyDown={handleKeyDown}
        className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#071A4B] via-[#0B35A8] to-[#0647F7] p-5 sm:p-8 lg:p-10 text-white shadow-[0_20px_50px_-15px_rgba(7,26,75,0.45)] border border-cyan-300/25"
      >
        {/* Subtle Cyan & Royal Radial Light Accents */}
        <div
          className="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full bg-cyan-400/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-[#0647F7]/30 blur-3xl"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/15">
          <div className="space-y-1.5 text-left max-w-2xl">
            <h2
              id="home-jobs-heading"
              className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl tracking-tight text-white [text-wrap:balance]"
            >
              Sua próxima oportunidade está aqui
            </h2>
            <p className="text-sm sm:text-base text-cyan-100/95 font-medium">
              Explore as vagas e envie seu currículo de forma simples.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onViewAllJobs}
              className="juv-interactive px-5 py-2.5 bg-[#FFD21A] hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xs sm:text-sm rounded-xl shadow-sm cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD21A]"
            >
              <span>Ver todas as vagas</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Carousel States */}
        <div className="relative z-10 mt-6">
          {loading ? (
            <div
              className="flex gap-4 sm:gap-5 overflow-hidden"
              aria-label="Carregando oportunidades"
            >
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="basis-[78%] sm:basis-[44%] lg:basis-[30.5%] xl:basis-[23.8%] shrink-0 bg-white/95 rounded-3xl p-4 sm:p-5 space-y-3.5 animate-pulse"
                >
                  <div className="w-full h-40 rounded-2xl bg-slate-200" />
                  <div className="h-5 bg-slate-200 rounded w-4/5" />
                  <div className="h-4 bg-slate-100 rounded w-3/5" />
                  <div className="h-3.5 bg-slate-100 rounded w-2/3" />
                  <div className="h-10 bg-slate-200 rounded-xl w-full mt-2" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-white text-slate-900 rounded-3xl p-8 text-center space-y-3 shadow-md">
              <AlertCircle className="w-10 h-10 text-red-600 mx-auto" aria-hidden="true" />
              <p className="text-base font-extrabold text-slate-900">
                Não foi possível carregar as vagas
              </p>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                Verifique sua conexão e tente novamente.
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="juv-interactive px-5 py-2.5 bg-[#0647F7] hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl cursor-pointer inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0647F7]"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Tentar novamente</span>
              </button>
            </div>
          ) : displayedJobs.length === 0 ? (
            <div className="bg-white/12 backdrop-blur-sm border border-white/25 rounded-3xl p-8 sm:p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-cyan-400/20 border border-cyan-300/35 flex items-center justify-center mx-auto">
                <Briefcase className="w-6 h-6 text-[#FFD21A]" aria-hidden="true" />
              </div>
              <div className="space-y-2 max-w-xl mx-auto">
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                  Novas oportunidades em breve!
                </h3>
                <p className="text-sm sm:text-base text-cyan-100/95 font-medium leading-relaxed">
                  As vagas publicadas pelas empresas e pela SEJUVIR aparecerão aqui. Enquanto isso, deixe seu currículo pronto.
                </p>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onPrepareResume}
                  className="juv-interactive px-6 py-3 bg-[#FFD21A] hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xs sm:text-sm rounded-xl shadow-sm cursor-pointer inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD21A]"
                >
                  <span>Preparar meu currículo</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Horizontal Swipe / Mouse Drag Carousel Track */}
              <div
                ref={trackRef}
                role="region"
                aria-roledescription="carrossel"
                aria-label="Vagas disponíveis no JUVrrículo"
                onMouseDown={handleMouseDown}
                onClickCapture={handleClickCapture}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onWheel={handleTrackWheel}
                onScroll={handleTrackScroll}
                style={{ touchAction: "pan-y pan-x" }}
                className={`flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-2 ${
                  isDragging
                    ? "cursor-grabbing snap-none"
                    : hasOverflow
                    ? "cursor-grab snap-x snap-mandatory"
                    : "snap-none"
                }`}
              >
                {displayedJobs.map((job: any, idx: number) => {
                  const key = String(job._docId || job.id || idx);
                  const hasValidImage = Boolean(job.image_url) && !brokenImages[key];
                  const modalityLabel = formatModalityDisplay(job.modality);
                  const locationLabel = formatLocationDisplay(job);
                  const typeLabel = String(job.opportunity_type || "").trim();
                  const scheduleLabel = String(job.schedule_info || "").trim();
                  const salaryAuthorized =
                    job.show_salary === true &&
                    Boolean(job.salary_range && String(job.salary_range).trim());

                  const metaParts = [typeLabel, modalityLabel].filter(Boolean);

                  return (
                    <article
                      key={key}
                      data-carousel-card
                      onClick={() => {
                        setManualPaused(true);
                        onOpenJob(job);
                      }}
                      className="group juv-interactive basis-[78%] sm:basis-[44%] lg:basis-[30.5%] xl:basis-[23.8%] shrink-0 snap-start bg-white text-slate-900 rounded-3xl p-4 sm:p-5 shadow-[0_12px_28px_-12px_rgba(7,26,75,0.28)] hover:-translate-y-0.5 flex flex-col justify-between text-left border border-white/80"
                    >
                      <div className="space-y-3.5">
                        {/* Fixed-aspect media container prevents layout shift */}
                        <div className="w-full h-40 rounded-2xl overflow-hidden bg-slate-100 relative shrink-0">
                          {hasValidImage ? (
                            <img
                              src={job.image_url}
                              alt={`Imagem ilustrativa da vaga ${job.title}`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              draggable={false}
                              onError={() =>
                                setBrokenImages((prev) => ({ ...prev, [key]: true }))
                              }
                              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <CardGradientArtwork
                              title={job.title}
                              companyName={job.company_name}
                              variant={job.gradient_variant}
                            />
                          )}
                        </div>

                        {/* Title & Company */}
                        <div className="space-y-1">
                          <h3 className="font-display font-extrabold text-lg text-slate-900 leading-snug line-clamp-2 min-h-[3.1rem]">
                            {job.title}
                          </h3>
                          {job.company_name && (
                            <p className="text-sm font-bold text-[#0B35A8] line-clamp-1">
                              {job.company_name}
                            </p>
                          )}
                        </div>

                        {/* Clean unboxed typographic metadata */}
                        <div className="space-y-1.5 text-xs text-slate-600 font-medium">
                          {metaParts.length > 0 && (
                            <p className="font-bold text-slate-800 truncate">
                              {metaParts.join(" · ")}
                            </p>
                          )}

                          {locationLabel && (
                            <p className="flex items-center gap-1.5 truncate">
                              <MapPin className="w-3.5 h-3.5 text-[#0647F7] shrink-0" aria-hidden="true" />
                              <span className="truncate">{locationLabel}</span>
                            </p>
                          )}

                          {scheduleLabel && (
                            <p className="flex items-center gap-1.5 truncate">
                              <Clock className="w-3.5 h-3.5 text-cyan-600 shrink-0" aria-hidden="true" />
                              <span className="truncate">{scheduleLabel}</span>
                            </p>
                          )}

                          {salaryAuthorized && (
                            <p className="inline-block px-2 py-0.5 rounded-md bg-[#FFD21A]/35 text-slate-950 font-extrabold text-xs tabular-nums">
                              Remuneração: R$ {job.salary_range}
                            </p>
                          )}
                        </div>

                        {job.description && (
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed min-h-[2.4rem]">
                            {job.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-4">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setManualPaused(true);
                            onOpenJob(job);
                          }}
                          className="juv-interactive w-full py-2.5 px-4 bg-[#0647F7] hover:bg-[#0B35A8] text-white font-display font-extrabold text-xs sm:text-sm rounded-xl cursor-pointer inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD21A]"
                        >
                          <span>Ver vaga</span>
                          <ChevronRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Controls: hidden/disabled automatically when all cards fit in viewport */}
              {hasOverflow && (
                <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
                  {/* Slide indicators */}
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5" role="group" aria-label="Selecionar vaga no carrossel">
                      {displayedJobs.map((job, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                          <button
                            key={String(job._docId || job.id || idx)}
                            type="button"
                            onClick={() => scrollToCardIndex(idx)}
                            aria-label={`Ir para vaga ${idx + 1}: ${job.title}`}
                            aria-current={isActive ? "true" : undefined}
                            className={`h-2 rounded-full transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD21A] ${
                              isActive
                                ? "w-6 bg-[#FFD21A]"
                                : "w-2 bg-white/35 hover:bg-white/65"
                            }`}
                          />
                        );
                      })}
                    </div>
                    <span className="text-xs font-bold text-cyan-100 tabular-nums ml-1">
                      {activeIndex + 1} / {displayedJobs.length}
                    </span>
                  </div>

                  {/* Motion & Arrow Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    {!reducedMotion && (
                      <button
                        type="button"
                        onClick={() => setManualPaused((prev) => !prev)}
                        aria-pressed={manualPaused}
                        className="juv-interactive px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD21A]"
                      >
                        {manualPaused ? (
                          <>
                            <Play className="w-3.5 h-3.5 text-[#FFD21A]" aria-hidden="true" />
                            <span>Retomar movimento</span>
                          </>
                        ) : (
                          <>
                            <Pause className="w-3.5 h-3.5 text-[#FFD21A]" aria-hidden="true" />
                            <span>Pausar movimento</span>
                          </>
                        )}
                      </button>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollByCard(-1, true)}
                        aria-label="Vaga anterior"
                        title="Vaga anterior"
                        className={`juv-interactive w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD21A] ${
                          canScrollPrev
                            ? "bg-white text-slate-900 hover:bg-[#FFD21A]"
                            : "bg-white/15 text-white hover:bg-white/25"
                        }`}
                      >
                        <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollByCard(1, true)}
                        aria-label="Próxima vaga"
                        title="Próxima vaga"
                        className={`juv-interactive w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD21A] ${
                          canScrollNext
                            ? "bg-[#FFD21A] text-slate-950 hover:bg-amber-300"
                            : "bg-white/15 text-white hover:bg-white/25"
                        }`}
                      >
                        <ChevronRight className="w-5 h-5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
};
