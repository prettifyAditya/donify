"use client"
import React from 'react'
import Hero from './Hero'
import ListingCards from './ListingCards'
import "@/uploads/styles/monthly-donar-listing/monthly-donar-listing.css"
import "@/uploads/styles/component/component.css"
import { useGetMonthlyDonorPageQuery } from "@/store/frontendSlice/frontEndHomeAPISlice";
import Loader from '../../atoms/Loader'


const MonthlyDonarListingPage = () => {
    const { data: MonthlyDonorPageData, isLoading } = useGetMonthlyDonorPageQuery();
    const DonateMonthly = MonthlyDonorPageData?.monthlyDonor || [];


    return (
        <>
            <Loader show={isLoading} />
            <Hero donations={DonateMonthly} />
            {
                DonateMonthly.length > 0 && (
                    <ListingCards donations={DonateMonthly} />
                )
            }
        </>
    )
}

export default MonthlyDonarListingPage