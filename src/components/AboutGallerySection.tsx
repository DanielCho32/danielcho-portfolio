"use client";

import { useEffect, useState } from "react";
import { Camera, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { portfolio, type AlbumPhoto, type PhotoAlbum } from "@/data/portfolio";

function PhotoFrame({
  src,
  alt,
  aspect = "aspect-[4/3]",
}: {
  src: string;
  alt: string;
  aspect?: string;
}) {
  const [missing, setMissing] = useState(false);

  return (
    <div
      className={`relative ${aspect} w-full overflow-hidden bg-[var(--bg-subtle)]`}
    >
      {!missing ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          onError={() => setMissing(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-[var(--ink-faint)]">
          <Camera className="h-5 w-5 opacity-55" />
          <span className="font-mono-clean break-all text-[11px]">
            public{src}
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

  const activeAlbum =
    portfolio.about.albums.find((a) => a.id === openAlbumId) ?? null;

  useEffect(() => {
    if (!lightbox) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightbox(null);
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
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightbox]);

  const toggleAlbum = (id: string) => {
    setOpenAlbumId((prev) => (prev === id ? null : id));
  };

  const currentPhoto: AlbumPhoto | null = lightbox
    ? lightbox.album.photos[lightbox.index] ?? null
    : null;

  return (
    <section
      id="about"
      className="scroll-mt-16 border-t border-[var(--border)] py-14"
    >
      <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
        {portfolio.about.heading}
      </h2>

      <div className="mt-4 max-w-2xl space-y-3.5 text-[15px] leading-relaxed text-[var(--ink-muted)]">
        {portfolio.about.paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </div>

      {/* Album selector cards */}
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
                    <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--ink-faint)]">
                      {album.category}
                    </span>
                    <span className="font-mono-clean text-[11px] text-[var(--ink-faint)]">
                      {album.photos.length} photos
                    </span>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--ink)]">
                      {album.title}
                    </span>
                    <ChevronDown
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
          <div className="mt-6 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-5">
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
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
              >
                Close
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {activeAlbum.photos.map((photo, idx) => (
                <figure
                  key={photo.src}
                  onClick={() => setLightbox({ album: activeAlbum, index: idx })}
                  className="group cursor-pointer overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--ink-faint)]"
                >
                  <PhotoFrame src={photo.src} alt={photo.label} />
                  <figcaption className="px-3 py-2.5">
                    <p className="text-sm font-medium text-[var(--ink)]">
                      {photo.label}
                    </p>
                    {photo.note && (
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        {photo.note}
                      </p>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox modal */}
      {lightbox && currentPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={currentPhoto.label}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <div className="text-xs text-[var(--ink-muted)]">
                <span className="font-medium text-[var(--ink)]">
                  {lightbox.album.title}
                </span>{" "}
                · {lightbox.index + 1} / {lightbox.album.photos.length}
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close photo viewer"
                className="cursor-pointer rounded p-1 text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative">
              <PhotoFrame
                src={currentPhoto.src}
                alt={currentPhoto.label}
                aspect="aspect-[4/3]"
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
                    className="absolute top-1/2 left-3 -translate-y-1/2 cursor-pointer rounded-full bg-black/55 p-2 text-white transition-colors hover:bg-black/75"
                  >
                    <ChevronLeft className="h-4 w-4" />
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
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-full bg-black/55 p-2 text-white transition-colors hover:bg-black/75"
                  >
                    <ChevronRight className="h-4 w-4" />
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
