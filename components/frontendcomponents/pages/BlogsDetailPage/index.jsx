"use client";
import "@/uploads/styles/blogs-detail/blogs-detail.css";
import React, { useEffect } from "react";
import Image from "next/image";
import Hero from "../../organisms/Hero";
import Swipers from "../../molecules/Swipers";
import Button from "../../atoms/Button";
import { useGetBlogByUrlQuery, useGetRelatedBlogsQuery } from "@/store/backendSlice/blogAPISlice";
import useEnquiry from "@/hooks/useEnquiry";
import Loader from "../../atoms/Loader";

const BlogsDetailPage = ({ slug, initialData }) => {
  const { formData, errors, handleChange, handleSubmit, isLoading } = useEnquiry("Blog Enquire");

  formData.city = initialData?.BlogName;
  const { data: relatedResult } = useGetRelatedBlogsQuery(initialData?.BlogID, { skip: !initialData?.BlogID });
  const relatedBlogs = relatedResult?.data || relatedResult?.result || [];

  return (
    <>
      <Hero
        className="hero-banner blogs-detail-banner"
        bgType="image"
        bgSrc={`/onlineImages/BlogImages/${initialData.BlogImage}`}
        title={initialData.BlogName}
        description={initialData.PostedDate}
      />
      {initialData.Description && initialData.Description != "<p><br/></p>" && (
        <div className="container">
          <div className="detail-flex-box">
            <div
              className="left-col website-content"
              dangerouslySetInnerHTML={{ __html: initialData.Description }}
            />
            <div className="right-col">
              <figure>
                <Image
                  src="/assets/logo.svg"
                  width={80}
                  height={77}
                  alt="ico logo"
                ></Image>
              </figure>
              <form onSubmit={handleSubmit} className="form form-grid">
                <div className={`${formData.name == "" ? "" : "label-up"} form-group`}>
                  <input
                    type="text"
                    name="name"
                    className="form-control"
                    id="name"
                    onChange={handleChange}
                    value={formData.name}
                  />
                  <label htmlFor="name">Full Name</label>
                  <span className="error-message">{errors.name}</span>
                </div>
                <div className={`${formData.email == "" ? "" : "label-up"} form-group`}>
                  <input
                    type="email"
                    name="email"
                    className="form-control"
                    id="email"
                    onChange={handleChange}
                    value={formData.email}
                  />
                  <label htmlFor="email">Email ID</label>
                  <span className="error-message">{errors.email}</span>
                </div>

                <div className={`${formData.phone == "" ? "" : "label-up"} form-group phone-wrap`}>
                  <div className="country-code">
                    <Image src="/assets/images/indian-flag.png" alt="India" width={350} height={332} />
                    <span>+91</span>
                  </div>
                  <input
                    type="tel"
                    name="phone"
                    className="form-control"
                    id="phone"
                    onChange={handleChange}
                    value={formData.phone}
                  />
                  <label htmlFor="phone">Phone No.</label>
                  <span className="error-message">{errors.phone}</span>
                </div>

                <div className={`${formData.message == "" ? "" : "label-up"} form-group full`}>
                  <textarea
                    name="message"
                    id="message"
                    className="form-control"
                    onChange={handleChange}
                    value={formData.message}
                  ></textarea>
                  <label htmlFor="message">Message</label>
                  <span className="error-message">{errors.message}</span>
                </div>
                <div className="submit-btn full">
                  <button className="btn primary-btn" type="submit">
                    Enquire Now
                  </button>
                </div>
              </form>
              <Loader show={isLoading} />
            </div>
          </div>
        </div>
      )}
      {relatedBlogs.length > 0 && (
        <section>
          <div className="similar-blogs">
            <div className="container">
              <h2>Similar Blogs</h2>
              <Swipers
                className="more-similar-blogs"
                swiperSlideCard="BlogsCard"
                imageWidth={381}
                imageHeight={226}
                breakpoints={{
                  300: {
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
                spaceBetween={20}
                speed={1000}
                navigation={relatedBlogs.length > 3}
                autoplay={false}
                loop={false}
                pagination={true}
                paginationType="bullets"
                data={relatedBlogs}
                swiperNavBtn="white-btn-secondary-border"
                swiperNavClass="center-full-full"
              />
            </div>
          </div>
        </section>
      )}
    </>
  );
};

export default BlogsDetailPage;