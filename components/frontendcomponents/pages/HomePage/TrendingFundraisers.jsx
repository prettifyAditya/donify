"use client";

import React, { useEffect, useState } from "react";
import Swipers from "../../molecules/Swipers";
import Image from "next/image";

const TrendingFundraisers = ({ ngoFund }) => {
  const [activeTab, setActiveTab] = useState(0);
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
  // useEffect(() => {
  //     if (uniqueNGOTypes.length > 0 && activeTab === 0) {
  //         setActiveTab(uniqueNGOTypes[0].NGOTypeID);
  //     }
  // }, [ngoFund]);
  const filteredCards =
    activeTab === 0
      ? ngoFund
      : ngoFund.filter((item) => item.NGOTypeID === activeTab);

  return (
    <>
      <section>
        <div className="home-secE">
          <div className="container">
            <div className="heading">
              <figure>
                <div className="logo-wrapper">
                  <div className="circle-wrapper">
                    <Image
                      className="rotate-infinite-slow"
                      src="/assets/images/logo/logo-donify-circle.svg"
                      width={405}
                      height={372}
                      alt="circle-logo"
                    ></Image>
                    <Image
                      className="d-donify"
                      src="/assets/images/logo/logo-donify-d.svg"
                      width={121}
                      height={131}
                      alt="d-logo"
                    ></Image>
                  </div>
                </div>
              </figure>
              <h2>
                Trending <span>Campaigns</span>
              </h2>
              <p>View the fundraisers that are most active right now</p>
            </div>

            <ul className="tab-nav">
              <li
                className={activeTab === 0 ? "active" : " "}
                onClick={() => {
                  setActiveTab(0);
                }}
              >
                <figure>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width={24}
                    height={24}
                    viewBox="0 0 20 20"
                  >
                    <path
                      fill="#F36E2A"
                      d="M10 6a2 2 0 1 1 0-4a2 2 0 0 1 0 4m0 6a2 2 0 1 1 0-4a2 2 0 0 1 0 4m0 6a2 2 0 1 1 0-4a2 2 0 0 1 0 4"
                    />
                  </svg>
                </figure>
                View all
              </li>
              {uniqueNGOTypes.map((item) => (
                <li
                  key={item.NGOTypeID}
                  className={activeTab === item.NGOTypeID ? "active" : ""}
                  onClick={() => setActiveTab(item.NGOTypeID)}
                >
                  <figure>
                    <img
                      src={`/onlineImages/NGOTypeImages/${item.NGOTypeImage}`}
                      alt={item.NGOTypeName}
                      width={24}
                      height={24}
                      unoptimized="true"
                    />
                  </figure>
                  {item.NGOTypeName}
                </li>
              ))}
            </ul>

            {filteredCards.length > 0 ? (
              <Swipers
                key={activeTab}
                className="home-secE-swiper"
                swiperSlideCard="FundraisersCard"
                imageWidth={381}
                imageHeight={226}
                breakpoints={{
                  200: {
                    slidesPerView: 1.1,
                    spaceBetween: 20,
                  },
                  768: {
                    slidesPerView: 1.6,
                    spaceBetween: 25,
                  },
                  992: {
                    slidesPerView: 2.2,
                    spaceBetween: 30,
                  },
                  1200: {
                    slidesPerView: 3,
                    spaceBetween: 30,
                  },
                }}
                spaceBetween={20}
                speed={1000}
                navigation={filteredCards.length > 3}
                autoplay={false}
                loop={false}
                pagination={true}
                paginationType="bullets"
                data={filteredCards}
                swiperNavBtn="white-btn-secondary-border"
                swiperNavClass="center-full-full"
              />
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
      </section>
    </>
  );
};

export default TrendingFundraisers;
