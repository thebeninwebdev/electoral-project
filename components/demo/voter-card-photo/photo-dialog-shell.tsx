"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export function PhotoDialogShell({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("button, input")?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [
        ...dialogRef.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex='-1'])",
        ),
      ];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", handleKey);
      previous?.focus();
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[1000] grid place-items-end bg-[#092D23]/78 p-0 backdrop-blur-[2px] sm:place-items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-dialog-title"
        aria-describedby="photo-dialog-description"
        className="max-h-[96dvh] w-full overflow-y-auto rounded-t-2xl bg-[#F6F5F0] text-[#15201C] shadow-2xl sm:max-w-xl sm:rounded-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#15201C]/10 px-5 py-4 sm:px-6">
          <div>
            <h3 id="photo-dialog-title" className="text-lg font-semibold tracking-tight text-[#15201C]">
              {title}
            </h3>
            <p
              id="photo-dialog-description"
              className="mt-1 text-sm leading-5 text-[#526059]"
            >
              {description}
            </p>
          </div>
          <button
            type="button"
            className="grid size-10 shrink-0 place-items-center rounded-md border border-[#15201C]/16 bg-white text-[#15201C] transition-colors hover:border-[#15201C]/35"
            onClick={onClose}
            aria-label="Close photograph editor"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </div>,
    document.body,
  );
}
