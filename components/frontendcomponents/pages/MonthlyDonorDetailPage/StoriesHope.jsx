"use client";
import "@/uploads/styles/monthly-donar-listing/monthly-donar-listing.css"
import { useEffect, useRef, useState } from "react";

const StoriesHope = ({ stories }) => {
  const swiperRef = useRef(null);
  const swiperInstanceRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js";
    script.onload = () => initSwiper();
    document.head.appendChild(script);

    return () => {
      document.head.removeChild(script);
    };
  }, []);

  const initSwiper = () => {
    if (!swiperRef.current || !window.Swiper) return;

    const swiper = new window.Swiper(swiperRef.current, {
      direction: "vertical",
      centeredSlides: true,
      slidesPerView: 1.55,
      spaceBetween: 18,
      loop: true,
      speed: 560,
      grabCursor: true,
      on: {
        slideChange(sw) {
          const idx = sw.realIndex;
          setActiveIdx(idx);
          setAnimKey((k) => k + 1);
        },
      },
    });

    swiperInstanceRef.current = swiper;
  };

  const goNext = () => swiperInstanceRef.current?.slideNext();
  const goPrev = () => swiperInstanceRef.current?.slidePrev();

  const story = stories[activeIdx];

  return (
    <>
      <div className="soh-root">
        <div className="soh-wrap">
          <div className="soh-body">
            {/* ── Left: Vertical Swiper ── */}
            <div className="soh-swiper-col">
              <div className="swiper soh-swiper" ref={swiperRef}>
                <div className="swiper-wrapper">
                  {stories.map((s) => (
                    <div className="swiper-slide" key={s.id}>
                      <img src={s.image} alt={s.name} />
                      <div className="slide-gradient" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Vertical dots */}
              <div className="soh-dots">
                {stories.map((_, i) => (
                  <div
                    key={i}
                    className={`soh-dot ${i === activeIdx ? "active" : ""}`}
                  />
                ))}
              </div>
            </div>

            {/* ── Right: Description ── */}
            <div className="soh-content">
              <div className="soh-content-inner" key={animKey}>
                <p className="soh-desc">{story.description}</p>

                <div className="soh-person">
                  <div className="soh-bar" />
                  <div className="soh-info">
                    <span className="soh-name">{story.name}</span>
                    <span className="soh-age">{story.age}</span>
                  </div>
                  {stories.length > 1 && (
                    <div className="soh-nav">
                      <button className="soh-btn" onClick={goPrev} aria-label="Previous">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="15 18 9 12 15 6" />
                        </svg>
                      </button>
                      <button className="soh-btn" onClick={goNext} aria-label="Next">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default StoriesHope