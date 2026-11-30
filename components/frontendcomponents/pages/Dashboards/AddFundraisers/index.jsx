"use client"

import React, { Suspense } from 'react'
import { useSelector } from 'react-redux'
import { useSearchParams } from 'next/navigation'
import AddUpdNGOFundraiser from '@/app/(admin)/donify-admin/add-ngo-fundraiser-front/page'
// import "@/public/admin-assets/dashboardStyle/style.css";

const DashboardAddNgoFundraiser = () => {
    const searchParams = useSearchParams();
    const user = useSelector((state) => state.auth?.user);
    const ngoID = user?.NGOName || null;
    const customerID = user?.CustomerID || null;
    return (
        <Suspense fallback={<div>Loading NGO details...</div>}>
            <AddUpdNGOFundraiser ngoIDProp={ngoID} customerIDProp={customerID} typeProp="frontend" />
        </Suspense>
    )
}

export default DashboardAddNgoFundraiser   