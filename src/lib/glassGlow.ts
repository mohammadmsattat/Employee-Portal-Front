// Glass cards catch a soft light that follows the mouse. Only the card under the pointer glows.
// The look itself is in index.css (.surface); this only tells it where the pointer is.
let active: HTMLElement | null = null;
let frame = 0;

const clear = () => {
  if (!active) return;
  active.style.removeProperty("--mx");
  active.style.removeProperty("--my");
  active = null;
};

export const startGlassGlow = () => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const card = (event.target as HTMLElement | null)?.closest?.(".surface") as HTMLElement | null;
        if (card !== active) clear();
        if (!card) return;
        const box = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - box.left}px`);
        card.style.setProperty("--my", `${event.clientY - box.top}px`);
        active = card;
      });
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", clear);
};
