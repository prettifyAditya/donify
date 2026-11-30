"use client";

import React, { useState } from "react";
import FundraisersCard from "../../molecules/FundraisersCard";
import Swipers from "../../molecules/Swipers";
import Image from "next/image";

const ListingCards = ({ ngoFund, category }) => {
  const [activeTab, setActiveTab] = useState(category);
  const uniqueNGOTypes = [
    ...new Map(
      ngoFund.map((item) => [
        item.NGOTypeID,
        {
          NGOTypeID: item.NGOTypeID,
          NGOTypeName: item.NGOTypeName,
          NGOTypeNameURL: item.NGOTypeNameURL,
          NGOTypeImage: item.NGOTypeImage,
        },
      ]),
    ).values(),
  ];

  const TabNavCard = [
    {
      figureImageSrc:
        "/assets/images/fundraisers-card/fundraisers-tab-icon/1.svg",
      heading: "All",
      dataTab: "0",
    },
    ...uniqueNGOTypes.map((item) => ({
      figureImageSrc: item.NGOTypeImage
        ? `/onlineImages/NGOTypeImages/${item.NGOTypeImage}`
        : "/assets/images/Home/user/1.jpg",
      heading: item.NGOTypeName,
      dataTab: item.NGOTypeID,
    })),
  ];

  const filteredCards =
    activeTab === "0"
      ? ngoFund
      : ngoFund.filter((item) => String(item.NGOTypeID) === String(activeTab));

  return (
    <>
      <div className="fundraiser-listing-section">
        <div className="container">
          {filteredCards.length > 0 && (
            <div className="tab-nav">
              <Swipers
                className="fundraiser-listing-swiper"
                onSlideClick={(item) => setActiveTab(item.dataTab)}
                activeTab={activeTab}
                data={TabNavCard}
                breakpoints={{
                  300: {
                    slidesPerView: 3,
                    spaceBetween: 20,
                  },
                  768: {
                    slidesPerView: 5,
                    spaceBetween: 10,
                  },
                  992: {
                    slidesPerView: 6,
                    spaceBetween: 30,
                  },
                  1200: {
                    slidesPerView: 8,
                    spaceBetween: 30,
                  },
                }}
                spaceBetween={0}
                imageWidth={32}
                imageHeight={32}
                speed={1000}
                navigation={true}
                autoplay={false}
                loop={false}
                pagination={false}
                swiperNavBtn="btn white-btn secondary-border"
                swiperNavClass="center-full-full"
              />
            </div>
          )}
          {filteredCards.length > 0 ? (
            <div className="grid-box">
              {filteredCards.map((item, index) => (
                <FundraisersCard key={index} {...item} />
              ))}
            </div>
          ) : (
            <div className="not-found">
              <figure>
                <Image
                  src="/assets/images/not-found.gif"
                  width="120"
                  height="120"
                  alt="not found"
                ></Image>
              </figure>
              <p className="no-data">No fundraisers available</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ListingCards;
