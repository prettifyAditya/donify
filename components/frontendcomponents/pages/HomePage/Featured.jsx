import React from "react";
import Image from "next/image";

const Featured = ({ logo }) => {
  const data = [
    { ImageSrc: "/assets/images/Home/featured/1.png" },
    { ImageSrc: "/assets/images/Home/featured/2.png" },
    { ImageSrc: "/assets/images/Home/featured/3.png" },
    { ImageSrc: "/assets/images/Home/featured/4.png" },
    { ImageSrc: "/assets/images/Home/featured/5.png" },
    { ImageSrc: "/assets/images/Home/featured/6.png" },
  ];
  return (
    <>
      <section>
        <div className="home-secK">
          <div className="container">
            <h2>Our Partners</h2>

            <div className="grid-box">
              {logo.map((items, index) => {
                return (
                  <figure key={index}>
                    <Image
                      src={`/onlineImages/LogoImages/${items.LogoImage}`}
                      height="74"
                      width="130"
                      alt={items.LogoName}
                    ></Image>
                  </figure>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Featured;
