import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Reports whether the referenced element has come within `rootMargin` of the
 * viewport. It latches: once the element has been seen it stays "in view", so
 * content mounted on first sight is never unmounted when scrolling away.
 */
export function useInView<T extends Element>(
  rootMargin = "0px",
): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  // Without IntersectionObserver there is nothing to wait for: render at once.
  const [inView, setInView] = useState(
    () => typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    const element = ref.current;
    if (inView || !element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [inView, rootMargin]);

  return [ref, inView];
}
