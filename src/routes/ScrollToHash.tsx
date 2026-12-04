import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollToHash() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth";

    if (!hash) {
      window.scrollTo({ top: 0, behavior });
      return;
    }

    const id = hash.replace("#", "");

    const timeout = window.setTimeout(() => {
      const element = document.getElementById(id);

      if (element) {
        element.scrollIntoView({
          behavior,
          block: "start",
        });
      }
    }, 80);

    return () => window.clearTimeout(timeout);
  }, [pathname, hash]);

  return null;
}
