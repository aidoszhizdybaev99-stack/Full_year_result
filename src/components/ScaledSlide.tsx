import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Показывает слайд 1080×1920 в контейнере произвольной ширины. */
export function ScaledSlide({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / 1080);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="scaled" style={{ height: 1920 * scale }}>
      <div className="scaled-inner" style={{ transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}
