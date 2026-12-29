"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useState, type ReactNode } from "react";

export function ImageLightbox({
  src,
  alt,
  children,
  className,
}: {
  src: string;
  alt: string;
  children: ReactNode;
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <button
        aria-label={`View full-size image: ${alt}`}
        className={className}
        onClick={() => setIsOpen(true)}
        type="button"
      >
        {children}
      </button>
      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-slate-950/95 p-4 sm:p-8">
            <button
              aria-label="Close image preview"
              className="absolute inset-0 size-full cursor-zoom-out"
              onClick={() => setIsOpen(false)}
              type="button"
            />
            <section
              aria-label={`Image preview: ${alt}`}
              aria-modal="true"
              className="relative z-10 size-full"
              role="dialog"
            >
              <button
                aria-label="Close image preview"
                autoFocus
                className="absolute right-0 top-0 z-20 rounded-full bg-white/10 p-3 text-white shadow-lg backdrop-blur transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                onClick={() => setIsOpen(false)}
                type="button"
              >
                <X aria-hidden="true" className="size-6" />
              </button>
              <div className="relative size-full">
                <Image
                  alt={alt}
                  className="object-contain"
                  fill
                  sizes="100vw"
                  src={src}
                  unoptimized
                />
              </div>
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}
