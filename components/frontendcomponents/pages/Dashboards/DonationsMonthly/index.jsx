"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import ExcelJS from "exceljs";
import toast from "react-hot-toast";
import DonationTable from "./DonationTable";
import Select from "@/components/frontendcomponents/atoms/Select";
import { useSelector } from "react-redux";
import { useGetDonateByCustomerQuery } from "@/store/backendSlice/customerMonthlyDonorAPISlice";
// import Loading from "@/app/(admin)/donify-admin/loading";
import Loader from "@/components/frontendcomponents/atoms/Loader";

const sanitizeCell = (value) => {
  if (!value) return "";

  const stringValue = String(value);

  const dangerousChars = ["=", "+", "-", "@", "\t", "\r", "\n"];

  if (dangerousChars.some((char) => stringValue.trim().startsWith(char))) {
    return `'${stringValue}`;
  }

  return stringValue.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, "");
};

const extractYear = (dateStr) => {
  if (!dateStr) return null;

  if (typeof dateStr === "string") {
    const match = dateStr.match(/\b(20\d{2}|19\d{2})\b/);

    if (match) return match[1];
  }

  const d = new Date(dateStr);

  return isNaN(d.getTime()) ? null : String(d.getFullYear());
};

const DashboardDonations = () => {
  const { user, isLoggedIn } = useSelector((state) => state.auth);

  const [isExporting, setIsExporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedMonthlyDonor, setSelectedMonthlyDonor] = useState("");

  const {
    data: monthlyDonateData,
    isLoading,
    isFetching,
    refetch,
  } = useGetDonateByCustomerQuery(user?.CustomerID, {
    skip: !isLoggedIn || !user?.CustomerID,
  });

  const recentMonthlyDonation = monthlyDonateData?.data || [];

  const RecentMonthlyDonation = useMemo(() => {
    return recentMonthlyDonation.map((item) => {
      const autoRenewStatus = Number(item?.CustomerMonthlyDonorAutoRenew);

      return {
        customerMonthlyDonorID: item?.CustomerMonthlyDonorID,

        CustomerMonthlyDonorAutoRenew: autoRenewStatus,

        MonthlyDonorName:
          item?.MonthlyDonorName || item?.CustomerDonateFor || "",

        name:
          item?.MonthlyDonorName ||
          item?.CustomerDonateFor ||
          "Monthly Support",

        image: item?.MonthlyDonorImage
          ? `/onlineImages/MonthlyDonorImages/${item.MonthlyDonorImage}`
          : "/assets/images/fundraisers-card/1.jpg",

        category:
          item?.DonateCategory ||
          item?.MonthlyDonorCategory ||
          item?.NGOTypeName ||
          "Monthly Donation",

        amount: `₹${Number(item?.OrderTotalAmount || 0).toLocaleString(
          "en-IN",
        )}`,
        tip: `₹${Number(item?.TipTotalAmount || 0).toLocaleString(
          "en-IN",
        )}`,
        total: `₹${(Number(item?.OrderTotalAmount || 0) + Number(item?.TipTotalAmount || 0)).toLocaleString("en-IN")}`,
        date: item?.CreatedOn,

        monthStartDate: item?.CustomerMonthlyDonorStartDate,

        monthEndDate: item?.CustomerMonthlyDonorEndDate,

        status:
          autoRenewStatus === 1
            ? "Active"
            : autoRenewStatus === 2
              ? "Request Stop"
              : "Inactive",

        actionDate:
          autoRenewStatus === 2
            ? item?.CustomerMonthlyDonorEndRequestDate
            : autoRenewStatus === 0
              ? item?.UpdatedOn
              : "-",

        transactionID: item?.CustomerMonthlyDonorID,

        href: `/donate/${item?.MonthlyDonorNameURL || item?.DonateURL || ""}`,

        OrderNo: item?.OrderNo || item?.CustomerMonthlyDonorID,

        orderNo: item?.OrderNo || item?.CustomerMonthlyDonorID,

        financialYear: item?.DonarFinancialYear,

        CustomerDonateFor: item?.MonthlyDonorName || item?.CustomerDonateFor,

        DonateCategory:
          item?.DonateCategory ||
          item?.MonthlyDonorCategory ||
          item?.NGOTypeName ||
          "Monthly Donation",

        CustomerDonateType: "Monthly",

        OrderTotalAmount: item?.OrderTotalAmount,

        OrderDate: item?.CreatedOn,

        TransactionID: item?.TransactionID || item?.CustomerMonthlyDonorID,

        TransactionStatus: "Success",
      };
    });
  }, [recentMonthlyDonation]);

  const categoryOptions = useMemo(() => {
    return [
      ...new Set(
        RecentMonthlyDonation.map((item) => item.category).filter(Boolean),
      ),
    ];
  }, [RecentMonthlyDonation]);

  const yearOptions = useMemo(() => {
    return [
      ...new Set(
        RecentMonthlyDonation.map(
          (item) =>
            item.financialYear || extractYear(item.date || item.monthStartDate),
        ).filter(Boolean),
      ),
    ].sort((a, b) => (b > a ? 1 : -1));
  }, [RecentMonthlyDonation]);

  const monthlyDonorOptions = useMemo(() => {
    return [
      ...new Set(
        RecentMonthlyDonation.map((item) => item.MonthlyDonorName).filter(
          Boolean,
        ),
      ),
    ].sort((a, b) => String(a).localeCompare(String(b)));
  }, [RecentMonthlyDonation]);

  const filteredMonthlyDonation = useMemo(() => {
    return RecentMonthlyDonation.filter((item) => {
      if (searchTerm.trim()) {
        const query = searchTerm.trim().toLowerCase();

        const matchName = (item.name || "").toLowerCase().includes(query);

        const matchMonthlyDonorName = (item.MonthlyDonorName || "")
          .toLowerCase()
          .includes(query);

        const matchCustomerDonateFor = (item.CustomerDonateFor || "")
          .toLowerCase()
          .includes(query);

        const matchCategory = (item.category || "")
          .toLowerCase()
          .includes(query);

        const matchOrderNo = String(item.orderNo || item.OrderNo || "")
          .toLowerCase()
          .includes(query);

        const matchTxn = String(item.transactionID || "")
          .toLowerCase()
          .includes(query);

        const matchFY = String(item.financialYear || "")
          .toLowerCase()
          .includes(query);

        const matchStatus = (item.status || "").toLowerCase().includes(query);

        if (
          !matchName &&
          !matchMonthlyDonorName &&
          !matchCustomerDonateFor &&
          !matchCategory &&
          !matchOrderNo &&
          !matchTxn &&
          !matchFY &&
          !matchStatus
        ) {
          return false;
        }
      }

      if (selectedCategory && selectedCategory !== "All Categories") {
        if (item.category !== selectedCategory) {
          return false;
        }
      }

      if (selectedYear && selectedYear !== "All Years") {
        const itemYear =
          item.financialYear || extractYear(item.date || item.monthStartDate);

        if (itemYear !== selectedYear) {
          return false;
        }
      }

      if (
        selectedMonthlyDonor &&
        selectedMonthlyDonor !== "All Monthly Donors"
      ) {
        if (item.MonthlyDonorName !== selectedMonthlyDonor) {
          return false;
        }
      }

      if (selectedStatus && selectedStatus !== "All Status") {
        if (item.status !== selectedStatus) {
          return false;
        }
      }

      return true;
    });
  }, [
    RecentMonthlyDonation,
    searchTerm,
    selectedCategory,
    selectedYear,
    selectedMonthlyDonor,
    selectedStatus,
  ]);

  const handleExportToExcel = async () => {
    if (filteredMonthlyDonation.length === 0) {
      return toast.error("No data to export");
    }

    setIsExporting(true);

    try {
      const workbook = new ExcelJS.Workbook();

      const worksheet = workbook.addWorksheet("Monthly Contributions");

      worksheet.columns = [
        {
          header: "S.No.",
          key: "sno",
          width: 8,
        },
        {
          header: "Cause / Donate For",
          key: "cause",
          width: 30,
        },
        {
          header: "Monthly Donor",
          key: "monthlyDonor",
          width: 30,
        },
        {
          header: "Category",
          key: "category",
          width: 18,
        },
        {
          header: "Order No",
          key: "orderNo",
          width: 16,
        },
        {
          header: "Date",
          key: "date",
          width: 18,
        },
        {
          header: "Start Date",
          key: "startDate",
          width: 18,
        },
        {
          header: "End Date",
          key: "endDate",
          width: 18,
        },
        {
          header: "Transaction ID",
          key: "txnId",
          width: 24,
        },
        {
          header: "Status",
          key: "status",
          width: 18,
        },
        {
          header: "Amount (₹)",
          key: "amount",
          width: 14,
        },
      ];

      filteredMonthlyDonation.forEach((item, i) => {
        worksheet.addRow({
          sno: i + 1,

          cause: sanitizeCell(item.CustomerDonateFor || item.name),

          monthlyDonor: sanitizeCell(item.MonthlyDonorName),

          category: sanitizeCell(item.category),

          orderNo: sanitizeCell(item.OrderNo),

          date: sanitizeCell(item.OrderDate || item.date),

          startDate: sanitizeCell(item.monthStartDate),

          endDate: sanitizeCell(item.monthEndDate || "Ongoing"),

          txnId: sanitizeCell(item.TransactionID),

          status: sanitizeCell(item.status),

          amount: Number(item.OrderTotalAmount || 0),
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");

      a.href = url;

      a.download = `monthly-contributions-${new Date().toISOString().split("T")[0]
        }.xlsx`;

      a.click();

      window.URL.revokeObjectURL(url);
    } catch (e) {
      toast.error("Export failed");
    }

    setIsExporting(false);
  };

  return (
    <>
      <div className="donations">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "20px",
          }}
        >
          <div>
            <h2 style={{ margin: 0 }}>My Monthly Contributions</h2>
            <p style={{ fontSize: "14px" }}>Your contributions to supporting peer NGOs and community fundraisers</p>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div className="custom-search">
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
                placeholder="Search"
                className="search-input-field"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {yearOptions.length > 0 && (
              <Select
                variant="quinary"
                label="Year"
                name="year"
                className="category-dropdown"
                id="monthly-year"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                options={["All Years", ...yearOptions]}
              />
            )}

            {monthlyDonorOptions.length > 0 && (
              <Select
                variant="quinary"
                label="Monthly Donor"
                name="monthlyDonor"
                className="category-dropdown"
                id="monthly-donor"
                value={selectedMonthlyDonor}
                onChange={(e) => setSelectedMonthlyDonor(e.target.value)}
                options={["All Monthly Donors", ...monthlyDonorOptions]}
              />
            )}

            <Select
              variant="quinary"
              label="Status"
              name="status"
              className="category-dropdown"
              id="monthly-status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              options={["All Status", "Active", "Request Stop", "Inactive"]}
            />

            {/* <button
              type="button"
              className="btn dt-btn"
              onClick={handleExportToExcel}
              disabled={isExporting}
              style={{
                backgroundColor: "#16a34a",
                color: "#fff",
                border: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "13px 16px",
                fontSize: "13px",
                fontWeight: 600,
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>

              {isExporting ? "Exporting..." : "Export to Excel"}
            </button> */}
          </div>
        </div>

        {isLoading ? (
          <Loader show={isLoading} />
        ) : filteredMonthlyDonation.length > 0 ? (
          <DonationTable
            donations={filteredMonthlyDonation}
            user={user}
            onStopSuccess={refetch}
            isRefetching={isFetching}
          />
        ) : (
          <div className="not-found">
            <figure>
              <Image
                src="/assets/images/not-found.gif"
                width={120}
                height={120}
                alt="not found"
              />
            </figure>

            <p className="no-data">No monthly contribution available</p>
          </div>
        )}
      </div>
    </>
  );
};

export default DashboardDonations;
