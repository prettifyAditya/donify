"use client"
import React from 'react'
import Hero from './Hero'
import "@/uploads/styles/ngo-ladning/ngo-landing.css"
import "@/uploads/styles/component/component.css"
import FaqSection from './FaqSection'
import WhyChoose from './WhyChoose'
import HowItWorks from './HowItWorks'
import NgoNetwork from './NgoNetwork'
import NgoTestimonials from './NgoTestimonials'
import { useGetEnrollNGOPageQuery } from "@/store/frontendSlice/frontEndHomeAPISlice";
import Loader from '../../atoms/Loader'

const NgoLandingPage = () => {
    const { data: EnrollNGOPageData, isLoading } = useGetEnrollNGOPageQuery();
    const ngo = EnrollNGOPageData?.ngo || [];

    React.useEffect(() => {
        if (!isLoading && window.location.hash) {
            const element = document.getElementById(window.location.hash.substring(1));
            if (element) {
                setTimeout(() => {
                    element.scrollIntoView({ behavior: 'smooth' });
                }, 100);
            }
        }
    }, [isLoading]);


    return (
        <>
            <Loader show={isLoading} />
            <Hero />
            <WhyChoose />
            <HowItWorks />
            <NgoNetwork />
            {
                ngo.length > 0 && (
                    <NgoTestimonials ngos={ngo} />
                )
            }
            <FaqSection />
        </>
    )
}

export default NgoLandingPage