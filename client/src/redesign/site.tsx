import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { sitePaths } from "./site-paths";
import { moveGreenInk, PointerInk } from "./green-interactions";

export type WordmarkTypeface = {
  family: string;
  weight: number;
  tracking: string;
  fontVariationSettings?: string;
};

export const contactAvailability =
  "2026年12月現在、新しいご依頼に対応できる時間が限られております。お返事までお待たせすることや、せっかくお声がけいただいても、内容によってはお引き受けできないことがあり、申し訳ありません。単発の研修は2027年1月以降、継続的なご支援は2027年度以降を目安にご相談いただけますと幸いです。";

const defaultTypeface: WordmarkTypeface = {
  family: "Instrument Sans",
  weight: 600,
  tracking: "-.055em",
};

export function Wordmark({
  face = defaultTypeface,
  className = "",
  id,
  interactive = false,
}: {
  face?: WordmarkTypeface;
  className?: string;
  id?: string;
  interactive?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const letters = useRef<HTMLSpanElement>(null);
  const periodRef = useRef<HTMLElement>(null);
  const copyPeriodRef = useRef<HTMLElement>(null);
  const setting = face;

  useLayoutEffect(() => {
    let active = true;
    function fit() {
      if (!active || !box.current || !letters.current) return;
      letters.current.style.fontSize = "100px";
      const width = letters.current.getBoundingClientRect().width;
      if (width)
        letters.current.style.fontSize = `${(box.current.clientWidth / width) * 100}px`;
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box.current!);
    document.fonts
      .load(`${setting.weight} 100px "${setting.family}"`, "gmoriki")
      .then(fit)
      .catch(fit);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [setting]);

  // Tonari Design System signature motion: landing stamp on arrival, crisp hop on tap/enter.
  useEffect(() => {
    if (!interactive || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const curve = "cubic-bezier(0.22, 1, 0.36, 1)";
    const targets = [periodRef.current, copyPeriodRef.current].filter(
      (el): el is HTMLElement => Boolean(el)
    );
    letters.current?.animate(
      [
        { opacity: 0.4, transform: "translateY(2px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 180, easing: curve }
    );
    for (const dot of targets) {
      dot.animate(
        [
          { opacity: 0, transform: "translateY(-7px) scale(0.85)" },
          { opacity: 1, transform: "translateY(0) scale(1.12)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 240, delay: 110, fill: "backwards", easing: curve }
      );
    }
  }, [interactive]);

  function hopPeriod() {
    if (!interactive || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const curve = "cubic-bezier(0.22, 1, 0.36, 1)";
    for (const dot of [periodRef.current, copyPeriodRef.current]) {
      if (!dot) continue;
      dot.getAnimations().forEach(anim => anim.cancel());
      dot.animate(
        [
          { transform: "none" },
          { transform: "translateY(-3.5px) scale(1.14)" },
          { transform: "none" },
        ],
        { duration: 190, easing: curve }
      );
    }
  }

  return (
    <div
      id={id}
      ref={box}
      className={`wordmark ${className}`}
      aria-label="gmoriki"
      onClick={interactive ? hopPeriod : undefined}
      onPointerEnter={interactive ? hopPeriod : undefined}
    >
      <span
        ref={letters}
        className={interactive ? "green-pointer" : undefined}
        onPointerMove={interactive ? moveGreenInk : undefined}
        style={{
          fontFamily: `"${setting.family}", sans-serif`,
          fontWeight: setting.weight,
          letterSpacing: setting.tracking,
          fontOpticalSizing: "none",
          fontVariationSettings: setting.fontVariationSettings,
        }}
      >
        gmoriki
        <i ref={periodRef} className="wordmark-period" aria-hidden="true" />
        {interactive && (
          <span className="green-pointer-copy" aria-hidden="true">
            gmoriki
            <i
              ref={copyPeriodRef}
              className="wordmark-period"
              aria-hidden="true"
            />
          </span>
        )}
      </span>
    </div>
  );
}

// Unpublished studies still pass legacy flags. All links use the same glyph.
export function Arrow(_legacyFlags: Record<string, boolean>) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="arrow">
      <path
        d="M4 12h15M12 5l7 7-7 7"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Navigation({
  current,
}: {
  current?: "home" | "works" | "profile" | "type" | "identity" | "logo";
}) {
  const navigation = useRef<HTMLElement | null>(null);
  const [mastheadPassed, setMastheadPassed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const hideName = current === "home" && !mastheadPassed;

  useLayoutEffect(() => {
    if (!location.hash) return;
    const entry = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (entry && entry.type !== "navigate") return;
    const frame = requestAnimationFrame(() => {
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 12);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  useLayoutEffect(() => {
    if (current !== "home") return;
    const header = navigation.current;
    const masthead = document.getElementById("hero-wordmark");
    if (!header || !masthead) return;

    let intersection: IntersectionObserver | undefined;
    const observe = () => {
      const height = header.getBoundingClientRect().height;
      const update = (bottom: number) => setMastheadPassed(bottom <= height);
      update(masthead.getBoundingClientRect().bottom);
      intersection?.disconnect();
      intersection = new IntersectionObserver(
        ([entry]) => update(entry.boundingClientRect.bottom),
        { rootMargin: `-${height}px 0px 0px 0px`, threshold: 0 }
      );
      intersection.observe(masthead);
    };
    observe();
    const resize = new ResizeObserver(observe);
    resize.observe(header);
    return () => {
      intersection?.disconnect();
      resize.disconnect();
    };
  }, [current]);

  return (
    <header
      ref={element => {
        navigation.current = element;
      }}
      className={`navigation navigation--branded navigation--site${scrolled ? " navigation--scrolled" : ""}`}
    >
      <a
        className={`home-link identity-link${hideName ? " home-link--hidden" : ""}`}
        href={sitePaths.home}
        aria-label="森木銀河 gmoriki トップへ"
        aria-hidden={hideName || undefined}
        tabIndex={hideName ? -1 : undefined}
      >
        <span className="identity__brand">
          <PointerInk text="gmoriki" className="identity__handle" />
          <i
            className="wordmark-period wordmark-period--nav"
            aria-hidden="true"
          />
        </span>
      </a>
      <nav aria-label="メインナビゲーション">
        <a
          href={sitePaths.works}
          aria-current={current === "works" ? "page" : undefined}
        >
          Works
        </a>
        <a
          href={sitePaths.profile}
          aria-current={current === "profile" ? "page" : undefined}
        >
          About
        </a>
        <a href={`${sitePaths.home}#contact`}>Contact</a>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="footer-colophon">
        <a
          className="footer-brand"
          href={sitePaths.home}
          aria-label="gmoriki トップへ"
        >
          <img
            src="/gmoriki-wordmark-light.svg"
            alt="gmoriki"
            width="50"
            height="17"
          />
        </a>
        <p>© 2026 gmoriki</p>
      </div>
      <div>
        <a href={sitePaths.profile}>プロフィール・経歴</a>
        {/* Brand paths: Simple Icons (CC0), v16.0.0; Twitter bird: v11.15.0.
            https://github.com/simple-icons/simple-icons */}
        <span className="footer-socials">
          <a
            className="footer-social-link footer-social-link--note"
            href="https://note.com/pogohopper8"
            target="_blank"
            rel="noreferrer"
            aria-label="note（新しいタブで開く）"
            title="note"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M0 .279c4.623 0 10.953-.235 15.498-.117 6.099.156 8.39 2.813 8.468 9.374.077 3.71 0 14.335 0 14.335h-6.598c0-9.296.04-10.83 0-13.759-.078-2.578-.814-3.807-2.795-4.041-2.097-.235-7.975-.04-7.975-.04v17.84H0Z" />
            </svg>
          </a>
          <a
            className="footer-social-link"
            href="https://speakerdeck.com/gmoriki"
            target="_blank"
            rel="noreferrer"
            aria-label="Speaker Deck（新しいタブで開く）"
            title="Speaker Deck"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M10.025 13.875H4.687a4.688 4.688 0 0 1 0-9.375h6.227a1.875 1.875 0 0 1 0 3.75H4.592a.937.937 0 1 0 0 1.875h5.337a4.687 4.687 0 1 1 0 9.375H1.875a1.875 1.875 0 0 1 0-3.75h8.15a.938.938 0 0 0 0-1.875zM13.97 19.5a5.635 5.635 0 0 0 2.396-3.75h3.026a.93.93 0 0 0 .921-.938V9.189a.93.93 0 0 0-.921-.938h-5.497c.438-.498.704-1.155.704-1.875s-.266-1.377-.704-1.875h6.418C22.35 4.5 24 6.179 24 8.25v7.5c0 2.071-1.65 3.75-3.687 3.75H13.97z" />
            </svg>
          </a>
          <a
            className="footer-social-link"
            href="https://x.com/pogohopper8"
            target="_blank"
            rel="noreferrer"
            aria-label="X（旧Twitter、新しいタブで開く）"
            title="X（旧Twitter）"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M21.543 7.104c.015.211.015.423.015.636 0 6.507-4.954 14.01-14.01 14.01v-.003A13.94 13.94 0 0 1 0 19.539a9.88 9.88 0 0 0 7.287-2.041 4.93 4.93 0 0 1-4.6-3.42 4.916 4.916 0 0 0 2.223-.084A4.926 4.926 0 0 1 .96 9.167v-.062a4.887 4.887 0 0 0 2.235.616A4.928 4.928 0 0 1 1.67 3.148 13.98 13.98 0 0 0 11.82 8.292a4.929 4.929 0 0 1 8.39-4.49 9.868 9.868 0 0 0 3.128-1.196 4.941 4.941 0 0 1-2.165 2.724A9.828 9.828 0 0 0 24 4.555a10.019 10.019 0 0 1-2.457 2.549z" />
            </svg>
          </a>
        </span>
      </div>
    </footer>
  );
}
