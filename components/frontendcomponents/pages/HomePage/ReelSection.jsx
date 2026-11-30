"use client";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import { useModalStore } from "@/store/modelStore";
import "swiper/css";
import "swiper/css/navigation";

export default function ReelSection() {
  const openVideo = useModalStore((state) => state.openVideo);
  return (
    <div className="reel_section sec-pad-all">
      <div className="container">
        <div className="heading">
          <h2>Our Impact</h2>
        </div>
        <div className="main_wrapper">
          <div className="swiper-nav center-full">
            <button className="swiper-prev reel-prev">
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
            <button className="swiper-next reel-next">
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
          <Swiper
            className="reel_slider"
            modules={[Navigation]}
            speed={1000}
            navigation={{
              prevEl: ".reel-prev",
              nextEl: ".reel-next",
            }}
            breakpoints={{
              0: {
                slidesPerView: 1.2,
                spaceBetween: 15,
              },
              540: {
                slidesPerView: 2,
                spaceBetween: 15,
              },
              768: {
                slidesPerView: 3,
                spaceBetween: 20,
              },
              991: {
                slidesPerView: 4,
                spaceBetween: 20,
              },
            }}
          >
            {reelData.map((item, index) => (
              <SwiperSlide key={index}>
                <div className="reel_col">
                  <video
                    src={item.mediaSrc}
                    autoPlay
                    muted
                    loop
                    playsInline
                  ></video>
                  <button
                    type="button"
                    className="play-btn"
                    onClick={openVideo}
                    data-video={item.mediaSrc}
                  ></button>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </div>
  );
}

const reelData = [
  {
    mediaSrc: "/assets/reels/reel1.mp4",
  },
  {
    mediaSrc: "/assets/reels/reel2.mp4",
  },
  {
    mediaSrc: "/assets/reels/reel3.mp4",
  },
  {
    mediaSrc: "/assets/reels/reel4.mp4",
  },
  {
    mediaSrc: "/assets/reels/reel1.mp4",
  },
  {
    mediaSrc: "/assets/reels/reel2.mp4",
  },
  {
    mediaSrc: "/assets/reels/reel3.mp4",
  },
  {
    mediaSrc: "/assets/reels/reel4.mp4",
  },
];
