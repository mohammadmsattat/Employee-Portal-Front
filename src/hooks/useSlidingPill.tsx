import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * The black pill that glides to the active tab (like the menu in the reference video).
 * Put `ref={box}` on a `relative` container, `ref={setItem(key)}` on each tab, and `{indicator}` first inside the container.
 * Active tabs only change their text colour; the pill is what carries the background.
 */
export const useSlidingPill = (activeKey: string | undefined) => {
  const box = useRef<HTMLElement | null>(null);
  const items = useRef<Record<string, HTMLElement | null>>({});
  const [rect, setRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  const measure = useCallback(() => {
    const el = activeKey ? items.current[activeKey] : null;
    setRect(el ? { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight } : null);
  }, [activeKey]);

  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    window.addEventListener("resize", measure);
    // web fonts change the tab widths after the first paint
    const frame = requestAnimationFrame(measure);
    (document as any).fonts?.ready?.then(measure);
    const observer = typeof ResizeObserver !== "undefined" && box.current ? new ResizeObserver(measure) : null;
    if (observer && box.current) observer.observe(box.current);
    // each tab too: a tab that is measured before its text is laid out reports a width of 0
    if (observer) Object.values(items.current).forEach((el) => el && observer.observe(el));
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [measure]);

  const setItem = (key: string) => (el: HTMLElement | null) => {
    items.current[key] = el;
  };

  const indicator = rect ? (
    <span
      aria-hidden
      className="pointer-events-none absolute rounded-full bg-primary shadow-pill transition-[left,top,width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
      style={rect}
    />
  ) : null;

  return { box, setItem, indicator };
};
