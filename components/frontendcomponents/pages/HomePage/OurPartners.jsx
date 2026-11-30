"use client"

import React, { useEffect, useState } from 'react'
import Swipers from '../../molecules/Swipers'
import Button from '../../atoms/Button'
import { useModalStore } from "@/store/modelStore";

const OurPartners = ({ testimonials }) => {
    const openTestimonialMessage = useModalStore((state) => state.openTestimonialMessage);
    const [activeTab, setActiveTab] = useState("0");
    const uniqueTestimonialType = [
        ...new Map(
            testimonials
                .filter(item => item.TestimonialType !== "Transformative")
                .map(item => [
                    item.TestimonialType,
                    {
                        TestimonialType: item.TestimonialType,
                    },
                ])
        ).values(),
    ];
    useEffect(() => {
        if (uniqueTestimonialType.length > 0 && activeTab === "0") {
            setActiveTab(uniqueTestimonialType[0].TestimonialType);
        }
    }, [testimonials]);

    const filteredCards = testimonials.filter(item => item.TestimonialType === activeTab);

    return (
        <>
            <section>
                <div className="home-secH">
                    <div className="container">
                        <h2>Voices of our <span>Community</span></h2>

                        <ul className="tab-nav">
                            {uniqueTestimonialType.map((item) => (
                                <li key={item.TestimonialType} className={activeTab === item.TestimonialType ? "active" : ""} onClick={() => setActiveTab(item.TestimonialType)}>
                                    {item.TestimonialType}
                                </li>
                            ))}
                        </ul>

                        <Swipers
                            key={activeTab}
                            className="home-secH-swiper"
                            swiperSlideCard="PartnersCard"
                            breakpoints={{
                                200: {
                                    slidesPerView: 1.2,
                                    spaceBetween: 20,
                                },
                                768: {
                                    slidesPerView: 2,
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
                            speed={700}
                            navigation={true}
                            autoplay={false}
                            loop={false}
                            pagination={true}
                            paginationType="bullets"
                            data={filteredCards}
                            swiperNavBtn="white-btn-secondary-border"
                            swiperNavClass="center-full-full"
                        />

                        <div className="bottom text-center">
                            <button type="button" onClick={openTestimonialMessage} className="btn secondary-btn">
                                Your Voice Matters
                            </button>
                        </div>

                    </div>

                </div>
            </section>
        </>
    )
}

export default OurPartners