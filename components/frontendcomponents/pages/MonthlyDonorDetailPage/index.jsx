'use client'
import React, { useState } from 'react'
import Hero from '../../organisms/Hero'
import "@/uploads/styles/monthly-donar-listing/monthly-donar-listing.css"
import "@/uploads/styles/component/component.css"
import WhyDonate from './WhyDonate'
import FaqSection from './FaqSection'
import SimilarMissions from './SimilarMissions'
import Button from '../../atoms/Button'
import Swipers from '../../molecules/Swipers'
import Image from 'next/image'
import Accordion from '../../molecules/Accordion'
import StoriesHope from './StoriesHope'
import { useGetMonthlyDonorRelatedQuery } from "@/store/frontendSlice/frontEndHomeAPISlice";
import { useDispatch } from "react-redux";
import { setCustomerDonate } from "../../../../store/frontendSlice/donateNowReducer";
import { useRouter } from "next/navigation";

const MonthlyDonorDetailPage = ({ slug, initialData }) => {
    const dispatch = useDispatch();
    const [activeImpactIndex, setActiveImpactIndex] = useState(0);
    const router = useRouter();
    const [amount, setAmount] = useState(initialData.MonthlyDonorStartingPrice)
    const [customAmount, setCustomAmount] = useState(`₹${initialData.MonthlyDonorStartingPrice}`);
    const presetAmounts = [
        { label: '₹1,000/M', value: 1000 },
        { label: '₹3,000/M', value: 3000, popular: true },
        { label: '₹5,000/M', value: 5000 },
    ]

    const [formData, setFormData] = useState({
        NGOFundID: initialData.MonthlyDonorID,
        CustomerDonateType: "Monthly",
        CustomerDonateFor: initialData.MonthlyDonorName,
        CustomerDonateImage: `/onlineImages/MonthlyDonorImages/${initialData.MonthlyDonorImage}`,
        CustomerDonateAmount: amount,
        Url: slug,
        type: "Monthly",
    });
    const handleDonateNow = (data) => {
        dispatch(setCustomerDonate({
            ...data,
            CustomerDonateAmount: amount,
            CustomerDonateType: "Monthly"
        }));
        router.push("/pay-now");
    };

    const handlePreset = (value) => {
        setAmount(value)
        setCustomAmount(`₹${value.toLocaleString('en-IN')}`)
    }

    const handleCustomInput = (e) => {
        const raw = e.target.value.replace(/[^0-9]/g, '')
        setAmount(Number(raw))
        setCustomAmount(raw ? `₹${Number(raw).toLocaleString('en-IN')}` : '')
    }
    const { data: relatedResult } = useGetMonthlyDonorRelatedQuery(initialData?.MonthlyDonorID, { skip: !initialData?.MonthlyDonorID });
    const MoreData = relatedResult?.moreData || [];
    const relatedMonthlyDonor = relatedResult?.relatedMonthlyDonor || [];
    const OverviewMoreData = MoreData.filter(item => item.MonthlyDonorMoreType === "Overview") || [];
    const NaturalDisastersSwiperData = OverviewMoreData.map((item) => ({
        figureImageSrc: item.MonthlyDonorMoreImage ? `/onlineImages/MonthlyDonorImages/${item.MonthlyDonorMoreImage}` : "/assets/images/monthlydoner/detailpage/Natural-Disasters-swiper/1.jpg",
        imageWidth: "90",
        imageHeight: "90",
        heading: item.MonthlyDonorMoreTitle,
        description: item.MonthlyDonorMoreValue
    }));
    const OurMissionMoreData = MoreData.filter(item => item.MonthlyDonorMoreType === "Our Mission") || [];
    const ImpactSoFarMoreData = MoreData.filter(item => item.MonthlyDonorMoreType === "Impact So Far") || [];
    const AccordianData = ImpactSoFarMoreData.map((item) => ({
        mainTitle: item.MonthlyDonorMoreTitle,
        paragraph: item.MonthlyDonorMoreValue,
        isButtonVisible: "true",
        imageSrc: item.MonthlyDonorMoreImage ? `/onlineImages/MonthlyDonorImages/${item.MonthlyDonorMoreImage}` : null,
        isImageVisible: !!item.MonthlyDonorMoreImage,
    }));
    const ContributionMoreData = MoreData.filter(item => item.MonthlyDonorMoreType === "Contribution") || [];
    const ContributionSwiperData = ContributionMoreData.map((item) => ({
        figureImageSrc: item.MonthlyDonorMoreImage ? `/onlineImages/MonthlyDonorImages/${item.MonthlyDonorMoreImage}` : "/assets/images/monthlydoner/detailpage/Natural-Disasters-swiper/1.jpg",
        imageWidth: "366",
        imageHeight: "338",
        heading: item.MonthlyDonorMoreTitle,
        description: item.MonthlyDonorMoreValue
    }));
    const StoriesData = MoreData.filter(item => item.MonthlyDonorMoreType === "Stories") || [];
    const StoriesSwiperData = StoriesData.map((item) => ({
        id: item.MonthlyDonorMoreID,
        image: item.MonthlyDonorMoreImage ? `/onlineImages/MonthlyDonorImages/${item.MonthlyDonorMoreImage}` : "/assets/images/monthlydoner/detailpage/Natural-Disasters-swiper/1.jpg",
        imageWidth: "366",
        imageHeight: "338",
        name: item.MonthlyDonorMoreTitle,
        description: item.MonthlyDonorMoreValue,
        age: item.MonthlyDonorMoreOption
    }));
    const FAQData = MoreData.filter(item => item.MonthlyDonorMoreType === "FAQ") || [];
    const FAQSwiperData = FAQData.map((item) => ({
        mainTitle: item.MonthlyDonorMoreTitle,
        paragraph: item.MonthlyDonorMoreValue
    }));
    return (
        <>
            <Hero
                className="hero-banner monthly-donner-detail-banner"
                bgType="image"
                bgSrc={`/onlineImages/MonthlyDonorImages/${initialData.MonthlyDonorBanner}`}
                title={initialData.MonthlyDonorName}
                description={initialData.MonthlyDonorSmallDescription}
                btnChildren="Become a Monthly Donor"
                btnClassName="btn primary-btn"
                firstBtnHref="/donate"
            />
            <section>
                <div className="monthly-donor-detail-secA">
                    <div className="container">
                        <div className="grid-box">
                            <div className="col-left">
                                {
                                    initialData.MonthlyDonorDescription && initialData.MonthlyDonorDescription !== "<p><br/></p>" && (
                                        <div
                                            className="left-col"
                                            dangerouslySetInnerHTML={{ __html: initialData.MonthlyDonorDescription }}
                                        />
                                    )
                                }
                                {
                                    NaturalDisastersSwiperData.length > 0 && (
                                        <div className="natural-disasters">
                                            <Swipers
                                                className="natural-disasters-swiper"
                                                imageWidth={90}
                                                imageHeight={90}
                                                breakpoints={{
                                                    200: {
                                                        slidesPerView: 1.1,
                                                        spaceBetween: 20,
                                                    },
                                                    768: {
                                                        slidesPerView: 1.8,
                                                        spaceBetween: 25,
                                                    },
                                                    992: {
                                                        slidesPerView: 2,
                                                        spaceBetween: 30,
                                                    },
                                                    1200: {
                                                        slidesPerView: 2,
                                                        spaceBetween: 30,
                                                    },
                                                }}
                                                spaceBetween={30}
                                                speed={1000}
                                                navigation={true}
                                                autoplay={false}
                                                loop={false}
                                                pagination={false}
                                                data={NaturalDisastersSwiperData}
                                                swiperNavBtn="white-btn-secondary-border"
                                                swiperNavClass="center-full"
                                            />
                                        </div>
                                    )
                                }
                                {OurMissionMoreData.length > 0 && (
                                    <div className="our-mission-sec">
                                        <h2>Our Mission</h2>
                                        <ul>
                                            {OurMissionMoreData.map((item, index) => (
                                                <li key={index}>{item.MonthlyDonorMoreTitle}</li>
                                            ))}
                                        </ul>

                                        <div className="vector-img rotate-infinite">
                                            <Image src="/assets/vector/logo-vector.png" width={436} height={404} alt='vector'></Image>
                                        </div>
                                    </div>
                                )}
                                {
                                    AccordianData.length > 0 && (
                                        <div className="impact-so-far">
                                            <h2>Impact So Far</h2>
                                            <div className="flex-box">
                                                <figure>
                                                    <Image
                                                        src={
                                                            AccordianData[activeImpactIndex]?.imageSrc ||
                                                            "/assets/images/monthlydoner/detailpage/impact-image.png"
                                                        }
                                                        width={295}
                                                        height={377}
                                                        alt='ico image'
                                                        unoptimized
                                                    />
                                                </figure>

                                                <div className="impact-accordian">
                                                    <Accordion
                                                        data={AccordianData}
                                                        onOpen={(index) => setActiveImpactIndex(index)}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                {
                                    ContributionSwiperData.length > 0 && (
                                        <div className="contribution">
                                            <h2>How Your Contribution Makes a Difference</h2>
                                            <Swipers
                                                className="contribution-swiper"
                                                imageWidth={366}
                                                imageHeight={338}
                                                breakpoints={{
                                                    200: {
                                                        slidesPerView: 1.2,
                                                        spaceBetween: 20,
                                                    },
                                                    768: {
                                                        slidesPerView: 1.8,
                                                        spaceBetween: 25,
                                                    },
                                                    992: {
                                                        slidesPerView: 2,
                                                        spaceBetween: 30,
                                                    },
                                                    1200: {
                                                        slidesPerView: 2,
                                                        spaceBetween: 30,
                                                    },
                                                }}
                                                spaceBetween={20}
                                                speed={1000}
                                                navigation={true}
                                                autoplay={false}
                                                loop={false}
                                                pagination={true}
                                                data={ContributionSwiperData}
                                                swiperNavBtn="white-btn-secondary-border"
                                                swiperNavClass="swiper-nav"
                                            />

                                        </div>

                                    )}
                                {StoriesSwiperData.length > 0 && (
                                    <div className="stories-of-hope">
                                        <h2>Stories of Hope</h2>
                                        <StoriesHope stories={StoriesSwiperData} />
                                    </div>
                                )}
                            </div>
                            <div className="col-right">
                                <h2>Become a Monthly Donor</h2>

                                <div className="donation-box__presets">
                                    <span className="most-popular">
                                        MOST POPULAR
                                    </span>
                                    {presetAmounts.map((preset) => (
                                        <button
                                            key={preset.value}
                                            className={`donation-box__preset-btn ${amount === preset.value ? 'active' : ''}`}
                                            onClick={() => handlePreset(preset.value)}
                                        >
                                            {preset.popular}
                                            {preset.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="donation-box__input-wrapper">
                                    <input
                                        type="text"
                                        className="donation-box__input"
                                        value={customAmount}
                                        onChange={handleCustomInput}
                                        placeholder="₹0"
                                    />
                                </div>

                                <div className="bottom-btn-submit">
                                    <button
                                        className="btn primary-btn"
                                        onClick={() => handleDonateNow(formData)}
                                    >
                                        Donate Now
                                    </button>
                                    {/* <Button className='btn gray-border' href='/'>Share</Button> */}
                                </div>

                            </div>
                        </div>
                    </div>
                </div>
            </section>
            <WhyDonate />
            {FAQSwiperData.length > 0 && (
                <FaqSection data={FAQSwiperData} />
            )}
            {relatedMonthlyDonor.length > 0 && (
                <SimilarMissions data={relatedMonthlyDonor} />
            )}
        </>
    )
}

export default MonthlyDonorDetailPage