"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSelector } from "react-redux";
import "../../../../uploads/styles/home/home.css";
import Hero from "../../organisms/Hero";
import AboutDonify from "./AboutDonify";
import ReelSection from "./ReelSection";
// import EmpoweringCommunities from "./EmpoweringCommunities"
import Featured from "./Featured";
import MonthlyDoner from "./MonthlyDoner";
import NGOs from "./NGOs";
import OurFocused from "./OurFocused";
import OurPartners from "./OurPartners";
import RaisingFunds from "./RaisingFunds";
import TopDonation from "./TopDonation";
import TransformativeJourney from "./TransformativeJourney";
import TrendingFundraisers from "./TrendingFundraisers";
import { useGetHomePageQuery } from "@/store/frontendSlice/frontEndHomeAPISlice";
import { useModalStore } from "@/store/modelStore";
// import loading from '@/app/loading.tsx';
import Loading from "@/app/loading";
import Link from "next/link";

//Home Tag Line Donify is a purpose driven crowdfunding platform enabling individuals, medical causes, and NGOs to raise funds efficiently in India, supported by strong governance, transparency, and donor       .
const HomePage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isLoggedIn = useSelector((state) => state.auth?.isLoggedIn);
  const openLogin = useModalStore((state) => state.openLogin);
  const { data: homePageData, isLoading } = useGetHomePageQuery();

  useEffect(() => {
    if (searchParams.get("openEnrollNGO") === "true") {
      if (isLoggedIn) {
        router.replace("/my-contributions");
      } else {
        openLogin();
      }
    }
  }, [isLoggedIn, openLogin, router, searchParams]);

  const recentCustomerDonate = homePageData?.recentCustomerDonate || [];
  const monthlyDonorList = homePageData?.monthlyDonor || [];
  const DonateMonthly = monthlyDonorList.slice(1);
  const NGoFund = homePageData?.ngoFund || [];
  const rasingfundDonify = homePageData?.rasingfundDonify || [];
  const ngo = homePageData?.ngo || [];
  const testimonial = homePageData?.testimonial || [];
  const transformativeTestimonials =
    testimonial.filter((item) => item.TestimonialType === "Transformative") ||
    [];
  const logo = homePageData?.logo || [];
  const nGOFundTypes = homePageData?.nGOFundTypes || [];
  isLoading ? <Loading show={true} /> : null;
  return (
    <>
      <Hero
        heroType="homepage"
        slideData={sliderData}
        className="hero-banner home-banner"
        title="India's Trusted Digital Donation Ecosystem"
        description="Welcome to Donify, India’s most trusted online donation hub designed to turn compassion into real-world change. Our platform connects generous individuals with verified grassroot non profits and social causes."
        tagline="Donation Hai to Donify!"
        btnChildren="Donate Now"
        btnClassName="btn primary-btn"
        firstBtnHref="/donate-now"
      />

      {recentCustomerDonate.length > 0 && (
        <TopDonation donations={recentCustomerDonate} />
      )}
      <AboutDonify about={homePageData?.homeAboutDonify} />
      <ReelSection />
      <OurFocused donatdata={NGoFund.find((item) => item.NGOFundID === 5)} />
      {/* {
                DonateMonthly.length > 0 && (
                    <MonthlyDoner donateMonthly={DonateMonthly} />
                )
            } */}
      {NGoFund.length > 0 && <TrendingFundraisers ngoFund={NGoFund} />}
      {/* {
                ngo.length > 0 && (
                    <NGOs ngos={ngo} />
                )
            } */}
      {rasingfundDonify.length > 0 && (
        <RaisingFunds ngoFund={rasingfundDonify} />
      )}
      {testimonial.length > 0 && <OurPartners testimonials={testimonial} />}
      {/* <EmpoweringCommunities /> */}
      {transformativeTestimonials.length > 0 && (
        <TransformativeJourney testimonials={transformativeTestimonials} />
      )}
      {logo.length > 0 && <Featured logo={logo} />}

      {nGOFundTypes.length > 0 && (
        <div className="home-secL">
          <div className="container">
            <div className="heading">
              <h2>Donate to Trusted NGOs Across India</h2>
              <p>
                Support meaningful causes. Create lasting impact. Empower
                communities. Get regular updates. Make a difference.
              </p>
            </div>

            <div className="grid-box">
              {nGOFundTypes.map((item, index) => {
                const imageSrc = item.NGOTypeHomeImage
                  ? `/onlineImages/NGOTypeImages/${item.NGOTypeHomeImage}`
                  : item.NGOTypeImage
                    ? `/onlineImages/NGOTypeImages/${item.NGOTypeImage}`
                    : "/assets/images/Fundraisers-Page/product-listing-banner.png";
                const href = `/donate-now/${item.NGOTypeNameURL || item.NGOTypeID}`;

                return (
                  <Link
                    href={href}
                    className="col"
                    key={item.NGOTypeID || index}
                  >
                    <div className="card-top">
                      <div className="image-wrapper">
                        <img
                          src={imageSrc}
                          alt={item.NGOTypeName || "NGO Fund Type"}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src =
                              "/assets/images/Fundraisers-Page/product-listing-banner.png";
                          }}
                        />
                      </div>
                      <div className="overlay-content">
                        <h3 className="mission-title">{item.NGOTypeName}</h3>
                      </div>
                    </div>

                    <div className="card-bottom">
                      <div className="badge-wrap">
                        <span className="verified">
                          <span className="icon">✔</span>
                          Verified
                        </span>
                        <span className="tax">Tax benefits available</span>
                      </div>
                      {/* <p className="card-desc">
                                                 {item.NGOTypeName}
                                            </p> */}
                      <button type="button" className="btn primary-btn">
                        Donate Now
                      </button>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default HomePage;

const sliderData = [
  { mediaSrc: "/assets/video/home-banner.mp4" },
  { mediaSrc: "/assets/images/Home/home-banner1.jpg" },
  { mediaSrc: "/assets/images/Home/home-banner2.jpg" },
  { mediaSrc: "/assets/images/Home/home-banner3.jpg" },
];
