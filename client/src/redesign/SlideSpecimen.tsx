import { useLayoutEffect, useRef, useState } from "react";
import type { ProjectItem, SlideSpecimenFrame } from "./projects";

// The specimens contain static markup only. Keep their original layout viewport
// even on small screens and switch sections without navigating the frame.
export function SlideCanvas({
  src,
  index,
  alt,
}: {
  src: string;
  index: number;
  alt: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);

  useLayoutEffect(() => {
    const iframe = frame.current!;
    const observer = new ResizeObserver(([entry]) => {
      iframe.style.transform = `scale(${entry.contentRect.width / 1440})`;
    });
    observer.observe(iframe.parentElement!);
    return () => observer.disconnect();
  }, []);

  function showSlide() {
    const iframe = frame.current;
    if (!iframe?.contentDocument) return;
    const slides =
      iframe.contentDocument.querySelectorAll<HTMLElement>("section.slide");
    slides.forEach((slide, i) => {
      slide.hidden = i !== index;
    });
    if (slides[index]) iframe.style.visibility = "visible";
  }
  useLayoutEffect(showSlide, [index]);

  return (
    <div className="slide-canvas" role="img" aria-label={alt}>
      <iframe
        ref={frame}
        src={src}
        title={alt}
        sandbox="allow-same-origin"
        aria-hidden="true"
        tabIndex={-1}
        loading="lazy"
        width="1440"
        height="810"
        onLoad={showSlide}
      />
    </div>
  );
}

export function SlideSpecimen({
  work,
  onZoom,
}: {
  work: ProjectItem;
  onZoom: (
    frame: SlideSpecimenFrame,
    index: number,
    trigger: HTMLButtonElement
  ) => void;
}) {
  const slides = work.slides || [];
  const [index, setIndex] = useState(work.defaultSlideIndex ?? 0);
  const current = slides[index] || slides[0];
  const tabs = useRef<HTMLDivElement>(null);
  const zoom = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const strip = tabs.current;
    const active = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!strip || !active) return;
    const offset =
      active.getBoundingClientRect().left - strip.getBoundingClientRect().left;
    if (offset < 0 || offset + active.offsetWidth > strip.clientWidth)
      strip.scrollLeft += offset - (strip.clientWidth - active.offsetWidth) / 2;
  }, [index]);

  function selectSlide(nextIndex: number) {
    const normalized = (nextIndex + slides.length) % slides.length;
    if (normalized === index) return;
    setIndex(normalized);
  }

  if (!current || !work.embed) return null;

  return (
    <div
      className="slide-specimen"
      onKeyDown={event => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          selectSlide(index - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          selectSlide(index + 1);
        }
      }}
    >
      <div
        className="slide-specimen-stage"
        onClick={() => zoom.current?.click()}
      >
        <SlideCanvas src={work.embed} index={index} alt={current.alt} />
      </div>

      <div
        className="slide-specimen-bar"
        role="toolbar"
        aria-label={`${work.name}の抜粋スライド切替`}
      >
        <div
          ref={tabs}
          className="slide-specimen-tabs"
          role="group"
          aria-label="抜粋スライド"
        >
          {slides.map((frame, i) => (
            <button
              key={frame.id}
              type="button"
              className="slide-specimen-tab"
              aria-label={frame.label}
              aria-pressed={i === index}
              onClick={() => selectSlide(i)}
            >
              <span className="slide-specimen-dot" aria-hidden="true" />
              <span className="slide-tab-label">{frame.label}</span>
              <span className="slide-tab-number" aria-hidden="true">
                {frame.page.split(" ")[0]}
              </span>
            </button>
          ))}
        </div>
        <div className="slide-specimen-stepper">
          <span className="slide-specimen-page" aria-live="polite">
            <span className="slide-page-label">{current.label}</span>
            <span className="slide-page-number">{current.page}</span>
          </span>
          <button
            type="button"
            className="slide-specimen-step"
            aria-label="前の抜粋スライド"
            onClick={() => selectSlide(index - 1)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="m14.5 6.5-5.5 5.5 5.5 5.5"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            className="slide-specimen-step"
            aria-label="次の抜粋スライド"
            onClick={() => selectSlide(index + 1)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="m9.5 6.5 5.5 5.5-5.5 5.5"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            ref={zoom}
            className="slide-specimen-zoom"
            aria-label={`${work.name}（${current.label}）のスライドを拡大`}
            onClick={event => onZoom(current, index, event.currentTarget)}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
