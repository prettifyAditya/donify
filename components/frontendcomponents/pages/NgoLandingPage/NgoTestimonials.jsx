
"use client"
import React from 'react'
import Swipers from '../../molecules/Swipers'

const NgoTestimonials = ({ ngos = [] }) => {

    const cards = ngos.map((item) => ({
        ngoImage: item.NGOLogo ? `/onlineImages/NGOImages/${item.NGOLogo}` : "/assets/images/NGO/icon/1.png",
        ngoName: item.NGOName,
        description: item.NGOFeedback,
        ngoLocation: item.CityName,
    }));
    return (
        <>
            <section>
                <div className="ngo-landing-secD" id='Testimonials'>
                    <div className="container">
                        <div className="heading">
                            <h2>NGo Testimonials</h2>
                            <h3>Trusted by NGOs Across the Country</h3>
                        </div>

                        <Swipers
                            className="ngo-testimonials"
                            swiperSlideCard="NgoTestimonialsCard"
                            imageWidth={381}
                            imageHeight={226}
                            breakpoints={{
                                300: {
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
                            navigation={cards.length > 3}
                            autoplay={false}
                            loop={false}
                            pagination={true}
                            paginationType="bullets"
                            data={cards}
                            swiperNavBtn="white-btn-secondary-border"
                            swiperNavClass="center-full-full"
                        />
                    </div>
                </div>
            </section>
        </>
    )
}

export default NgoTestimonials