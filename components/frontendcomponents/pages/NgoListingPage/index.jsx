"use client"
import React, { useState, useMemo } from 'react'
import Hero from './Hero'
import ListingCards from './ListingCards'
import "@/uploads/styles/ngo-listing/ngo-listing.css"
import "@/uploads/styles/component/component.css"
import { useGetNGOPageQuery } from "@/store/frontendSlice/frontEndHomeAPISlice";
import Loader from '../../atoms/Loader'

const NgoListingPage = () => {
    const { data: NGOPageData, isLoading } = useGetNGOPageQuery();
    const ngoList = NGOPageData?.ngo || [];
    const [filters, setFilters] = useState({
        location: "Select Location",
        searchText: "",
    });
    const filteredData = useMemo(() => {
        return ngoList.filter((item) => {
            const matchesLocation = filters.location != "Select Location" ? item.CityName === filters.location : true;
            const matchesSearch = filters.searchText
                ? (item.NGOName + " " + item.NGOEstablished + " " + item.StateName + " " + item.CityName + " " + item.NGOTypeName)
                    .toLowerCase()
                    .includes(filters.searchText.toLowerCase())
                : true;
            return matchesLocation && matchesSearch;
        });
    }, [ngoList, filters]);

    return (
        <>
            <Loader show={isLoading} />
            <Hero ngoData={ngoList} filters={filters} setFilters={setFilters} />
            {
                ngoList.length > 0 && (
                    <ListingCards ngoList={filteredData} />
                )
            }
        </>
    )
}

export default NgoListingPage