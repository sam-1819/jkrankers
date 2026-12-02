"use client";

import React, { ReactNode, useEffect, useRef } from "react";
import { MoreVertical } from "lucide-react";

interface MoreActionsMenuProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose?: () => void;
  children: ReactNode;
  ariaLabel?: string;
  widthClass?: string;
}

export const MoreActionsMenu = ({
  isOpen,
  onToggle,
  onClose,
  children,
  ariaLabel,
  widthClass = "w-48",
}: MoreActionsMenuProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen || !onClose) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <div
      ref={containerRef}
      className="relative inline-block text-left"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label={ariaLabel ?? "Actions"}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-[#1f2128] focus:outline-none focus:ring-2 focus:ring-[#5b5bd6] transition-colors cursor-pointer"
      >
        <MoreVertical className="h-4 w-4" />
      </button>
      {isOpen && (
        <div
          role="menu"
          className={`absolute right-0 mt-1.5 ${widthClass} rounded-lg bg-[#18191e] border border-[#2a2d37] py-1.5 shadow-2xl z-40`}
        >
          {children}
        </div>
      )}
    </div>
  );
};
