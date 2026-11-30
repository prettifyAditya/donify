"use client";

import React, { Suspense } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "next/navigation";
import AddUpdNGO from "@/app/(admin)/donify-admin/add-ngo-frontend/page";
// import "@/public/admin-assets/dashboardStyle/style.css";

const DashboardAddNgo = () => {
  const searchParams = useSearchParams();
  const user = useSelector((state) => state.auth?.user);
  const ngoID = user?.NGOName || null;
  const customerID = user?.CustomerID || null;

  return (
    <Suspense fallback={<div>Loading NGO details...</div>}>
      <AddUpdNGO
        ngoIDProp={ngoID}
        customerIDProp={customerID}
        typeProp="frontend"
      />
    </Suspense>
  );
};

export default DashboardAddNgo;
