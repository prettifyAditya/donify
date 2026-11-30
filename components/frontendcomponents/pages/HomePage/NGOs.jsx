import React from 'react'
import Swipers from '../../molecules/Swipers'
import Image from 'next/image'

const NGOs = ({ngos}) => {
    const swiperContent = ngos.map((item) => ({
        figureImageSrc: item.NGOLogo ? `/onlineImages/NGOImages/${item.NGOLogo}`: "/assets/images/Home/user/1.jpg",
        heading: item.NGOName,
        cardHref: `/${item.NGONameURL}`
    }));

    return (
        <>
            <section>
                <div className="pin-line">
                    <figure>
                        <Image src="assets/images/NGO/helping-hand-ico.svg" width="55" height="55" alt="helping hand image" ></Image>
                    </figure>
                </div>
                <div className="home-secF">
                    <div className="banner">
                        <div className="banner-wrapper">
                            <div className="container">
                                <div className="heading">
                                    <h2>Our NGO Partners </h2>
                                    <p>Supporting credible grassroot NGOs</p>
                                </div>

                                <Swipers
                                    className="ngo-swiper"
                                    swiperSlideCard="NgoHomeCard"
                                    autoplay={false}
                                    loop={false}
                                    imageWidth={167}
                                    imageHeight={194}
                                     breakpoints={{
                                        200: {
                                            slidesPerView: 2,
                                            spaceBetween: 20,
                                        },
                                        768: {
                                            slidesPerView: 3.1,
                                            spaceBetween: 25,
                                        },
                                        992: {
                                            slidesPerView: 4,
                                            spaceBetween: 30,
                                        },
                                        1200: {
                                            slidesPerView: 6,
                                            spaceBetween: 30,
                                        },
                                    }}
                                    spaceBetween={30}
                                    speed={700}
                                    navigation={true}
                                    pagination={true}
                                    data={swiperContent}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    )
}

export default NGOs