"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import "@/uploads/styles/fundraiser-listing/fundraiser-listing.css";
import "@/uploads/styles/component/component.css";
import "@fancyapps/ui/dist/fancybox/fancybox.css";
import { Fancybox } from "@fancyapps/ui";
import Button from "../../atoms/Button";
import DonationCard from "./DonationCard";
import Swipers from "../../molecules/Swipers";
import FaqSection from "./FaqSection";
import SimilarFundraisers from "./SimilarFundraisers";
import { useGetNGOFundRelatedQuery } from "@/store/frontendSlice/frontEndHomeAPISlice";
import { useDispatch } from "react-redux";
import { setCustomerDonate } from "../../../../store/frontendSlice/donateNowReducer";
import { useRouter } from "next/navigation";

const getFundraiserGalleryMediaUrl = (fileName) => {
  if (!fileName) return null;
  if (/^(blob:|data:|https?:\/\/)/i.test(fileName)) return fileName;
  const clean = String(fileName)
    .replace(/^\/+/, "")
    .replace(/^(uploads\/)?onlineimages\/ngofundimages\//i, "");
  return `/onlineImages/NGOFundImages/${clean}`;
};

const isGalleryVideo = (fileName) =>
  /\.(mp4|webm|ogg|mov|m4v|avi|mkv)(?:[?#].*)?$/i.test(fileName || "");

const FundraiserDetailPage = ({ slug, initialData }) => {
  const dispatch = useDispatch();
  const router = useRouter();
  const cards = [
    initialData?.NGOFundBanner1,
    initialData?.NGOFundBanner2,
    initialData?.NGOFundBanner3,
    initialData?.NGOFundBanner4,
    initialData?.NGOFundBanner5,
  ]
    .filter(Boolean)
    .map((banner) => ({
      figureImageSrc: `/OnlineImages/NGOFundImages/${banner}`,
      imageWidth: "830",
      imageHeight: "462",
    }));
  const { data: relatedResult } = useGetNGOFundRelatedQuery(
    initialData?.NGOFundID,
    { skip: !initialData?.NGOFundID },
  );
  const fundraiserGallery = Array.isArray(relatedResult?.galleryNGOFund)
    ? relatedResult.galleryNGOFund
    : [];
  const GallerySwiperData = fundraiserGallery
    .map((item) => {
      const media =
        item.NGOFundGalleryImage ||
        item.ngoFundGalleryImage ||
        item.NgoFundGalleryImage;
      if (!media) return null;
      return {
        figureImageSrc: getFundraiserGalleryMediaUrl(media),
        imageWidth: "366",
        imageHeight: "244",
        isVideo: isGalleryVideo(media),
        caption:
          item.NGOFundGalleryName ||
          item.ngoFundGalleryName ||
          item.NgoFundGalleryName ||
          "",
      };
    })
    .filter(Boolean);
  const GalleryImageData = GallerySwiperData.filter((item) => !item.isVideo);
  const GalleryVideoData = GallerySwiperData.filter((item) => item.isVideo);
  const CustomerDonate = relatedResult?.recentCustomerDonate || [];
  const FaqNGOFundreData = relatedResult?.moFaqNGOFundreData || [];
  const FAQSwiperData = FaqNGOFundreData.map((item) => ({
    mainTitle: item.NGOFundFaqQuestion,
    paragraph: item.NGOFundFaqAnswer,
  }));
  
  console.log("GalleryImage===Data", GalleryImageData)
  console.log("GalleryVideo===Data==", GalleryVideoData)
  const relatedNGOFund = relatedResult?.relatedNGOFund || [];
  useEffect(() => {
    Fancybox.bind("[data-fancybox='fundraiser-gallery']", {
      Thumbs: false,
      Toolbar: true,
      Video: {
        autoplay: true,
      },
    });
    return () => {
      Fancybox.unbind("[data-fancybox='fundraiser-gallery']");
      Fancybox.close();
    };
  }, []);
  const [formData, setFormData] = useState({
    NGOFundID: initialData.NGOFundID,
    CustomerDonateType: "Fund",
    CustomerDonateFor: initialData.NGOFundName,
    CustomerDonateImage: `/OnlineImages/NGOFundImages/${initialData.NGOFundImage}`,
    CustomerDonateAmount: 3000,
    Url: slug,
  });
  const rawRaised = Number(initialData.FundsRaisedNew) || 0;
  const rawGoal = Number(initialData.TotalNGOFundsRaised) || 0;
  const progressPercent =
    rawGoal > 0 ? Math.min(100, Math.max(0, (rawRaised / rawGoal) * 100)) : 0;
  const totalDonors = CustomerDonate[0]?.TotalDonations || 0;
  const handleDonateNow = (data) => {
    dispatch(
      setCustomerDonate({
        ...data,
        CustomerDonateType: "Fund",
      }),
    );
    router.push("/pay-now");
  };

  return (
    <>
      <div className="fundraiser-detail">
        <div className="container">
          <div className="flex-box">
            <div className="left-col">
              <div className="card-tags">
                <span className="verified">
                  <span className="icon">✔</span>
                  Verified
                </span>
                <span className="tax">Tax benefits available</span>
                <span className="category">{initialData.NGOTypeName}</span>
              </div>
              <h1>{initialData.NGOFundName}</h1>
              <div className="fundraiser-detail-figure">
                <Swipers
                  className="fundraiser-detail-swiper"
                  imageWidth={830}
                  imageHeight={462}
                  slidesPerView={1}
                  spaceBetween={0}
                  speed={1000}
                  navigation={true}
                  autoplay={false}
                  loop={false}
                  pagination={true}
                  paginationType="bullets"
                  data={cards}
                  swiperNavBtn="white-btn"
                  swiperNavClass="center-full"
                />
              </div>
              <h2>Organizer</h2>
              <div className="organizer-card">
                <div className="flex-box">
                  <div className="lef">
                    <figure>
                      <Image
                        src={`/OnlineImages/NGOImages/${initialData.NGOLogo}`}
                        height={68}
                        width={68}
                        alt={initialData.NGONameURL}
                        title={initialData.NGOName}
                      ></Image>
                    </figure>
                    <figcaption>
                      <h5>{initialData.NGOName}</h5>
                      <p>{initialData.CityName}</p>
                    </figcaption>
                  </div>
                  <Button
                    className="btn secondary-btn"
                    href={`/${initialData.NGONameURL}`}
                  >
                    Know More
                  </Button>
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
              <h2>Donate Via</h2>
              <div className="donate-via-grid">
                <div className="col">
                  <figure>
                    <Image
                      src="/assets/images/fundraisers-card/donate-via/1.png"
                      height={48}
                      width={48}
                      alt="ico"
                    ></Image>
                  </figure>
                  <h6>Google Pay and UPI</h6>
                </div>
                <div className="col">
                  <figure>
                    <Image
                      src="/assets/images/fundraisers-card/donate-via/2.svg"
                      height={48}
                      width={48}
                      alt="ico"
                    ></Image>
                  </figure>
                  <h6>Credit & Debit Cards</h6>
                </div>
                <div className="col">
                  <figure>
                    <Image
                      src="/assets/images/fundraisers-card/donate-via/3.svg"
                      height={48}
                      width={48}
                      alt="ico"
                    ></Image>
                  </figure>
                  <h6>Internet Banking & Transfer</h6>
                </div>
              </div>
              {initialData.NGOFundDescription &&
                initialData.NGOFundDescription !== "<p><br/></p>" && (
                  <div
                    className="content"
                    dangerouslySetInnerHTML={{
                      __html: initialData.NGOFundDescription,
                    }}
                  />
                )}
              {GallerySwiperData.length > 0 && (
                <div className="gallery">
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
                    fancyboxGroup="fundraiser-gallery"
                    swiperNavBtn="white-btn-secondary-border"
                    swiperNavClass="swiper-nav"
                  />
                </div>
              )}
            </div>

            <div className="right-col">
              <div className="funding">
                <h5>
                  Raised: <span>₹{rawRaised.toLocaleString("en-IN")}</span>
                </h5>
                <p>Goal: ₹{rawGoal.toLocaleString("en-IN")}</p>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${progressPercent}%` }}
                  role="progressbar"
                  aria-valuenow={Math.round(progressPercent)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  {" "}
                </div>
              </div>
              <div className="btn-group-one">
                <button
                  className="btn primary-btn"
                  onClick={() => handleDonateNow(formData)}
                >
                  Donate Now
                </button>
                {/* <Button className="btn gray-border" href="/">
                  Share
                </Button> */}
              </div>
              <div className="donation-card-wrapper">
                {CustomerDonate.length > 0 &&
                  CustomerDonate.map((item, index) => (
                    <DonationCard
                      key={index}
                      figureImageSrc={
                        item.IsAnonymous === 1
                          ? "/onlineImages/CustomerImages/avatar.svg"
                          : item.CustomerImage
                            ? `/onlineImages/CustomerImages/${item.CustomerImage}`
                            : "/onlineImages/CustomerImages/avatar.svg"
                      }
                      userName={
                        item.IsAnonymous == 1 ? "Anonymous" : item.CustomerName
                      }
                      donationAmount={`₹${item.OrderTotalAmount}`}
                      donationType="Recent Donation"
                    />
                  ))}
              </div>
              <h5 className="donor-count">
                <Image
                  src="/assets/images/fundraisers-card/heart.svg"
                  width="19"
                  height="17"
                  alt="heart icon"
                />
                {totalDonors.toLocaleString("en-IN")} Donations
              </h5>
            </div>
          </div>
        </div>
      </div>
      {FAQSwiperData.length > 0 && <FaqSection data={FAQSwiperData} />}
      {relatedNGOFund.length > 0 && (
        <SimilarFundraisers data={relatedNGOFund} />
      )}
    </>
  );
};

export default FundraiserDetailPage;
