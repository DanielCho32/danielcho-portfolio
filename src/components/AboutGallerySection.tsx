"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { portfolio, type AlbumPhoto, type PhotoAlbum } from "@/data/portfolio";

function PhotoFrame({
  src,
  alt,
  aspect = "aspect-[3/2]",
  fit = "cover",
}: {
  src: string;
  alt: string;
  aspect?: string;
  fit?: "cover" | "contain";
}) {
  const [missing, setMissing] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setMissing(false);
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setMissing(true);
    }
  }, [src]);

  return (
    <div
      className={`relative ${aspect} w-full overflow-hidden bg-[var(--bg-subtle)]`}
    >
      {!missing ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setMissing(true)}
          className={`h-full w-full ${
            fit === "contain"
              ? "object-contain"
              : "object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          }`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 border-b border-[var(--border)] p-4 text-center text-[var(--ink-faint)]">
          <Camera className="h-5 w-5 opacity-70" aria-hidden="true" />
          <span className="text-xs font-medium text-[var(--ink-muted)]">
            {alt}
          </span>
          <span className="text-[11px] text-[var(--ink-faint)]">
            Photos coming soon
          </span>
        </div>
      )}
    </div>
  );
}

export function AboutGallerySection() {
  const [openAlbumId, setOpenAlbumId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{
    album: PhotoAlbum;
    index: number;
  } | null>(null);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const expandedPanelRef = useRef<HTMLDivElement | null>(null);

  const activeAlbum =
    portfolio.about.albums.find((a) => a.id === openAlbumId) ?? null;

  const openLightbox = (album: PhotoAlbum, index: number) => {
    triggerRef.current = document.activeElement as HTMLElement | null;
    setLightbox({ album, index });
  };

  const closeLightbox = () => {
    setLightbox(null);
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  };

  useEffect(() => {
    if (!lightbox) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowRight") {
        setLightbox((prev) =>
          prev
            ? {
                ...prev,
                index: (prev.index + 1) % prev.album.photos.length,
              }
            : null
        );
      } else if (e.key === "ArrowLeft") {
        setLightbox((prev) =>
          prev
            ? {
                ...prev,
                index:
                  (prev.index - 1 + prev.album.photos.length) %
                  prev.album.photos.length,
              }
            : null
        );
      } else if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [lightbox]);

  const toggleAlbum = (id: string) => {
    setOpenAlbumId((prev) => {
      const next = prev === id ? null : id;
      if (next) {
        requestAnimationFrame(() => {
          expandedPanelRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        });
      }
      return next;
    });
  };

  const currentPhoto: AlbumPhoto | null = lightbox
    ? lightbox.album.photos[lightbox.index] ?? null
    : null;

  return (
    <section
      id="about"
      className="no-print scroll-mt-16 border-t border-[var(--border)] py-14"
    >
      <h2 className="font-display text-2xl font-medium tracking-[-0.015em] text-[var(--ink)]">
        {portfolio.about.heading}
      </h2>

      <div className="mt-4 max-w-[65ch] space-y-3.5 text-[15px] leading-relaxed text-[var(--ink-muted)]">
        {portfolio.about.paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </div>

      {/* Photo Gallery: visible 35mm contact sheet for single roll, or album selector grid when multiple */}
      {portfolio.about.albums.length === 1 ? (
        (() => {
          const roll = portfolio.about.albums[0];
          return (
            <div className="mt-9">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <span className="font-mono-clean text-xs font-medium uppercase tracking-wider text-[var(--accent)]">
                    {roll.category}
                  </span>
                  <h3 className="font-display text-lg font-medium text-[var(--ink)]">
                    {roll.title}
                  </h3>
                  <span className="font-mono-clean text-xs text-[var(--ink-faint)]">
                    {roll.subtitle}
                  </span>
                </div>
                <span className="font-mono-clean text-xs text-[var(--ink-faint)] tabular-nums">
                  {roll.photos.length} frames · click to inspect
                </span>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {roll.photos.map((photo, idx) => (
                  <figure
                    key={photo.src}
                    className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)]"
                  >
                    <button
                      type="button"
                      onClick={() => openLightbox(roll, idx)}
                      className="group block w-full cursor-pointer text-left"
                    >
                      <PhotoFrame src={photo.src} alt={photo.label} />
                      <figcaption className="px-3.5 py-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-medium text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
                            {photo.label}
                          </p>
                          <span className="font-mono-clean text-xs text-[var(--ink-faint)] tabular-nums">
                            {String(idx + 1).padStart(2, "0")}A
                          </span>
                        </div>
                        {photo.note && (
                          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                            {photo.note}
                          </p>
                        )}
                      </figcaption>
                    </button>
                  </figure>
                ))}
              </div>
            </div>
          );
        })()
      ) : (
        <div className="mt-9">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold tracking-tight text-[var(--ink)]">
              Photo albums
            </h3>
            <span className="text-xs text-[var(--ink-faint)]">
              Select an album to expand
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {portfolio.about.albums.map((album) => {
              const isOpen = album.id === openAlbumId;
              return (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => toggleAlbum(album.id)}
                  aria-expanded={isOpen}
                  className={`group cursor-pointer overflow-hidden rounded-lg border text-left transition-all ${
                    isOpen
                      ? "border-[var(--accent)] ring-1 ring-[var(--accent)]"
                      : "border-[var(--border)] hover:border-[var(--ink-faint)]"
                  } bg-[var(--surface)]`}
                >
                  <PhotoFrame src={album.cover} alt={album.title} />

                  <div className="p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-clean text-[11px] font-medium uppercase tracking-wider text-[var(--accent)]">
                        {album.category}
                      </span>
                      <span className="font-mono-clean text-[11px] text-[var(--ink-faint)] tabular-nums">
                        {album.photos.length} photos
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--ink)]">
                        {album.title}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 text-[var(--ink-faint)] transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[var(--accent)]" : ""
                        }`}
                      />
                    </div>

                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      {album.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Expanded album view */}
          {activeAlbum && (
            <div
              ref={expandedPanelRef}
              className="mt-6 scroll-mt-20 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3.5">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--ink-faint)]">
                    {activeAlbum.category}
                  </p>
                  <h4 className="text-base font-semibold text-[var(--ink)]">
                    {activeAlbum.title}
                  </h4>
                </div>

                <button
                  type="button"
                  onClick={() => setOpenAlbumId(null)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] sm:min-h-0 sm:px-2.5 sm:py-1"
                >
                  Close
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {activeAlbum.photos.map((photo, idx) => (
                  <figure
                    key={photo.src}
                    className="overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--ink-faint)]"
                  >
                    <button
                      type="button"
                      onClick={() => openLightbox(activeAlbum, idx)}
                      className="group block w-full cursor-pointer text-left"
                    >
                      <PhotoFrame src={photo.src} alt={photo.label} />
                      <figcaption className="px-3 py-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-medium text-[var(--ink)]">
                            {photo.label}
                          </p>
                          <span className="font-mono-clean text-[11px] text-[var(--ink-faint)] tabular-nums">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                        </div>
                        {photo.note && (
                          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                            {photo.note}
                          </p>
                        )}
                      </figcaption>
                    </button>
                  </figure>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lightbox modal */}
      {lightbox && currentPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={currentPhoto.label}
          onClick={closeLightbox}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div
            ref={dialogRef}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
              <div className="text-xs text-[var(--ink-muted)] tabular-nums">
                <span className="font-medium text-[var(--ink)]">
                  {lightbox.album.title}
                </span>{" "}
                · {lightbox.index + 1} / {lightbox.album.photos.length}
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeLightbox}
                aria-label="Close photo viewer"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)] sm:h-9 sm:w-9"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative">
              <PhotoFrame
                key={currentPhoto.src}
                src={currentPhoto.src}
                alt={currentPhoto.label}
                aspect="aspect-[3/2]"
                fit="contain"
              />

              {lightbox.album.photos.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? {
                              ...prev,
                              index:
                                (prev.index - 1 + prev.album.photos.length) %
                                prev.album.photos.length,
                            }
                          : null
                      )
                    }
                    className="absolute top-1/2 left-3 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? {
                              ...prev,
                              index:
                                (prev.index + 1) % prev.album.photos.length,
                            }
                          : null
                      )
                    }
                    className="absolute top-1/2 right-3 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            <div className="px-4 py-3.5">
              <p className="text-sm font-semibold text-[var(--ink)]">
                {currentPhoto.label}
              </p>
              {currentPhoto.note && (
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {currentPhoto.note}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
