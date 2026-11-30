import React from "react";
import Image from "next/image";
import Swipers from "../../molecules/Swipers";

const WhyChoose = () => {
  const cards = [
    {
      figureImage: "/assets/images/NGO-Landing/why-chose-ico/1.svg",
      heading: "Wider Donor Reach",
      description:
        "Connecting your cause directly to a global community eager to make a real difference.",
    },
    {
      figureImage: "/assets/images/NGO-Landing/why-chose-ico/2.svg",
      heading: "Trust and Security",
      description:
        "Safeguarding every transaction so you can focus on driving meaningful impact with complete peace of mind.",
    },
    {
      figureImage: "/assets/images/NGO-Landing/why-chose-ico/3.svg",
      heading: "Social Media Support",
      description:
        "Amplifying your voice across channels to turn your story into a movement that resonates.",
    },
    {
      figureImage: "/assets/images/NGO-Landing/why-chose-ico/4.svg",
      heading: "Easy Campaign Setup",
      description:
        "Getting your initiative off the ground in minutes with intuitive, hassle-free tools.",
    },
    {
      figureImage: "/assets/images/NGO-Landing/why-chose-ico/4.svg",
      heading: "Transparency & Real-Time Dashboards",
      description:
        "Giving you instant, clear sight into your funding and progress every single step of the way.",
    },
  ];

  return (
    <>
      <div className="ngo-landing-secA">
        <div className="container">
          <h2>why choose us</h2>
          <h3>Empowering NGOs to Grow Faster</h3>
          <Swipers
            key={cards.length}
            className="why_choose_slider"
            swiperSlideCard="WhyChooseCard"
            data={cards}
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
                slidesPerView: 2.2,
                spaceBetween: 30,
              },
              1200: {
                slidesPerView: 3,
                spaceBetween: 30,
              },
            }}
            speed={1000}
            navigation={cards.length > 3}
            autoplay={false}
            loop={false}
            pagination={true}
            paginationType="bullets"
            swiperNavBtn="white-btn-secondary-border"
            swiperNavClass="center-full-full"
          />
          {/* <div className="grid-box">
            {cards.map((item, index) => {
              return (
                <div className="col why_choose_card" key={index}>
                  <div className="col-wrap">
                    <figure>
                      <Image
                        src={item.figureImage}
                        height={57}
                        width={57}
                        alt="ico"
                      ></Image>
                    </figure>
                    <figcaption>
                      <h4>{item.heading}</h4>
                      <p>{item.description}</p>
                    </figcaption>
                  </div>
                  <div className="plus">
                    <Image
                      src="/assets/icon/plus-ico.svg"
                      width={14}
                      height={14}
                      alt="plus ico"
                    ></Image>
                  </div>
                </div>
              );
            })}
          </div> */}
        </div>
      </div>
    </>
  );
};

export default WhyChoose;
