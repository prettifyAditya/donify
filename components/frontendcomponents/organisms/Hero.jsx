import React from "react";
import Image from "next/image";

import Button from "../atoms/Button";
import Swipers from "../molecules/Swipers";

const Hero = ({
  className = "",
  tagline = "",
  bgType = "image",
  bgSrc = "",
  title = "",
  secondTitile = "",
  description = "",
  btnClassName,
  btnChildren,
  btnClassName2,
  btnChildren2,
  firstBtnHref,
  secondBtnHref,
  heroType = "",
  slideData = [],
}) => {
  return (
    <div className={className}>
      <div className="bg-background">
        {bgType === "video" && heroType !== "homepage" && (
          <video autoPlay muted playsInline loop className="bg-video">
            <source src={bgSrc} type="video/mp4" />
          </video>
        )}

        {bgType === "image" && heroType !== "homepage" && (
          <Image
            src={bgSrc}
            alt="Hero Background"
            fill
            className="bg-image"
            priority
            unoptimized
          />
        )}
        {heroType === "homepage" && (
          <Swipers
            className="homepage_slider"
            imageWidth={1360}
            imageHeight={800}
            speed={1000}
            data={slideData}
            autoplay={true}
            disableOnInteraction={true}
            pauseOnMouseEnter={false}
            delay={3000}
            loop={true}
            pagination={true}
            paginationType="bullets"
            swiperSlideCard="HeroSliderCard"
          />
        )}

        <div className="container">
          <div className="bg-wrapper">
            <h1>{title}</h1>
            <h2>{secondTitile}</h2>
            <p>{description}</p>
            {tagline && <p className="tagline">{tagline}</p>}

            <div className="btn-group">
              <Button href={firstBtnHref} className={btnClassName}>
                {btnChildren}
              </Button>

              <Button href={secondBtnHref} className={btnClassName2}>
                {btnChildren2}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
