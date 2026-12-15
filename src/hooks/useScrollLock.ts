// Keeps the page behind a full-screen panel still, and puts it back where it was.
import { useEffect } from "react";

export const useScrollLock = () => {
  useEffect(() => {
    const { body } = document;
    const y = window.scrollY;
    const before = { position: body.style.position, top: body.style.top, width: body.style.width };

    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.width = "100%";

    return () => {
      body.style.position = before.position;
      body.style.top = before.top;
      body.style.width = before.width;
      window.scrollTo(0, y);
    };
  }, []);
};
