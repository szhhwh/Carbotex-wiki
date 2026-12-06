import { useEffect, useRef } from "react";
import { NavbarArtwork } from "./NavbarArtwork";
import styles from "./navbar-scroll-progress.module.css";

export function NavbarScrollProgress() {
  const fillRef = useRef<HTMLSpanElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fill = fillRef.current;
    const marker = markerRef.current;
    const track = marker?.closest("header");
    if (!fill || !marker || !track) return;

    let frame = 0;
    let needsMeasure = true;
    let trackWidth = 0;
    let travelDistance = 0;
    let initialCenter = 0;
    let scrollableHeight = 0;
    let lastProgress = NaN;

    const updatePosition = () => {
      frame = 0;

      if (needsMeasure) {
        needsMeasure = false;
        lastProgress = NaN;
        trackWidth = track.clientWidth;
        const { offsetLeft, offsetWidth } = marker;
        travelDistance = Math.max(trackWidth - offsetLeft - offsetWidth, 0);
        initialCenter = offsetLeft + offsetWidth / 2;
        scrollableHeight = Math.max(
          document.documentElement.scrollHeight - window.innerHeight,
          0,
        );
      }

      const progress = scrollableHeight
        ? Math.min(Math.max(window.scrollY / scrollableHeight, 0), 1)
        : 0;
      if (progress === lastProgress) return;
      lastProgress = progress;

      const travel = progress * travelDistance;
      const remaining = Math.max(trackWidth - initialCenter - travel, 0);
      marker.style.transform = `translate3d(${travel}px, -50%, 0)`;
      fill.style.transform = `scaleX(${trackWidth ? remaining / trackWidth : 1})`;
    };

    const scheduleUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updatePosition);
    };
    const scheduleMeasure = () => {
      needsMeasure = true;
      scheduleUpdate();
    };

    updatePosition();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleMeasure);

    const resizeObserver = new ResizeObserver(scheduleMeasure);
    resizeObserver.observe(document.documentElement);
    resizeObserver.observe(document.body);
    resizeObserver.observe(track);
    resizeObserver.observe(marker);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleMeasure);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <>
      <span
        ref={fillRef}
        className={styles.fill}
        data-nav-progress-fill
        aria-hidden="true"
      />
      <span
        ref={markerRef}
        className={styles.marker}
        data-nav-scroll-marker
        aria-hidden="true"
      >
        <NavbarArtwork className={styles.artwork} />
      </span>
    </>
  );
}
