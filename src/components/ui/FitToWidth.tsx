"use client";

import { ReactNode, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface FitToWidthProps {
  children: ReactNode;
  /** İçerik bu oranın altına küçültülmez; daha dar ekranda yatay kaydırma devreye girer. */
  minScale?: number;
  className?: string;
}

/**
 * Geniş içeriği (ör. odontogram) bulunduğu alana sığacak kadar orantılı küçültür.
 * Küçültme `minScale` sınırına ulaşırsa kalan kısım yatay kaydırılır.
 */
export default function FitToWidth({ children, minScale = 0.5, className }: FitToWidthProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ scale: number; width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const measure = () => {
      // offsetWidth/Height transform'dan etkilenmez, doğal boyutu verir.
      const width = inner.offsetWidth;
      const height = inner.offsetHeight;
      if (!width) return;
      const scale = Math.max(minScale, Math.min(1, outer.clientWidth / width));
      setSize((prev) =>
        prev && prev.scale === scale && prev.width === width && prev.height === height
          ? prev
          : { scale, width, height }
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [minScale]);

  const scale = size?.scale ?? 1;

  return (
    <div ref={outerRef} className={cn("overflow-x-auto", className)}>
      <div
        className="mx-auto"
        style={size ? { width: size.width * scale, height: size.height * scale } : undefined}
      >
        {/* data-touch-exempt: globals.css'teki dokunmatik en küçük boyut kuralı ölçeklenen içeriği büyütmesin */}
        <div
          ref={innerRef}
          data-touch-exempt
          className="w-max origin-top-left"
          style={scale === 1 ? undefined : { transform: `scale(${scale})` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
