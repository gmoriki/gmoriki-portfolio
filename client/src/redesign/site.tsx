import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { sitePaths } from "./site-paths";
import { moveGreenInk, PointerInk } from "./green-interactions";

export type WordmarkTypeface = {
  family: string;
  weight: number;
  tracking: string;
  fontVariationSettings?: string;
};

export const contactAvailability =
  "2027年1月現在、新しいご依頼に対応できる時間が限られております。お返事までお待たせすることや、せっかくお声がけいただいても、内容によってはお引き受けできないことがあり、申し訳ありません。単発の研修は2027年2月以降、継続的なご支援は2027年度以降を目安にご相談いただけますと幸いです。";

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

const LAB_TILES = [
  {
    key: "g",
    gw: 21,
    gh: 28,
    tilt: "-2deg",
    tone: "",
    d: "M19.7 4Q21 4 21 5.3L21 7.7Q21 9 19.7 9L18.6 9Q18 9 18 9.6L18 26.7Q18 28 16.7 28L1.3 28Q0 28 0 26.7L0 24.3Q0 23 1.3 23L12.4 23Q13 23 13 22.4L13 18.6Q13 18 12.4 18L1.3 18Q0 18 0 16.7L0 5.3Q0 4 1.3 4ZM5.6 9Q5 9 5 9.6L5 13.4Q5 14 5.6 14L12.4 14Q13 14 13 13.4L13 9.6Q13 9 12.4 9Z",
  },
  {
    key: "m",
    gw: 23,
    gh: 20,
    tilt: "1.5deg",
    tone: "",
    d: "M18 5.6Q18 5 17.4 5L14.6 5Q14 5 14 5.6L14 18.7Q14 20 12.7 20L10.3 20Q9 20 9 18.7L9 5.6Q9 5 8.4 5L5.6 5Q5 5 5 5.6L5 18.7Q5 20 3.7 20L1.3 20Q0 20 0 18.7L0 1.3Q0 0 1.3 0L21.7 0Q23 0 23 1.3L23 18.7Q23 20 21.7 20L19.3 20Q18 20 18 18.7Z",
  },
  {
    key: "o",
    gw: 18,
    gh: 20,
    tilt: "-1.2deg",
    tone: "",
    d: "M13 5.6Q13 5 12.4 5L5.6 5Q5 5 5 5.6L5 14.4Q5 15 5.6 15L12.4 15Q13 15 13 14.4ZM16.7 0Q18 0 18 1.3L18 18.7Q18 20 16.7 20L1.3 20Q0 20 0 18.7L0 1.3Q0 0 1.3 0Z",
  },
  {
    key: "r",
    gw: 16,
    gh: 20,
    tilt: "2deg",
    tone: "",
    d: "M14.7 0Q16 0 16 1.3L16 7.7Q16 9 14.7 9L12.3 9Q11 9 11 7.7L11 5.6Q11 5 10.4 5L5.6 5Q5 5 5 5.6L5 18.7Q5 20 3.7 20L1.3 20Q0 20 0 18.7L0 1.3Q0 0 1.3 0Z",
  },
  {
    key: "i1",
    gw: 6,
    gh: 20,
    tilt: "-2.4deg",
    tone: "is-sun",
    d: "M4.7 0Q6 0 6 1.3L6 4.7Q6 6 4.7 6L1.3 6Q0 6 0 4.7L0 1.3Q0 0 1.3 0ZM4.7 9Q6 9 6 10.3L6 18.7Q6 20 4.7 20L1.3 20Q0 20 0 18.7L0 10.3Q0 9 1.3 9Z",
  },
  {
    key: "k",
    gw: 18,
    gh: 20,
    tilt: "1.4deg",
    tone: "",
    d: "M3.7 0Q5 0 5 1.3L5 6.4Q5 7 5.6 7L8.4 7Q9 7 9 6.4L9 5.3Q9 4 10.3 4L11.4 4Q12 4 12 3.4L12 1.3Q12 0 13.3 0L16.7 0Q18 0 18 1.3L18 4.7Q18 6 16.7 6L14.6 6Q14 6 14 6.6L14 7.7Q14 9 12.7 9L10.6 9Q10 9 10 9.6L10 10.4Q10 11 10.6 11L12.7 11Q14 11 14 12.3L14 13.4Q14 14 14.6 14L16.7 14Q18 14 18 15.3L18 18.7Q18 20 16.7 20L13.3 20Q12 20 12 18.7L12 16.6Q12 16 11.4 16L10.3 16Q9 16 9 14.7L9 13.6Q9 13 8.4 13L5.6 13Q5 13 5 13.6L5 18.7Q5 20 3.7 20L1.3 20Q0 20 0 18.7L0 1.3Q0 0 1.3 0Z",
  },
  {
    key: "i2",
    gw: 6,
    gh: 20,
    tilt: "2.2deg",
    tone: "is-sun",
    d: "M4.7 0Q6 0 6 1.3L6 4.7Q6 6 4.7 6L1.3 6Q0 6 0 4.7L0 1.3Q0 0 1.3 0ZM4.7 9Q6 9 6 10.3L6 18.7Q6 20 4.7 20L1.3 20Q0 20 0 18.7L0 10.3Q0 9 1.3 9Z",
  },
  {
    key: "ra",
    gw: 22,
    gh: 24,
    tilt: "-1.8deg",
    tone: "is-green",
    d: "M4.3 5Q3 5 3 3.7L3 1.3Q3 0 4.3 0L17.7 0Q19 0 19 1.3L19 3.7Q19 5 17.7 5ZM16 22.7Q16 24 14.7 24L6.3 24Q5 24 5 22.7L5 20.3Q5 19 6.3 19L12.4 19Q13 19 13 18.4L13 16.3Q13 15 14.3 15L16.4 15Q17 15 17 14.4L17 13.6Q17 13 16.4 13L1.3 13Q0 13 0 11.7L0 9.3Q0 8 1.3 8L20.7 8Q22 8 22 9.3L22 16Q22 17 21 17L20.6 17Q20 17 20 17.6L20 18.7Q20 20 18.7 20L16.6 20Q16 20 16 20.6Z",
  },
  {
    key: "bo",
    gw: 26,
    gh: 24,
    tilt: "2deg",
    tone: "is-rose",
    d: "M13 6.4Q13 7 13.6 7L20.7 7Q22 7 22 8.3L22 10.7Q22 12 20.7 12L13.6 12Q13 12 13 12.6L13 22.7Q13 24 11.7 24L9.3 24Q8 24 8 22.7L8 12.6Q8 12 7.4 12L1.3 12Q0 12 0 10.7L0 8.3Q0 7 1.3 7L7.4 7Q8 7 8 6.4L8 1.3Q8 0 9.3 0L11.7 0Q13 0 13 1.3ZM18.7 0Q20 0 20 1.3L20 2.7Q20 4 18.7 4L17.3 4Q16 4 16 2.7L16 1.3Q16 0 17.3 0ZM3.7 15Q5 15 5 16.3L5 20.7Q5 22 3.7 22L1.3 22Q0 22 0 20.7L0 16.3Q0 15 1.3 15ZM17.3 22Q16 22 16 20.7L16 16.3Q16 15 17.3 15L19.7 15Q21 15 21 16.3L21 20.7Q21 22 19.7 22ZM23.3 4Q22 4 22 2.7L22 1.3Q22 0 23.3 0L24.7 0Q26 0 26 1.3L26 2.7Q26 4 24.7 4Z",
  },
] as const;

export function LabWordmark({
  size = "inline",
}: {
  size?: "heading" | "inline" | "compact";
}) {
  return (
    <span className={`lab-wordmark lab-wordmark--${size}`}>
      <span className="lab-wordmark__sr">gmorikiラボ</span>
      <span className="lab-wordmark__tiles" aria-hidden="true">
        <span className="lab-wordmark__row">
          {LAB_TILES.slice(0, 7).map(tile => (
            <span
              key={tile.key}
              className={`lab-tile${tile.tone ? ` ${tile.tone}` : ""}`}
              style={
                {
                  "--gw": tile.gw,
                  "--gh": tile.gh,
                  "--tilt": tile.tilt,
                } as CSSProperties
              }
            >
              <svg viewBox={`0 0 ${tile.gw} ${tile.gh}`}>
                <path fill="currentColor" d={tile.d} />
              </svg>
            </span>
          ))}
        </span>
        <span className="lab-wordmark__row">
          {LAB_TILES.slice(7).map(tile => (
            <span
              key={tile.key}
              className={`lab-tile${tile.tone ? ` ${tile.tone}` : ""}`}
              style={
                {
                  "--gw": tile.gw,
                  "--gh": tile.gh,
                  "--tilt": tile.tilt,
                } as CSSProperties
              }
            >
              <svg viewBox={`0 0 ${tile.gw} ${tile.gh}`}>
                <path fill="currentColor" d={tile.d} />
              </svg>
            </span>
          ))}
        </span>
      </span>
    </span>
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
        <p>© 2026–2027 gmoriki</p>
      </div>
      <div>
        <a href={sitePaths.profile}>プロフィール・経歴</a>
        <a
          className="footer-lab-link"
          href="https://lab.gmoriki.com/"
          target="_blank"
          rel="noreferrer"
        >
          <LabWordmark size="compact" />
        </a>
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
