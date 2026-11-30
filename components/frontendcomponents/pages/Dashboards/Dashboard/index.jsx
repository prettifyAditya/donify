"use client";
import React, { useState, useMemo } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import DonationTable from "./DonationTable";
import NgoDashboardSummry from "./NgoDashboardSummry";
import { PaymentTable } from "./PaymentTable";
import { useSelector, useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { useGetCustomerDashboardReportQuery } from "@/store/backendSlice/customerAPISlice";
import { useUpdateNGOPaymentStatusMutation } from "@/store/backendSlice/customerNGOPaymentAPISlice";
import toast from "react-hot-toast";
import Select from "@/components/frontendcomponents/atoms/Select";
import { logout } from "@/store/slices/authSlice";
import { useGetNGOByIDQuery } from "@/store/backendSlice/ngoAPISlice";
import AdminFundraisersCard from "@/components/frontendcomponents/molecules/AdminFundraisersCard";
import Loader from "@/components/frontendcomponents/atoms/Loader";

const DashboardMain = () => {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const isNGO = user?.CustomerType === "NGO";
  const [confirming, setConfirming] = useState(null);
  const ngoID = user?.NGOName || null;
  const {
    data: dashboardReport,
    isLoading,
    error,
    refetch,
  } = useGetCustomerDashboardReportQuery(user?.CustomerID, {
    skip: !isLoggedIn || !user?.CustomerID,
  });
  const {
    data: ngoResponse,
    isSuccess,
    isLoading: isFetching,
  } = useGetNGOByIDQuery(ngoID, {
    skip: !ngoID,
    refetchOnMountOrArgChange: true,
  });
  const recentDonation = dashboardReport?.recentDonation || [];
  const recentMyDonation = dashboardReport?.recentMyDonation || [];
  const recentMyPayment = dashboardReport?.recentPayment || [];
  const totals = dashboardReport?.totalCount?.[0] || {};

  const [updatePaymentStatus] = useUpdateNGOPaymentStatusMutation();
  const fundList = Array.isArray(dashboardReport?.ngiFundSummry)
    ? dashboardReport.ngiFundSummry
    : [];

  const analyticsConfig = [
    {
      icon: "1.svg",
      label: isNGO ? "Total Donations Received" : "Total Amount Contributed",
      key: isNGO ? "TotalMyDonation" : "TotalAmountDonated",
      isCurrency: true,
    },
    {
      icon: "2.svg",
      label: isNGO ? "Today's Donations" : "Number of Contribution",
      key: isNGO ? "TotalTodayMyDonation" : "TotalNumberofDonations",
      isCurrency: isNGO,
    },
    {
      icon: "3.svg",
      label: isNGO ? "This Month's Donations" : "Active Monthly Contribution",
      key: isNGO ? "TotalThisMonthMyDonation" : "TotalActiveMonthlyDonors",
      isCurrency: isNGO,
    },
    {
      icon: "4.svg",
      label: isNGO ? "This Year's Donations" : "Monthly Contribution Total",
      key: isNGO ? "TotalThisYearDonation" : "TotalMonthlyTotal",
      isCurrency: true,
    },
    ...(isNGO
      ? [
          {
            icon: "3.svg",
            label: "Confirmed Payments",
            key: "TotalConfirmedPayment",
            isCurrency: true,
          },
          {
            icon: "3.svg",
            label: "Pending Payments",
            key: "TotalPendingPayment",
            isCurrency: true,
          },
        ]
      : []),
  ];

  const getCurrentFinancialYear = () => {
    const today = new Date();

    const year =
      today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;

    return `${year}-${year + 1}`;
  };
  const currentFinancialYear = getCurrentFinancialYear();
  const [selectedDonateFor, setSelectedDonateFor] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("DonateForFinancialYear");

      // Agar stored FY current options mein available hai
      if (stored) {
        return stored;
      }
    }

    return currentFinancialYear;
  });
  const [selectedNGOType, setSelectedNGOType] = useState("active");
  const ngoActiveFundRaise = dashboardReport?.ngoActiveFundRaise || [];
  const ngoInActiveFundRaise = dashboardReport?.ngoInActiveFundRaise || [];
  const ngoCampaignClosed = dashboardReport?.ngoCampaignClosed || [];

  const donateForFinancialYear = useMemo(() => {
    const currentFY = getCurrentFinancialYear();
    const startYear = 2026;

    const currentStartYear = parseInt(currentFY.split("-")[0]);

    return Array.from(
      { length: currentStartYear - startYear + 1 },
      (_, index) => {
        const year = startYear + index;
        return `${year}-${year + 1}`;
      },
    );
  }, []);
  const NGOAnalyticsData = [
    {
      key: "active",
      icon: "/assets/images/Dashboard/icon/1.svg",
      label: "Active Fundraiser",
      data: ngoActiveFundRaise,
    },
    {
      key: "inactive",
      icon: "/assets/images/Dashboard/icon/2.svg",
      label: "InActive Fundraiser",
      data: ngoInActiveFundRaise,
    },
    {
      key: "closed",
      icon: "/assets/images/Dashboard/icon/3.svg",
      label: "Campaign Closed",
      data: ngoCampaignClosed,
    },
  ];
  //const selectedNGOData = NGOAnalyticsData.find((item) => item.key === selectedNGOType)?.data || [];
  const selectedNGOData = useMemo(() => {
    const data =
      NGOAnalyticsData.find((item) => item.key === selectedNGOType)?.data || [];

    return data.filter((item) => item.DonarFinancialYear === selectedDonateFor);
  }, [
    selectedNGOType,
    selectedDonateFor,
    ngoActiveFundRaise,
    ngoInActiveFundRaise,
    ngoCampaignClosed,
  ]);
  // const NGOAnalyticsData = analyticsNGOConfig.map((c) => ({
  //   figureImage: `/assets/images/Dashboard/icon/${c.icon}`,
  //   text: c.label
  // }));

  const AnalyticsData = analyticsConfig.map((c) => ({
    figureImage: `/assets/images/Dashboard/icon/${c.icon}`,
    text: c.label,
    number: c.isCurrency ? `₹${totals[c.key] ?? 0}` : `${totals[c.key] ?? 0}`,
  }));
  //item.ReceiptName ||

  const RecentDonation = recentDonation.map((item) => ({
    name: item.CustomerDonateFor,
    NGOName: item.NGOName,
    CustomerFullAddress: item.CustomerFullAddress,
    CustomerPanCardNo: item.CustomerPanCardNo,
    orderNo: item.OrderNo || item.OrderInvoiceNo,
    image:
      item.CustomerDonateType == "Fund"
        ? `/onlineImages/NGOImages/${item.DonateImage}`
        : `/onlineImages/MonthlyDonorImages/${item.DonateImage}`,
    category: item.DonateCategory,
    nGOName: item.NGOName,
    amount: `₹${item.OrderTotalAmount}`,
    tipamount: `₹${item.OrderTipAmount}`,
    totalamount: `₹${item.TotalAmount}`,
    date: item.OrderDate,
    receiptName: item.isAnonymous ? "Anonymous" : item.ReceiptName,
    status: item.DonateStatus,
    transactionID: item.TransactionID,
    isAnonymous: item.IsAnonymous,
    href:
      item.CustomerDonateType == "Fund"
        ? `/donate-now/${item.DonateURL}`
        : `/donate/${item.DonateURL}`,
  }));

  const RecentMyDonation = recentMyDonation.map((item) => ({
    name: item.ReceiptName || item.CustomerDonateFor,
    NGOName: item.NGOName,
    orderNo: item.OrderNo || item.OrderInvoiceNo,
    image:
      item.CustomerDonateType == "Fund"
        ? `/onlineImages/NGOImages/${item.DonateImage}`
        : `/onlineImages/MonthlyDonorImages/${item.DonateImage}`,
    category: item.DonateCategory,
    nGOName: item.NGOName,
    amount: `₹${item.OrderTotalAmount}`,
    tipamount: `₹${item.OrderTipAmount}`,
    totalamount: `₹${item.TotalAmount}`,
    date: item.OrderDate,
    status: item.DonateStatus,
    transactionID: item.TransactionID,
    CustomerPanCardNo: item.CustomerPanCardNo,
    CustomerFullAddress: item.CustomerFullAddress,
    href:
      item.CustomerDonateType == "Fund"
        ? `/donate-now/${item.DonateURL}`
        : `/donate/${item.DonateURL}`,
  }));

  const handleConfirm = async (item) => {
    if (!confirm("Are you sure you want to confirm this payment?")) return;
    setConfirming(item.CustomerNGOPaymentID);
    try {
      const res = await updatePaymentStatus({
        customerNGOPaymentID: item.CustomerNGOPaymentID,
        updatedBy: user?.UserFullName || user?.CustomerName || "Customer",
      }).unwrap();

      const parsed =
        typeof res === "string"
          ? (() => {
              try {
                return JSON.parse(res);
              } catch {
                return { success: true };
              }
            })()
          : res;

      if (parsed?.success !== false) {
        toast.success("Payment confirmed successfully!");
        refetch();
      } else {
        toast.error(parsed?.message || "Failed to confirm payment.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong.");
    } finally {
      setConfirming(null);
    }
  };

  const handleLogout = () => {
    const confirmed = window.confirm("Are you sure you want to log out?");
    if (!confirmed) return;
    dispatch(logout());
    router.push("/");
  };

  return (
    <>
      <Loader show={isLoading} />

      <style>{`.top-flex.active {font-weight: 600;}`}</style>

      <div className="main-dashboard">
        <div className="welcome-banner">
          <figure>
            <img
              src={
                isNGO
                  ? user?.CustomerImage
                    ? `/uploads/onlineImages/NGOImages/${user.CustomerImage}`
                    : "/assets/images/user_profile.png"
                  : user?.CustomerImage
                    ? `/uploads/onlineImages/CustomerImages/${user.CustomerImage}`
                    : "/assets/images/user_profile.png"
              }
              width={138}
              height={138}
              alt="stamp"
            />
          </figure>
          <figcaption>
            <h4>
              {isNGO ? (
                <>Welcome {ngoResponse?.data?.NGOName}</>
              ) : (
                <>Welcome, {user?.CustomerName} !</>
              )}
            </h4>
            <p>
              {isNGO ? (
                <>
                  Here is your live campaign details—track real-time funds
                  raised, donor count, and settlement details
                </>
              ) : (
                <>
                  {RecentDonation.length > 0 ? (
                    <>
                      Track your contributions and explore the total impact
                      you've made.
                    </>
                  ) : (
                    <>
                      Thank you for joining our community. Discover trusted NGOs
                      and see how even a small contribution can make a big
                      difference.
                    </>
                  )}
                </>
              )}
            </p>
            <div className="btn-wrap">
              {isNGO ? (
                <Link href="/my-ngo" className="btn secondary-border">
                  My NGO
                </Link>
              ) : (
                <Link href="/my-contributions" className="btn secondary-border">
                  My Contributions
                </Link>
              )}
              <button
                type="button"
                className="btn primary-btn"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </figcaption>
          <div className="logo-wrapper">
            <div className="circle-wrapper">
              <Image
                className="rotate-infinite-slow"
                src="/assets/images/logo/logo-donify-circle.svg"
                width={405}
                height={372}
                alt="circle-logo"
              ></Image>
              <Image
                className="d-donify"
                src="/assets/images/logo/logo-donify-d.svg"
                width={121}
                height={131}
                alt="d-logo"
              ></Image>
            </div>
          </div>
        </div>
        {isNGO ? (
          <>
            <div className="tab-nav">
              {NGOAnalyticsData.map((item, index) => {
                const isSelected = selectedNGOType === item.key;
                return (
                  <div
                    className={`item ${isSelected ? "active" : ""}`}
                    onClick={() => setSelectedNGOType(item.key)}
                    key={index}
                  >
                    {item.label}
                  </div>
                );
              })}
              <div className="col select-dropdown-custom" key={4}>
                <Select
                  variant="quinary"
                  label="Financial Year"
                  name="FinancialYear"
                  className="category-dropdown"
                  id="fundraiser-donate-for"
                  value={selectedDonateFor}
                  onChange={(e) => {
                    setSelectedDonateFor(e.target.value);
                    localStorage.setItem(
                      "DonateForFinancialYear",
                      e.target.value,
                    );
                  }}
                  options={donateForFinancialYear}
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <div className={`grid-box ${isNGO ? "large_grid" : ""}`}>
              {AnalyticsData.map((item, index) => {
                return (
                  <div className="col" key={index}>
                    <div className="top-flex">
                      <figure>
                        <Image
                          src={item.figureImage}
                          width={25}
                          height={25}
                          alt="ico"
                        ></Image>
                      </figure>
                      <p>{item.text}</p>
                    </div>
                    <h4>{item.number}</h4>
                  </div>
                );
              })}
            </div>
          </>
        )}
        {isNGO ? (
          <>
            <h4 className="sec_title">
              {selectedNGOType === "active"
                ? "Active Fundraiser"
                : selectedNGOType === "inactive"
                  ? "InActive Fundraiser"
                  : "Closed Campaigns Fundraiser"}
            </h4>

            <NgoDashboardSummry
              donations={selectedNGOData}
              PlatfromFee={ngoResponse?.data?.NGOPlatformFee}
              message={
                selectedNGOType === "active"
                  ? "Active Fundraiser"
                  : selectedNGOType === "inactive"
                    ? "InActive Fundraiser"
                    : "Closed Campaigns Fundraiser"
              }
            />
          </>
        ) : (
          <></>
        )}
        {/* {selectedNGOData.length > 0 ? (
          <>
            <h4 className="sec_title">
              {selectedNGOType === "active"
                ? "Active Fundraiser"
                : selectedNGOType === "inactive"
                  ? "InActive Fundraiser"
                  : "Closed Campaigns Fundraiser"}
            </h4>

            <NgoDashboardSummry donations={selectedNGOData} PlatfromFee={ngoResponse?.data?.NGOPlatformFee} />
          </>
        ) : (
          ""
        )} */}
        {/* {fundList.length > 0 &&
          fundList.map((item) => (
            <div className="grid-box-admin">
              <AdminFundraisersCard
                key={item.NGOFundID}
                fundImage={item.NGOFundImage}
                fundName={item.NGOFundName}
                fundNameURL={item.NGOFundNameURL}
                ngoID={item.NGOID}
                ngoFundID={item.NGOFundID}
                totalFundsRaised={item.TotalNGOFundsRaised}
                totalDonations={item.TotalNGODonations}
                totalPaymentsReceived={item.TotalPaymentsRecevied}
              />
            </div>
        ))} */}
        {/* {RecentMyDonation.length > 0 ? (
          <>
            <h4 className="sec_title">My Recent Donations</h4>
            <DonationTable donations={RecentMyDonation} />
          </>
        ) : (
          ""
        )} */}
        {recentMyPayment.length > 0 ? (
          <>
            <h4 className="sec_title">Recent Settlement Details</h4>
            <PaymentTable
              payments={recentMyPayment}
              onConfirm={handleConfirm}
              confirming={confirming}
            />
          </>
        ) : (
          ""
        )}
        {RecentDonation.length > 0 ? (
          <>
            <h4 className="sec_title">My Recent Contribution</h4>
            <DonationTable donations={RecentDonation} />
          </>
        ) : (
          ""
        )}
      </div>
    </>
  );
};

export default DashboardMain;
