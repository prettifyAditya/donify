"use client";
import React from "react";
import Image from "next/image";
import Select from "../../atoms/Select";
import "@/uploads/styles/component/custom-dropdown/custom-dropdown.css";

const Hero = ({ data = [], filters, setFilters, id, name, image }) => {
  const DDCity = [
    "Select Location",
    ...new Set(data.map((item) => item.CityName)),
  ];
  const DDNGO = ["Select NGO", ...new Set(data.map((item) => item.NGOName))];
  const handleSubmit = (e) => {
    e.preventDefault();
  };
  return (
    <>
      <div className="fundraiser-listing-banner">
        <div className="banner">
          <Image src={image} width={1394} height={414} alt="banner img"></Image>
          <div className="banner-wrapper">
            <div className="container">
              <div className="heading">
                <h1>{name}</h1>
                <p>
                  Education is the foundation of personal growth, social
                  development, and a progressive society. It empowers
                  individuals with the knowledge, skills, and confidence needed
                  to navigate an ever-changing world. Beyond academic learning,
                  education encourages critical thinking, creativity,
                  problem-solving, and the ability to make informed decisions.
                </p>
              </div>
              <div className="search-bar">
                <form onSubmit={handleSubmit}>
                  <Select
                    variant="quinary"
                    label="Location"
                    name="location"
                    className="location-dropdown"
                    id="location"
                    options={DDCity}
                    value={filters.location}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        location: e.target.value,
                      }))
                    }
                  />

                  <Select
                    variant="quinary"
                    label="NGOs"
                    name="ngos"
                    className="ngos-dropdown"
                    id="ngos"
                    options={DDNGO}
                    value={filters.ngo}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, ngo: e.target.value }))
                    }
                  />

                  <div className={`custom-search`}>
                    <figure className="search-icon-wrap">
                      <Image
                        src="/assets/icon/search-gray.svg"
                        alt="search"
                        width={20}
                        height={20}
                      />
                    </figure>

                    <input
                      type="search"
                      placeholder="Search NGOs or Fundraiser"
                      className="search-input-field"
                      value={filters.searchText}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          searchText: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <button className="btn primary-btn">Search</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Hero;
