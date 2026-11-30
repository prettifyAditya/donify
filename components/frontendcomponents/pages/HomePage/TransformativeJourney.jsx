import React from 'react'
import Swipers from '../../molecules/Swipers'
import Button from '../../atoms/Button'

const TransformativeJourney = ({ testimonials }) => {
    const cards = testimonials.map((item) => ({
        figureImage: item.TestimonialImage ? `/onlineImages/TestimonialImages/${item.TestimonialImage}` : "/assets/images/Home/user/1.jpg",
        title: `${item.TestimonialTitle}`,
        dataVideoSrc: `${item.TestimonialVideo}`,
    }));

    // const updatedCards = cards.length < 5 ? [...cards, ...cards, ...cards, ...cards, ...cards] : cards

    return (
        <>
            <section>
                <div className="home-secJ">
                    <div className="container">
                        <h2>Transformative Journeys with Our NGOs</h2>

                        {/* <Swipers
                            className="home-secJ-swiper"
                            swiperSlideCard="JourneysCard" 
                            breakpoints={{
                                576: {
                                    slidesPerView: 1.1,
                                    spaceBetween: 20,
                                },
                                768: {
                                    slidesPerView: 1.2,
                                    spaceBetween: 25,
                                },
                                992: {
                                    slidesPerView: 2,
                                    spaceBetween: 30,
                                },
                                1200: {
                                    slidesPerView: 2.4,
                                    spaceBetween: 30,
                                },
                            }}
                            spaceBetween={20}
                            speed={700}
                            centeredSlides={true}
                            navigation={true}
                            autoplay={false}
                            loop={true}
                            pagination={true}
                            paginationType="bullets"
                            data={cards}
                            swiperNavBtn="white-btn"
                            swiperNavClass="center-full-full"
                            effectcoverflow={true}
                            coverflowConfig={{
                                rotate: -34,
                                stretch: 40,
                                depth: 165,
                                modifier: 1,
                                slideShadows: true,
                            }}
                        /> */}

                        <Swipers
                            className="home-secJ-swiper"
                            swiperSlideCard="JourneysCard"
                            slidesPerView="auto"
                            // breakpoints={{
                            //     576: {
                            //         slidesPerView: 1.1,
                            //         spaceBetween: 20,
                            //     },
                            //     768: {
                            //         slidesPerView: 1.2,
                            //         spaceBetween: 25,
                            //     },
                            //     992: {
                            //         slidesPerView: 2,
                            //         spaceBetween: 30,
                            //     },
                            //     1200: {
                            //         slidesPerView: 2.4,
                            //         spaceBetween: 30,
                            //     },
                            // }}
                            spaceBetween={0}
                            speed={600}
                            centeredSlides={true}
                            navigation={true}
                            autoplay={false}
                            loop={cards.length >= 3}
                            pagination={true}
                            paginationType="bullets"
                            data={cards}
                            swiperNavBtn="white-btn"
                            swiperNavClass="center-full-full"
                            effectcoverflow={true}
                            coverflowConfig={{
                                rotate: -35,
                                stretch: 0,
                                depth: 160,
                                modifier: 1,
                                slideShadows: true,
                            }}
                        />

                        {/* <div className="bottom">
                            <Button href="/ngo" className="btn primary-btn">
                                Start Fundraising for Free
                            </Button>
                        </div> */}

                    </div>
                </div>
            </section>
        </>
    )
}

export default TransformativeJourney