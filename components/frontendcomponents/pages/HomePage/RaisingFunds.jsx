import Button from '../../atoms/Button'
import Swipers from '../../molecules/Swipers';


const RaisingFunds = ({ ngoFund = [], data = [] }) => {
    const fundList = ngoFund.length > 0 ? ngoFund : (Array.isArray(data) && data.length > 0 ? data : []);

    return (
        <>
            <section>
                <div className="home-secG">
                    <div className="container-fluid">
                        <div className="flex-box">
                            <div className="col">
                                <h2>Start Raising Funds for Your Cause</h2>
                                <p>Onboard on Donify and create impact by raising funds for your initiatives</p>
                                <div className="btn-group">
                                    <Button className='btn primary-btn' href='/enroll-your-ngo' >Enroll your NGO on Donify</Button>
                                    {/* <Button className='btn secondary-btn' href='/ngo' >Raise funds for a listed NGO</Button> */}
                                </div>
                            </div>

                            <div className="col">
                                {fundList.length > 0 && (
                                    <Swipers
                                        className="home-secE-swiper"
                                        swiperSlideCard="FundraisersCard"
                                        allowTouchMove={true}
                                        data={fundList}
                                        autoplay={true}
                                        disableOnInteraction={false}
                                        pauseOnMouseEnter={true}
                                        loop={fundList.length > 2}
                                        imageWidth={381}
                                        imageHeight={226}
                                        breakpoints={{
                                            200: {
                                                slidesPerView: 1.1,
                                                spaceBetween: 20,
                                            },
                                            768: {
                                                slidesPerView: 1.7,
                                                spaceBetween: 25,
                                            },
                                            992: {
                                                slidesPerView: 2.4,
                                                spaceBetween: 30,
                                            },
                                            1240: {
                                                slidesPerView: 2,
                                                spaceBetween: 30,
                                            },
                                            1500: {
                                                slidesPerView: 2,
                                                spaceBetween: 30,
                                            },
                                            1800: {
                                                slidesPerView: 3,
                                                spaceBetween: 30,
                                            },
                                        }}
                                        spaceBetween={20}
                                        speed={7000}
                                        pagination={false}
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    )
}

export default RaisingFunds