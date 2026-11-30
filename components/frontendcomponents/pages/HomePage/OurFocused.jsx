import Button from "../../atoms/Button"
import Swipers from "../../molecules/Swipers"

const OurFocused = ({ donatdata }) => {
    const data = donatdata
    const swiperContent = [
        { figureImageSrc: `/onlineImages/NGOFundImages/${data?.NGOFundImage}` }
    ]

    const formatNumber = (value) => {
        const num = Number(value) || 0
        return num.toLocaleString("en-IN")
    }

    return (
        <>
            <section>
                <div className="home-secC">
                    <div className="container">
                        <div className="flex-box">
                            <div className="content">
                                <h2>Our Focused Core Areas</h2>

                                <h3>{data?.NGOFundName || ""}</h3>
                                <p>Every monthly ration kit delivers not just food, but the profound reassurance that a family is not forgotten. Behind closed doors, parents struggle daily with the agonizing question of how to feed their children tonight. Your generous support replaces the fear of hunger with the warmth of security, stability, and hope.
</p> <p>Join us on Donify to ensure no household in our community is forced to endure an empty kitchen.</p>
                                <Button
                                    className="btn primary-btn"
                                    href={data?.NGOFundNameURL ? `/donate-now/${data.NGOFundNameURL}` : "/donate-now"}
                                >
                                    Donate Now
                                </Button>
                                {/* <div className="flex-box">
                                    <div className="col">
                                        <h6>{formatNumber(data?.TotalNumberOfEyeScreenings)}</h6>
                                        <p>Number of Eye Screenings</p>
                                    </div>
                                    <span></span>
                                    <div className="col">
                                        <h6>{formatNumber(data?.TotalNumberofPeople)}</h6>
                                        <p>Number of Donors</p>
                                    </div>
                                    <span></span>
                                    <div className="col">
                                        <h6>{formatNumber(data?.TotalDonor)}</h6>
                                        <p>Donations</p>
                                    </div>
                                </div> */}
                            </div>

                            <Swipers
                                className="home-secC-swiper"
                                autoplay={false}
                                loop={true}
                                data={swiperContent}
                                imageWidth={419}
                                imageHeight={449}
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
                                        slidesPerView: 1.1,
                                        spaceBetween: 30,
                                    },
                                    1200: {
                                        slidesPerView: 1.5,
                                        spaceBetween: 30,
                                    },
                                }}
                                spaceBetween={30}
                                speed={700}
                                navigation={true}
                                pagination={true}
                            />
                        </div>
                    </div>
                </div>
            </section>
        </>
    )
}

export default OurFocused