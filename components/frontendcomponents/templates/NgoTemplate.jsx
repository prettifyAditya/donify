import React from 'react'
import LandingHeader from '../organisms/LandingHeader'
import Footer from '../organisms/Footer'
import { ReduxProvider } from "@/store/ReduxProvider";

const NgoTemplate = ({ children }) => {
    return (
        <>
            <ReduxProvider>
                <LandingHeader />
                {children}
                <Footer />
            </ReduxProvider>
        </>
    )
}

export default NgoTemplate