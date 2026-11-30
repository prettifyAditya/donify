import Button from "../../atoms/Button";
import Swipers from "../../molecules/Swipers"
import Image from "next/image";

const MonthlyDoner = ({donateMonthly}) => {


    return (
        <>
            <section>
                <div className="home-secD display-none-sec">
                    <div className="banner">
                        <video playsInline autoPlay muted loop width="100%" height="100%" >
                            <source src="/assets/video/home-secD-banner.mp4" type="video/mp4" />
                        </video>

                        <div className="banner-wrapper">
                            <div className="container">
                                <h2>Become a Monthly Donor</h2>
                                <h3>Donate &nbsp;<span>M <span className="heart-wrapper"><Image src="/assets/images/Home/heart-wrapper.svg" width={62} height={62} alt="white-wrapper" className="white-circle" ></Image><Image src="/assets/images/Home/heart.svg" className="heart" width={30} height={27} alt="heart" ></Image></span> nthly </span></h3>

                                <Swipers
                                    className="home-secD-swiper"
                                    swiperSlideCard="MonthlyDonor"
                                    imageWidth={381}
                                    imageHeight={226}
                                    breakpoints={{
                                        300: {
                                            slidesPerView: 1.1,
                                            spaceBetween: 20,
                                        },
                                        768: {
                                            slidesPerView: 1.5,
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
                                    navigation={true}
                                    autoplay={false}
                                    loop={false}
                                    pagination={true}
                                    paginationType="bullets"
                                    data={donateMonthly}
                                    swiperNavBtn="white-btn"
                                    swiperNavClass="center-full-full"

                                />

                                <div className="btn-wrapper">
                                    <Button className="btn secondary-border" href="/donate">View all</Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    )
}

export default MonthlyDoner