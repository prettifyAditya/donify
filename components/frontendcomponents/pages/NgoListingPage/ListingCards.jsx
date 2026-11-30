"use client"

import React, { useState } from 'react'
import Swipers from '../../molecules/Swipers';
import NgoCard from '../../molecules/NgoCard';
import Image from 'next/image';
//import { console } from 'inspector';

const ListingCards = ({ ngoList }) => {
    const [activeTab, setActiveTab] = useState("0");
    const uniqueNGOTypes = [
        ...new Map(
            ngoList.map(item => [
                item.NGOTypeID,
                {
                    NGOTypeID: item.NGOTypeID,
                    NGOTypeName: item.NGOTypeName,
                    NGOTypeNameURL: item.NGOTypeNameURL,
                    NGOTypeImage: item.NGOTypeImage,
                },
            ])
        ).values(),
    ];
    const TabNavCard = [
        {
            figureImageSrc: "/assets/images/fundraisers-card/fundraisers-tab-icon/1.svg",
            heading: "All",
            dataTab: "0",
        },
        ...uniqueNGOTypes
            .map((item) =>
                item.NGOTypeName
                    ? {
                        figureImageSrc: item.NGOTypeImage
                            ? `/onlineImages/NGOTypeImages/${item.NGOTypeImage}`
                            : "/assets/images/Home/user/1.jpg",
                        heading: item.NGOTypeName,
                        dataTab: item.NGOTypeID,
                    }
                    : null
            )
            .filter(Boolean),
    ];
    const uniqueNGOWithoutCategoryData = [
        ...new Map(
            ngoList.map(item => [
                item.NGOName,
                {
                    CardImg: item.NGOLogo ? `/onlineImages/NGOImages/${item.NGOLogo}` : "/assets/images/NGO/icon/1.png",
                    NgoName: item.NGOName,
                    location: item.CityName,
                    fundsRaised: item.FundsRaised,
                    donations: item.FundDonations,
                    detailHref: `/${item.NGONameURL}`,
                    Datacategory: "0",
                    NgoNameURL: item.NGONameURL
                },
            ])
        ).values(),
    ];
    const uniqueNGOWithCategoryData = ngoList
        .filter(item => item.NGOTypeID)
        .map(item => ({
            CardImg: item.NGOLogo ? `/onlineImages/NGOImages/${item.NGOLogo}` : "/assets/images/NGO/icon/1.png",
            NgoName: item.NGOName,
            location: item.CityName,
            fundsRaised: item.FundsRaised,
            donations: item.FundDonations,
            detailHref: `/${item.NGONameURL}`,
            Datacategory: item.NGOTypeID,
            NgoNameURL: item.NGONameURL,
        }));
    const filteredCards = activeTab === "0" ? uniqueNGOWithoutCategoryData : uniqueNGOWithCategoryData.filter(item => item.Datacategory === activeTab);
    return (
        <>
            <div className="ngo-listing-section">
                <div className="container">

                    <div className="tab-nav">
                        <Swipers
                            onSlideClick={(item) => setActiveTab(item.dataTab)}
                            activeTab={activeTab}
                            className="ngo-listing-swiper"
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
                    {filteredCards.length > 0 ? (
                        <div className="grid-box">
                            {filteredCards.map((item, index) => (
                                <NgoCard key={index} {...item} />
                            ))}
                        </div>
                    ) : (
                        <div className="not-found">
                            <figure>
                                <Image src="/assets/images/not-found.gif" width="120" height="120" alt="not found" ></Image>
                            </figure>
                            <p className="no-data">No NGO available</p>
                        </div>
                    )}
                </div>
            </div>
        </>
    )
}

export default ListingCards