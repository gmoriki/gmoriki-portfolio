import { useEffect, useRef, useState } from "react";
import { projects as works, type ProjectItem } from "./projects";
import {
  Arrow,
  Footer,
  LabWordmark,
  Navigation,
  Wordmark,
  type WordmarkTypeface,
} from "./site";
import { sitePaths } from "./site-paths";
import { GreenTerm, ReadingScope, ScrollInk } from "./green-interactions";
import { ToolPicture } from "./ToolPicture";
import { SlideCanvas, SlideSpecimen } from "./SlideSpecimen";
import { ContactSection } from "./ContactSection";

type ZoomTarget = {
  work: ProjectItem;
  slideIndex: number;
};

export function HomePage({ typeface }: { typeface?: WordmarkTypeface }) {
  const [zoom, setZoom] = useState<ZoomTarget | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const lastTrigger = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!zoom) return;
    if (!modal.current?.open) {
      modal.current?.showModal();
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [zoom]);

  function closeImage() {
    modal.current?.close();
  }

  function onClosed() {
    setZoom(null);
    lastTrigger.current?.focus();
  }

  const activeWork = zoom?.work || null;
  const activeSlides = activeWork?.slides || null;
  const activeFrame =
    activeSlides && zoom ? activeSlides[zoom.slideIndex] : null;

  function stepZoomSlide(delta: number) {
    if (!zoom || !activeSlides) return;
    const next =
      (zoom.slideIndex + delta + activeSlides.length) % activeSlides.length;
    setZoom({ work: zoom.work, slideIndex: next });
  }

  return (
    <div className="green-site">
      <a className="skip-link" href="#main">
        本文へ
      </a>
      <Navigation current="home" />
      <main id="main">
        <section className="hero" id="top" aria-labelledby="hero-title">
          <ReadingScope className="green-hero-reading">
            <div className="hero-identity">
              <Wordmark
                face={typeface}
                className="masthead"
                id="hero-wordmark"
                interactive
              />
            </div>
            <div className="hero-bottom">
              <div className="hero-copy">
                <h1 id="hero-title">
                  職場としての大学に、
                  <br />
                  <GreenTerm topic="learning">AI人材育成</GreenTerm>を。
                </h1>
              </div>
              <div className="hero-description">
                <p>
                  大学で働く人の<GreenTerm topic="learning">学び</GreenTerm>と、
                  <br className="desktop-break" />
                  組織の<GreenTerm topic="governance">AIガバナンス</GreenTerm>
                  を支援しています。
                </p>
              </div>
            </div>
          </ReadingScope>
        </section>

        <section className="works" id="works" aria-labelledby="works-title">
          <div className="section-intro">
            <h2 id="works-title">
              <ScrollInk>Works</ScrollInk>
            </h2>
            <a className="text-link" href={sitePaths.works}>
              すべてのWorks
              <Arrow />
            </a>
          </div>
          {works.map(work => (
            <article className={`project project-${work.id}`} key={work.id}>
              <div className="project-caption">
                <div>
                  <h3
                    className={
                      work.mark ? "project-heading-with-mark" : undefined
                    }
                  >
                    {work.mark && (
                      <img
                        src={work.mark}
                        alt=""
                        width="34"
                        height="34"
                        className="project-mark"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {work.id === "governance" ? (
                        <>
                          <span className="title-unit">
                            生成AIと共存する時代の
                          </span>
                          <span className="title-unit">大学ガバナンス</span>
                        </>
                      ) : work.id === "hokudai-learning" ? (
                        <>
                          <span className="title-unit">AIができることを</span>
                          <span className="title-unit">人はなぜ学ぶのか</span>
                        </>
                      ) : (
                        work.name
                      )}
                    </span>
                  </h3>
                  <p className="project-description">{work.description}</p>
                </div>
                <div className="project-links">
                  <p>
                    {work.role}
                    {work.year && (
                      <span className="tabular-nums">{work.year}</span>
                    )}
                  </p>
                  <a
                    className="text-link"
                    href={work.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {work.action}
                    <Arrow />
                  </a>
                </div>
              </div>

              {work.slides ? (
                <SlideSpecimen
                  work={work}
                  onZoom={(_, slideIndex, trigger) => {
                    lastTrigger.current = trigger;
                    setZoom({ work, slideIndex });
                  }}
                />
              ) : (
                <button
                  type="button"
                  className="project-visual"
                  aria-label={`${work.name}の実物画像を拡大`}
                  onClick={event => {
                    lastTrigger.current = event.currentTarget;
                    setZoom({ work, slideIndex: 0 });
                  }}
                >
                  <ToolPicture work={work} />
                  <span className="image-hint" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path
                        d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </button>
              )}
            </article>
          ))}
        </section>

        <section className="about" id="about" aria-labelledby="about-title">
          <h2 id="about-title">
            知恵は、
            <br />
            <ScrollInk marker>共有財にする。</ScrollInk>
          </h2>
          <div className="about-copy">
            <p className="about-lead">
              AIとヒトが共に働く環境をつくり、
              <br />
              大学という「場」の価値を守りたい。
            </p>
            <p>
              私立大学・国立大学での実務を経て、現在は会社員として働きながら、gmorikiとして大学のAI活用を支援しています。
            </p>
            <p>
              一人の使い方から、チームの仕事、組織の判断まで。現場で試したことを教材や道具にし、次の人が使えるかたちで公開しています。
            </p>
            <p className="signature">
              森木銀河<span>Ginga Moriki</span>
            </p>
            <div className="about-links">
              <a className="text-link" href={sitePaths.profile}>
                プロフィール・経歴
                <Arrow />
              </a>
              <a
                className="text-link about-lab-link"
                href="https://lab.gmoriki.com/"
                target="_blank"
                rel="noreferrer"
              >
                <span className="about-lab-link__label">
                  <LabWordmark size="inline" />
                  <span className="about-lab-link__sub">公開実験場</span>
                </span>
                <Arrow />
              </a>
              <a
                className="text-link"
                href="https://note.com/pogohopper8/n/n78de40126bde"
                target="_blank"
                rel="noreferrer"
              >
                AI時代の大学ガバナンスについての論考
                <Arrow />
              </a>
            </div>
          </div>
        </section>

        <ContactSection />
      </main>
      <Footer />

      <dialog
        ref={modal}
        className="image-dialog"
        aria-labelledby="image-title"
        onClose={onClosed}
        onKeyDown={event => {
          if (!activeSlides) return;
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            stepZoomSlide(-1);
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            stepZoomSlide(1);
          }
        }}
        onClick={event => {
          if (event.target === event.currentTarget) closeImage();
        }}
      >
        {activeWork && (
          <>
            <div className="dialog-bar">
              <div>
                <h2 id="image-title">{activeWork.name}</h2>
                {activeFrame && (
                  <p className="dialog-sub" aria-live="polite">
                    <span className="tabular-nums">{activeFrame.page}</span>
                    <span>{activeFrame.label}</span>
                  </p>
                )}
              </div>
              <div className="dialog-controls">
                {activeSlides && (
                  <>
                    <button
                      type="button"
                      className="dialog-step"
                      aria-label="前の抜粋スライド"
                      onClick={() => stepZoomSlide(-1)}
                    >
                      ‹ 前へ
                    </button>
                    <button
                      type="button"
                      className="dialog-step"
                      aria-label="次の抜粋スライド"
                      onClick={() => stepZoomSlide(1)}
                    >
                      次へ ›
                    </button>
                  </>
                )}
                <button
                  type="button"
                  autoFocus
                  onClick={closeImage}
                  aria-label="画像を閉じる"
                >
                  閉じる <span aria-hidden="true">×</span>
                </button>
              </div>
            </div>
            {activeFrame && activeWork.embed && zoom ? (
              <SlideCanvas
                src={activeWork.embed}
                index={zoom.slideIndex}
                alt={activeFrame.alt}
              />
            ) : (
              <>
                <p className="pan-hint">画像は横にスクロールできます。</p>
                <div
                  className="image-viewport"
                  tabIndex={0}
                  role="region"
                  aria-label="作品画像。横にスクロールして閲覧"
                >
                  <img src={activeWork.image} alt={activeWork.alt} />
                </div>
              </>
            )}
            <a
              className="text-link"
              href={activeWork.href}
              target="_blank"
              rel="noreferrer"
            >
              {activeWork.action}
              <Arrow />
            </a>
          </>
        )}
      </dialog>
    </div>
  );
}
