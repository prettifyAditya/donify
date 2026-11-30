"use client"

import { useEffect, useRef } from "react";
import Image from 'next/image'
import "@/uploads/styles/ngo-listing/ngo-listing.css"
import DonationCard from '../FundraiserDetailPage/DonationCard'
import Button from '../../atoms/Button'
import Swipers from '../../molecules/Swipers'
import Accordion from '../../molecules/Accordion'
import SimilarNgos from './SimilarNgos'
import { useGetNGORelatedQuery } from "@/store/frontendSlice/frontEndHomeAPISlice";

import "@fancyapps/ui/dist/fancybox/fancybox.css";
import { Fancybox } from "@fancyapps/ui";

const NgoDetailPage = ({ slug, initialData }) => {
    const { data: relatedResult } = useGetNGORelatedQuery(initialData?.NGOID, { skip: !initialData?.NGOID });
    const relatedNGO = relatedResult?.relatedNGO || [];
    const NGOFundType = relatedResult?.ngoFundType || [];
    const ngoFunds = relatedResult?.ngoFund || [];
    const ngoTestimonial = relatedResult?.ngoTestimonial || [];
    const UtiliseFundsMoreData = ngoTestimonial.filter(item => item.NGOTestimonialType === "Utilise Funds") || [];

    const AccordianData = UtiliseFundsMoreData.map((item) => ({
        mainTitle: item.NGOTestimonialName,
        paragraph: item.NGOTestimonialDescription,
        isImageVisible: "ture",
        imageSrc: item.NGOTestimonialImage ? `/onlineImages/NGOImages/${item.NGOTestimonialImage}` : "/assets/images/accordian-img.jpg",
    }));

    const ngoGallery = relatedResult?.ngoGallery || [];
    const GallerySwiperData = ngoGallery.map((item) => ({
        figureImageSrc: item.NGOGalleryImage ? `/onlineImages/NGOImages/${item.NGOGalleryImage}` : "/assets/images/gallery/1.jpg",
        imageWidth: "366",
        imageHeight: "244",
    }));

    const TestimonialsMoreData = ngoTestimonial.filter(item => item.NGOTestimonialType === "Testimonials") || [];
    const TestimonialsAccordianData = TestimonialsMoreData.map((item) => ({
        userName: item.NGOTestimonialName,
        desc: item.NGOTestimonialDescription,
        city: item.NGOTestimonialCityName,
        userImage: item.NGOTestimonialImage ? `/onlineImages/NGOImages/${item.NGOTestimonialImage}` : "/assets/images/NGO/testimonals-user.png",
    }));

    const CustomerDonate = relatedResult?.recentCustomerDonate || [];
    const galleryRef = useRef(null);

    useEffect(() => {
        Fancybox.bind("[data-fancybox='ngo-gallery']", {
            Thumbs: false,
            Toolbar: true,
            Video: {
                autoplay: true,
            },
        });
        return () => {
            Fancybox.unbind("[data-fancybox='ngo-gallery']");
            Fancybox.close();
        };
    }, []);

    const cards = relatedNGO.map((item) => ({
        CardImg: item.NGOLogo ? `/onlineImages/NGOImages/${item.NGOLogo}` : "/assets/images/NGO/icon/1.png",
        NgoName: item.NGOName,
        location: item.CityName,
        fundsRaised: item.FundsRaised,
        donations: item.FundDonations,
        detailHref: `/${item.NGONameURL}`,
        NgoNameURL: item.NGONameURL,
    }));

    return (
        <>
            <section>
                <div className="ngo-detail-secA">
                    <div className="container">
                        <div className="flex-box">
                            <div className="col">
                                <figure>
                                    <Image src={`/OnlineImages/NGOImages/${initialData.NGOLogo}`} width={146} height={146} alt={initialData.NGONameURL} title={initialData.NGOName}></Image>
                                </figure>
                            </div>
                            <div className="col">
                                <h1>{initialData.NGOName} <span><Image src="/assets/images/NGO/green-check-icon.svg" width={27} height={27} alt='checked ico'></Image></span></h1>
                                <p>{initialData.NGOtagline}</p>
                                {
                                    NGOFundType.length > 0 && (
                                        <div className="inside-flex">
                                            {NGOFundType.map((item, index) => (
                                                <span key={index}>{item.NGOTypeName}</span>
                                            ))}
                                        </div>
                                    )
                                }
                            </div>
                            {(Number(initialData.FundsRaised) > 0 || Number(initialData.FundDonations) > 0) && (
                                <>
                                    <div className="col">
                                        {Number(initialData.FundsRaised) > 0 && (
                                            <div className="inside-flex">
                                                <p>Goal</p>
                                                <h4>₹{Number(initialData.FundsRaised || 0).toLocaleString('en-IN')}</h4>
                                            </div>
                                        )}

                                        {Number(initialData.FundDonations) > 0 && (
                                            <div className="inside-flex">
                                                <p>Funds Raised</p>
                                                <h4>₹{Number(initialData.FundDonations || 0).toLocaleString('en-IN')}</h4>
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </section>
            <section>
                <div className="ngo-detail-secB">
                    <div className="container">
                        <div className="flex-box">
                            <div className="left-col">
                                <div className="What-we-do">
                                    <h2>What we do</h2>
                                    <div className="flex">
                                        {initialData.CityName && (
                                            <div className="flex-item">
                                                <figure>
                                                    <Image
                                                        src="/assets/icon/location-primary.svg"
                                                        width={20}
                                                        height={20}
                                                        alt="ico"
                                                    />
                                                </figure>
                                                <p>{initialData.CityName}</p>
                                            </div>
                                        )}
                                        {initialData.NGOEstablished && (
                                            <div className="flex-item">
                                                <figure>
                                                    <Image
                                                        src="/assets/icon/calender-primary.svg"
                                                        width={20}
                                                        height={20}
                                                        alt="ico"
                                                    />
                                                </figure>
                                                <p>
                                                    Founded in {new Date(initialData.NGOEstablished).getFullYear()}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                    {initialData.NGODiscription &&
                                        initialData.NGODiscription !== "<p><br/></p>" && (
                                            <div
                                                dangerouslySetInnerHTML={{
                                                    __html: initialData.NGODiscription,
                                                }}
                                            />
                                        )}
                                </div>
                                {
                                    ngoFunds.length > 0 && (
                                        <div className="our-fundraisers">
                                            <div className="heading">
                                                <h2>Our Fundraisers</h2>
                                            </div>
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
                                                        slidesPerView: 1.5,
                                                        spaceBetween: 25,
                                                    },
                                                    992: {
                                                        slidesPerView: 1.5,
                                                        spaceBetween: 30,
                                                    },
                                                    1200: {
                                                        slidesPerView: 2,
                                                        spaceBetween: 30,
                                                    },
                                                }}
                                                spaceBetween={20}
                                                speed={1000}
                                                autoplay={false}
                                                loop={false}
                                                pagination={true}
                                                paginationType="bullets"
                                                navigation={true}
                                                swiperNavClass="swiper-nav center-full-full"
                                                data={ngoFunds}
                                                swiperNavBtn="white-btn-secondary-border"
                                            />
                                        </div>
                                    )
                                }
                                {
                                    AccordianData.length > 0 && (
                                        <div className="how-we-utilise-funds">
                                            <h2>How we utilise funds</h2>
                                            <Accordion
                                                data={AccordianData}
                                            />
                                        </div>
                                    )
                                }
                                
                                {
                                    GallerySwiperData.length > 0 && (
                                        <div className="gallery" ref={galleryRef}>
                                            <h2>Gallery</h2>
                                            <Swipers
                                                className="gallery-swiper"
                                                imageWidth={366}
                                                imageHeight={244}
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
                                                        slidesPerView: 1.5,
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
                                                pagination={false}
                                                data={GallerySwiperData}
                                                enableFancybox={true}
                                                fancyboxGroup="ngo-gallery"
                                                swiperNavBtn="white-btn-secondary-border"
                                                swiperNavClass="swiper-nav"
                                            />
                                        </div>
                                    )
                                }

                                {
                                    TestimonialsAccordianData.length > 0 && (
                                        <div className="testimonials">
                                            <h2>Testimonials</h2>
                                            <Swipers
                                                className="testimonails-swiper"
                                                swiperSlideCard="TestimonialsCard"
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
                                                        slidesPerView: 1.5,
                                                        spaceBetween: 30,
                                                    },
                                                    1200: {
                                                        slidesPerView: 2,
                                                        spaceBetween: 30,
                                                    },
                                                }}
                                                spaceBetween={20}
                                                speed={1000}
                                                navigation={TestimonialsAccordianData.length > 3}
                                                autoplay={false}
                                                loop={false}
                                                pagination={true}
                                                data={TestimonialsAccordianData}
                                                swiperNavBtn="white-btn-secondary-border"
                                            />
                                        </div>
                                    )
                                }
                            </div>
                            <div className="right-col">
                                <div className="btn-group-one">
                                    <Button className='btn primary-btn' href={`/donate-now?NGO=${initialData.NGONameURL}`}>Donate Now</Button>
                                    {/* <Button className='btn gray-border' href="/">Share</Button> */}
                                </div>
                                {
                                    CustomerDonate.length > 0 && (
                                        CustomerDonate.map((item, index) => (
                                            <DonationCard key={index}
                                                userName={item.IsAnonymous == 1 ? "Anonymous":item.CustomerName}
                                                figureImageSrc={item.IsAnonymous === 1 ? "/onlineImages/CustomerImages/avatar.svg" : item.CustomerImage ? `/onlineImages/CustomerImages/${item.CustomerImage}` : "/onlineImages/CustomerImages/avatar.svg"}
                                                donationAmount={`₹${Number(item.OrderTotalAmount || 0).toLocaleString('en-IN')}`}
                                                donationType="Recent Donation"
                                            />
                                        ))
                                    )
                                }
                                {/* <div className="bottom-btn-flex">
                                    <Button href='#' className='btn secondary-border'>See All</Button>
                                    <Button href='#' className='btn secondary-border'>See Top</Button>
                                </div> */}
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            {
                cards.length > 0 && (
                    <SimilarNgos data={cards} />
                )
            }
        </>
    )
}

export default NgoDetailPage