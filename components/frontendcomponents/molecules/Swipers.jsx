"use client";
import { useState, useRef } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, EffectCoverflow } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import Image from "next/image";
import MonthlyDonorCard from "./MonthlyDonorCard";
import FundraisersCard from "./FundraisersCard";
import PartnersCard from "./PartnersCard";
import JourneysCard from "./JourneysCard";
import BlogsCard from "./BlogsCard";
import NgoCard from "./NgoCard";
import TestimonialsCard from "../pages/NgoDetailPage/TestimonialsCard";
import NgoHomeCard from "./NgoHomeCard";
import NgoTestimonialsCard from "./NgoTestimonialsCard";
import ValuesCards from "../pages/AboutUs/ValuesCards";
import WhyChooseCard from "./WhyChooseCard";
import HeroSliderCard from "../pages/HomePage/HeroSliderCard";

const Swipers = ({
  onSlideClick,
  activeTab,

  className = "",
  spaceBetween = 0,
  slidesPerView = 1,
  breakpoints = {},
  imageWidth = 69,
  imageHeight = 69,
  data = [],
  autoplay,
  disableOnInteraction = false,
  pauseOnMouseEnter = false,
  effectcoverflow = false,
  coverflowConfig = {},
  loop,
  speed,
  pagination = false,
  paginationType = "progressbar",
  navigation = false,
  swiperSlideCard,
  swiperNavBtn,
  swiperNavClass,
  SwiperPaginationClass,
  centeredSlides = false,
  delay = 0,
  enableFancybox = false,
  fancyboxGroup = "gallery",
  allowTouchMove = true,
}) => {
  const [isLocked, setIsLocked] = useState(false);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);

  const [swiperInstance, setSwiperInstance] = useState(null);
  const paginationRef = useRef(null);
  const modules = [];
  const updateNavigation = (swiper) => {
    setIsLocked(swiper.isLocked);
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  if (effectcoverflow) modules.push(EffectCoverflow);
  if (autoplay) modules.push(Autoplay);
  if (pagination) modules.push(Pagination);

  const handleMouseEnter = () => {
    if (!pauseOnMouseEnter || !swiperInstance) return;
    swiperInstance.autoplay?.stop();
    const wrapper = swiperInstance.wrapperEl;
    if (wrapper) {
      const computedTransform = window.getComputedStyle(wrapper).transform;
      wrapper.style.transitionDuration = "0ms";
      wrapper.style.transform = computedTransform;
    }
    swiperInstance.animating = false;
  };

  const handleMouseLeave = () => {
    if (!pauseOnMouseEnter || !swiperInstance) return;
    const wrapper = swiperInstance.wrapperEl;
    if (wrapper) {
      wrapper.style.transitionDuration = "";
    }
    swiperInstance.animating = false;
    swiperInstance.autoplay?.start();
  };

  return (
    <>
      <div
        className="swiper-group"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <Swiper
          modules={modules}
          spaceBetween={spaceBetween}
          slidesPerView={slidesPerView}
          breakpoints={breakpoints}
          centeredSlides={centeredSlides}
          allowTouchMove={allowTouchMove}
          className={className}
          loop={loop}
          speed={speed}
          autoplay={
            autoplay
              ? {
                  delay,
                  disableOnInteraction,
                  reverseDirection: false,
                  pauseOnMouseEnter,
                }
              : false
          }
          effect={effectcoverflow ? "coverflow" : "slide"}
          coverflowEffect={effectcoverflow ? coverflowConfig : undefined}
          navigation={false}
          onSwiper={setSwiperInstance}

          preventClicks={true}
          preventClicksPropagation={true}
          onSlideClick={(swiper) => {
            const clickedItem = data[swiper.clickedIndex];
            if (clickedItem) {
              onSlideClick?.(clickedItem);
            }
          }}

          pagination={
            pagination
              ? {
                  type: paginationType,
                  clickable: true,
                  el: paginationRef.current,
                }
              : false
          }
          onBeforeInit={(swiper) => {
            if (pagination && paginationRef.current) {
              swiper.params.pagination.el = paginationRef.current;
            }
          }}

          onInit={(swiper) => {
            updateNavigation(swiper);
          }}
          onResize={(swiper) => {
            updateNavigation(swiper);
          }}
          onSlidesLengthChange={(swiper) => {
            updateNavigation(swiper);
          }}
          onSlideChange={(swiper) => {
            updateNavigation(swiper);
          }}
        >
          {data.map((item, index) => {
            const isVideo =
              item.isVideo ||
              /\.(mp4|webm|ogg|mov|m4v|avi|mkv)(?:[?#].*)?$/i.test(
                item.figureImageSrc || "",
              );
            return (
              <SwiperSlide key={index}>
                {swiperSlideCard === "MonthlyDonor" ? (
                  <MonthlyDonorCard {...item} />
                ) : swiperSlideCard === "FundraisersCard" ? (
                  <FundraisersCard {...item} />
                ) : swiperSlideCard === "PartnersCard" ? (
                  <PartnersCard {...item} />
                ) : swiperSlideCard === "JourneysCard" ? (
                  <JourneysCard {...item} />
                ) : swiperSlideCard === "BlogsCard" ? (
                  <BlogsCard {...item} />
                ) : swiperSlideCard === "NgoCard" ? (
                  <NgoCard {...item} />
                ) : swiperSlideCard === "NgoHomeCard" ? (
                  <NgoHomeCard {...item} />
                ) : swiperSlideCard === "ValuesCards" ? (
                  <ValuesCards {...item} />
                ) : swiperSlideCard === "TestimonialsCard" ? (
                  <TestimonialsCard {...item} />
                ) : swiperSlideCard === "NgoTestimonialsCard" ? (
                  <NgoTestimonialsCard {...item} />
                ) : swiperSlideCard === "WhyChooseCard" ? (
                  <WhyChooseCard {...item} />
                ) : swiperSlideCard === "HeroSliderCard" ? (
                  <HeroSliderCard {...item} />
                ) : enableFancybox ? (
                  <a
                    href={item.figureImageSrc}
                    data-fancybox={fancyboxGroup}
                    data-caption={item.caption || item.heading || ""}
                    data-type={isVideo ? "html5video" : undefined}
                    data-autoplay={isVideo ? "true" : undefined}
                    data-html5video-format={isVideo ? "video/mp4" : undefined}
                    style={{ display: "block" }}
                    onClick={(e) => {
                      if (swiperInstance?.isDragging) {
                        e.preventDefault();
                      }
                    }}
                  >
                    <figure className={isVideo ? "video-figure" : ""}>
                      {isVideo ? (
                        <div className="video-thumb-wrapper">
                          <video
                            src={item.figureImageSrc}
                            muted
                            playsInline
                            preload="metadata"
                          />
                          <span className="play-btn-overlay">
                            <svg
                              width="44"
                              height="44"
                              viewBox="0 0 44 44"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <circle
                                cx="22"
                                cy="22"
                                r="22"
                                fill="rgba(0, 0, 0, 0.6)"
                              />
                              <path d="M18 14L30 22L18 30V14Z" fill="#FFFFFF" />
                            </svg>
                          </span>
                        </div>
                      ) : (
                        <Image
                          src={item.figureImageSrc}
                          width={imageWidth}
                          height={imageHeight}
                          alt={item.caption || item.heading || "figure image"}
                          unoptimized
                        />
                      )}
                    </figure>

                    {(item.heading || item.description || item.caption) && (
                      <figcaption>
                        {item.heading && <h4>{item.heading}</h4>}
                        {item.caption && (
                          <p className="caption">{item.caption}</p>
                        )}
                        {item.description && <p>{item.description}</p>}
                      </figcaption>
                    )}
                  </a>
                ) : (
                  <>
                    <div
                      onClick={() => onSlideClick?.(item)}
                      className={activeTab === item.dataTab ? "active" : ""}
                      style={{ cursor: "pointer" }}
                    >
                      <figure className={isVideo ? "video-figure" : ""}>
                        {isVideo ? (
                          <div className="video-thumb-wrapper">
                            <video
                              src={item.figureImageSrc}
                              muted
                              playsInline
                              preload="metadata"
                            />
                            <span className="play-btn-overlay">
                              <svg
                                width="44"
                                height="44"
                                viewBox="0 0 44 44"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <circle
                                  cx="22"
                                  cy="22"
                                  r="22"
                                  fill="rgba(0, 0, 0, 0.6)"
                                />
                                <path
                                  d="M18 14L30 22L18 30V14Z"
                                  fill="#FFFFFF"
                                />
                              </svg>
                            </span>
                          </div>
                        ) : (
                          <Image
                            src={item.figureImageSrc}
                            width={imageWidth}
                            height={imageHeight}
                            alt={item.caption || item.heading || "figure image"}
                            unoptimized
                          />
                        )}
                      </figure>

                      {(item.heading || item.description || item.caption) && (
                        <figcaption>
                          {item.heading && <h4>{item.heading}</h4>}
                          {item.caption && (
                            <p className="caption">{item.caption}</p>
                          )}
                          {item.description && <p>{item.description}</p>}
                        </figcaption>
                      )}
                    </div>
                  </>
                )}
              </SwiperSlide>
            );
          })}
        </Swiper>
        {(pagination || navigation) && (
          <div className="custom-pagination">
            {pagination && (
              <div
                className={`swiper-pagination ${SwiperPaginationClass || ""}`}
                ref={paginationRef}
              ></div>
            )}

            {navigation && (
              <div
                className={`swiper-nav ${swiperNavClass} ${isLocked ? "swiper-nav-disabled" : ""}`}
              >
                <button
                  className={`swiper-nav-prev ${swiperNavBtn} ${isBeginning ? "disabled" : ""}`}
                  onClick={() => !isBeginning && swiperInstance?.slidePrev()}
                  disabled={isBeginning}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="48"
                    height="48"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fill="#173254"
                      d="m4 10l9 9l1.4-1.5L7 10l7.4-7.5L13 1z"
                    />
                  </svg>
                </button>
                <button
                  className={`swiper-nav-next ${swiperNavBtn} ${isEnd ? "disabled" : ""}`}
                  onClick={() => !isEnd && swiperInstance?.slideNext()}
                  disabled={isEnd}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="48"
                    height="48"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fill="#173254"
                      d="M7 1L5.6 2.5L13 10l-7.4 7.5L7 19l9-9z"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default Swipers;
