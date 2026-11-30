"use client"

import React, { useEffect, useState } from 'react'
import "@/uploads/styles/testimonails/testimonails.css";
import "@/uploads/styles/component/component.css"
import PartnersCard from '../../molecules/PartnersCard';
import { useGetTestimonialPageQuery } from "@/store/frontendSlice/frontEndHomeAPISlice";
// import Loading from '@/app/loading';
import { useModalStore } from '@/store/modelStore';
import Loader from '../../atoms/Loader';

const TestimonialsPage = () => {
    const { data, isLoading } = useGetTestimonialPageQuery();
    const openTestimonialMessage = useModalStore((state) => state.openTestimonialMessage);

    const testimonials = data?.testimonial || [];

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

    <Loader show={isLoading} />

    // if (isLoading) {
    //     return <Loading show={true} />
    // }

    return (
        <>
            <section>
                <div className="testimonails-banner">
                    <h1>Voices of our <span>Community</span></h1>
                    <p>Heartfelt perspectives from generous donors funding urgent causes, the verified NGOs executing critical work, and the volunteers delivering real-time impact to communities in need across India.  </p>
                </div>
            </section>

            <section>
                <div className='testimonails-secA'>
                    <div className="container">
                        <ul className="tab-nav">
                            {uniqueTestimonialType.map((item) => (
                                <li key={item.TestimonialType} className={activeTab === item.TestimonialType ? "active" : ""} onClick={() => setActiveTab(item.TestimonialType)}>
                                    {item.TestimonialType}
                                </li>
                            ))}
                        </ul>

                        <div className="testimonails-grid">
                            {filteredCards.map((item, index) => (
                                <PartnersCard
                                    key={index}
                                    {...item}
                                />
                            ))}
                        </div>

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

export default TestimonialsPage
