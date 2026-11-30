import Swipers from "../../molecules/Swipers";

const TopDonation = ({ donations = [] }) => {
    const swiperContent = donations.map((item) => ({
        figureImageSrc:
            item.IsAnonymous === 1
                ? "/onlineImages/CustomerImages/avatar.svg"
                : item.CustomerImage
                    ? `/onlineImages/CustomerImages/${item.CustomerImage}`
                    : "/onlineImages/CustomerImages/avatar.svg",

        heading:
            item.IsAnonymous === 1
                ? `Anonymous ${item.IsRecent === 1
                    ? "just donated"
                    : "donated"
                }`
                : `${item.CustomerName} ${item.IsRecent === 1
                    ? "just donated"
                    : "donated"
                }`,
        description: `₹${item.OrderTotalAmount}`,
    }));
    return (
        <section>
            <div className="home-secA">
                <Swipers
                    className="home-secA-swiper"
                    allowTouchMove={false}
                    spaceBetween={50}
                    slidesPerView={3.5}
                    breakpoints={{
                        200: {
                            slidesPerView: 1.2,
                            spaceBetween: 10,
                        },
                        768: {
                            slidesPerView: 2,
                            spaceBetween: 25,
                        },
                        992: {
                            slidesPerView: 3.2,
                            spaceBetween: 30,
                        },
                        1360: {
                            slidesPerView: 3.5,
                            spaceBetween: 30,
                        },
                        1520: {
                            slidesPerView: 3.8,
                            spaceBetween: 30,
                        },
                        1620: {
                            slidesPerView: 4.5,
                            spaceBetween: 30,
                        },
                        1920: {
                            slidesPerView: 4.9,
                            spaceBetween: 30,
                        },
                    }}
                    imageWidth={69}
                    imageHeight={69}
                    data={swiperContent}
                    autoplay={true}
                    loop={true}
                    speed={3000}
                />
            </div>
        </section>
    );
};

export default TopDonation;