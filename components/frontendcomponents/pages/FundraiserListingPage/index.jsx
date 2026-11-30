"use client";
import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Hero from "./Hero";
import ListingCards from "./ListingCards";
import "@/uploads/styles/fundraiser-listing/fundraiser-listing.css";
import "@/uploads/styles/component/component.css";
import { useGetNGOFundPageQuery } from "@/store/frontendSlice/frontEndHomeAPISlice";
import Loader from "../../atoms/Loader";
import FaqsSection from "./FaqsSection";
import ContentDesc from "./ContentDesc";

const FundraiserListingPage = ({ id, name, image, description }) => {
  const searchParams = useSearchParams();
  const ngoParam = searchParams
    ? searchParams.get("NGO") || searchParams.get("ngo")
    : null;
  const { data: NGOFundPageData, isLoading } = useGetNGOFundPageQuery();
  const DonateNGOFund = NGOFundPageData?.ngoFund || [];
  const [filters, setFilters] = useState({
    location: "Select Location",
    ngo: "Select NGO",
    searchText: "",
  });

  useEffect(() => {
    if (DonateNGOFund.length > 0) {
      if (ngoParam) {
        const matched = DonateNGOFund.find(
          (item) =>
            item.NGONameURL?.toLowerCase() === ngoParam.toLowerCase() ||
            item.NGOName?.toLowerCase() === ngoParam.toLowerCase() ||
            item.NGOName?.replace(/\s+/g, "-").toLowerCase() ===
              ngoParam.toLowerCase(),
        );
        if (matched && matched.NGOName) {
          setFilters((prev) => ({ ...prev, ngo: matched.NGOName }));
        } else {
          setFilters((prev) => ({ ...prev, ngo: "Select NGO" }));
        }
      } else {
        if (filters.ngo !== "Select NGO") {
          const exists = DonateNGOFund.some(
            (item) => item.NGOName === filters.ngo,
          );
          if (!exists) {
            setFilters((prev) => ({ ...prev, ngo: "Select NGO" }));
          }
        }
      }
    }
  }, [ngoParam, DonateNGOFund]);

  const filteredData = useMemo(() => {
    return DonateNGOFund.filter((item) => {
      const matchesLocation =
        filters.location != "Select Location"
          ? item.CityName === filters.location
          : true;
      const matchesNGO =
        filters.ngo != "Select NGO"
          ? item.NGOName === filters.ngo ||
            item.NGONameURL?.toLowerCase() === filters.ngo.toLowerCase() ||
            item.NGOName?.toLowerCase() === filters.ngo.toLowerCase()
          : true;
      const matchesSearch = filters.searchText
        ? (
            item.NGOFundName +
            " " +
            item.NGOFundNameURL +
            " " +
            item.NGOTypeName +
            " " +
            item.NGOName +
            " " +
            item.CityName
          )
            .toLowerCase()
            .includes(filters.searchText.toLowerCase())
        : true;
      return matchesLocation && matchesNGO && matchesSearch;
    });
  }, [DonateNGOFund, filters]);

  return (
    <>
      <Loader show={isLoading} />
      <Hero
        data={DonateNGOFund}
        filters={filters}
        setFilters={setFilters}
        id={id}
        name={name}
        image={image}
      />
      <ListingCards ngoFund={filteredData} category={id == "0" ? "0" : id} />
      <ContentDesc description={description} />
      <FaqsSection />
    </>
  );
};

export default FundraiserListingPage;
