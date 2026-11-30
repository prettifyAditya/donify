import React from 'react'
import Swipers from '../../molecules/Swipers';

const SimilarFundraisers = ({ data }) => {


    return (
        <>
            <section>
                <div className="similar-fundraisers">
                    <div className="container">
                        <h2>Similar Fundraisers</h2>
                        <Swipers
                            className="more-similar-fundraisers"
                            swiperSlideCard="FundraisersCard"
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
                            navigation={data.length > 3}
                            autoplay={false}
                            loop={false}
                            pagination={true}
                            paginationType="bullets"
                            data={data}
                            swiperNavBtn="white-btn-secondary-border"
                            swiperNavClass="center-full-full"
                        />
                    </div>
                </div>
            </section>
        </>
    )
}

export default SimilarFundraisers