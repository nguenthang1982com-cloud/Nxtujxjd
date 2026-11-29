import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalRailProps {
  children: React.ReactNode;
  className?: string;
}

export function HorizontalRail({ children, className = '' }: HorizontalRailProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef({ startX: 0, scrollLeft: 0, moved: false });

  const scrollByAmount = (dir: -1 | 1) => {
    if (!railRef.current) return;
    const distance = Math.max(320, railRef.current.clientWidth * 0.72);
    railRef.current.scrollBy({ left: dir * distance, behavior: 'smooth' });
  };

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!railRef.current) return;
    setIsDragging(true);
    dragState.current = {
      startX: e.pageX - railRef.current.offsetLeft,
      scrollLeft: railRef.current.scrollLeft,
      moved: false,
    };
  };

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging || !railRef.current) return;
    const x = e.pageX - railRef.current.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.25;
    if (Math.abs(walk) > 6) dragState.current.moved = true;
    railRef.current.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const stopDrag = () => setIsDragging(false);

  return (
    <div className={`relative group ${className}`}>
      <button
        type="button"
        onClick={() => scrollByAmount(-1)}
        aria-label="Cuộn trái"
        className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full glass-panel items-center justify-center text-[#F4F6FA] hover:border-[#E5B84B]/50 hover:text-[#E5B84B] opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <div
        ref={railRef}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={stopDrag}
        onMouseLeave={stopDrag}
        className={`flex gap-5 overflow-x-auto no-scrollbar pb-2 scroll-smooth ${
          isDragging ? 'cursor-grabbing select-none' : 'cursor-grab'
        }`}
      >
        {children}
      </div>

      <button
        type="button"
        onClick={() => scrollByAmount(1)}
        aria-label="Cuộn phải"
        className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full glass-panel items-center justify-center text-[#F4F6FA] hover:border-[#E5B84B]/50 hover:text-[#E5B84B] opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
