"use client";

import { useState } from "react";
import { Camera } from "lucide-react";
import { portfolio, type HobbyPhoto } from "@/data/portfolio";

function GalleryTile({ photo }: { photo: HobbyPhoto }) {
  const [missing, setMissing] = useState(false);

  return (
    <figure className="group overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-subtle)]">
        {!missing ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.src}
            alt={photo.title}
            onError={() => setMissing(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-[var(--ink-faint)]">
            <Camera className="h-5 w-5 opacity-60" />
            <span className="font-mono-clean text-[11px]">
              public{photo.src}
            </span>
          </div>
        )}
      </div>

      <figcaption className="p-3.5">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--ink-faint)]">
          {photo.category}
        </p>
        <p className="mt-0.5 text-sm font-medium text-[var(--ink)]">
          {photo.title}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
          {photo.caption}
        </p>
      </figcaption>
    </figure>
  );
}

export function AboutGallerySection() {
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

      <div className="mt-8 grid gap-5 sm:grid-cols-3">
        {portfolio.about.photos.map((photo) => (
          <GalleryTile key={photo.src} photo={photo} />
        ))}
      </div>
    </section>
  );
}
