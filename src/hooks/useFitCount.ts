import { useEffect, useRef, useState } from "react";

/**
 * How many rows fit in a box, so a list never needs a scrollbar.
 * Put `ref` on the box. When not all `total` rows fit, one slot is kept for a "+N more" row.
 */
export const useFitCount = (total: number, rowHeight: number, moreHeight = 44) => {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setHeight(el.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (height === null || height === 0) return { ref, shown: total };
  const all = Math.floor(height / rowHeight);
  if (total <= all) return { ref, shown: total };
  return { ref, shown: Math.max(1, Math.floor((height - moreHeight) / rowHeight)) };
};
