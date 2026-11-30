"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import ExcelJS from "exceljs";
import toast from "react-hot-toast";
import DonationTable from "./DonationTable";
import Select from "@/components/frontendcomponents/atoms/Select";
import { useSelector } from "react-redux";
import { useGetDonateByCustomerQuery } from "@/store/backendSlice/customerDonateAPISlice";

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

  const [selectedYear, setSelectedYear] = useState("");

  const [selectedDonateFor, setSelectedDonateFor] = useState("");

  const [selectedPayment, setSelectedPayment] = useState("");

  // CATEGORY FILTER
  const [selectedCategory, setSelectedCategory] = useState("");

  const {
    data: donateData,
    isLoading,
    isFetching,
  } = useGetDonateByCustomerQuery(user?.CustomerID, {
    skip: !isLoggedIn || !user?.CustomerID,
  });

  const rawDonations = donateData?.data || [];

  // =========================================================
  // CATEGORY OPTIONS
  // =========================================================

  const donateCategoryOptions = ["All Categories", "One Time", "Monthly"];

  // =========================================================
  // FUND DONATIONS
  // =========================================================

  const fundraiserDonations = useMemo(() => {
    return rawDonations.map((item) => ({
      ...item,
      orderNo: item.OrderNo,

      name: item.CustomerDonateFor,
      receiptName: item.ReceiptName,
      NGOName: item.NGOName || item.nGOName,

      image:
        item.CustomerDonateType == "Fund"
          ? `/onlineImages/NGOImages/${item.DonateImage}`
          : `/onlineImages/MonthlyDonorImages/${item.DonateImage}`,

      category: item.DonateCategory,

      nGOName: item.NGOName,

      amount: `₹${Number(item.OrderTotalAmount || 0).toLocaleString("en-IN")}`,

      tipamount: `₹${item.OrderTipAmount || 0}`,

      totalamount: `₹${item.TotalAmount || item.OrderTotalAmount || 0}`,

      date: item.OrderDate,

      status: item.TransactionStatus || item.DonateStatus,

      transactionStatus: item.TransactionStatus,

      transactionID: item.TransactionID,

      financialYear: item.DonarFinancialYear,

      href: `/donate-now/${item.DonateURL}`,
      CustomerPanCardNo: item.CustomerPanCardNo,
      CustomerFullAddress: item.CustomerFullAddress,

      _rawAmount: item.OrderTotalAmount,
      isAnonymous: item.IsAnonymous,
      // CustomerDonateType
      _rawType: item.CustomerDonateType,
    }));
  }, [rawDonations]);

  // =========================================================
  // UNIQUE CUSTOMER DONATE FOR
  // =========================================================

  const donateForOptions = useMemo(() => {
    return [
      ...new Set(fundraiserDonations.map((item) => item.name).filter(Boolean)),
    ]
      .sort((a, b) => String(a).localeCompare(String(b)))
      .slice(0, 2);
  }, [fundraiserDonations]);

  // =========================================================
  // UNIQUE FINANCIAL YEARS
  // =========================================================

  const yearOptions = useMemo(() => {
    return [
      ...new Set(
        fundraiserDonations
          .map((item) => item.financialYear || extractYear(item.date))
          .filter(Boolean),
      ),
    ].sort((a, b) => (b > a ? 1 : -1));
  }, [fundraiserDonations]);

  // =========================================================
  // FILTER DONATIONS
  // =========================================================

  const filteredDonations = useMemo(() => {
    return fundraiserDonations.filter((item) => {
      // -------------------------------------------------
      // SEARCH FILTER
      // -------------------------------------------------

      if (searchTerm.trim()) {
        const query = searchTerm.trim().toLowerCase();

        const matchName =
          String(item.name || "").toLowerCase().includes(query) ||
          String(item.receiptName || "").toLowerCase().includes(query) ||
          String(item.nGOName || "").toLowerCase().includes(query);

        const matchCategory = (item.category || "")
          .toLowerCase()
          .includes(query);

        const matchOrderNo = String(item.orderNo || "")
          .toLowerCase()
          .includes(query);

        const matchTxn = String(item.transactionID || "")
          .toLowerCase()
          .includes(query);

        const matchFY = String(item.financialYear || "")
          .toLowerCase()
          .includes(query);

        const matchPayment = String(item.transactionStatus || "")
          .toLowerCase()
          .includes(query);

        if (
          !matchName &&
          !matchCategory &&
          !matchOrderNo &&
          !matchTxn &&
          !matchFY &&
          !matchPayment
        ) {
          return false;
        }
      }

      // -------------------------------------------------
      // CUSTOMER DONATE FOR FILTER
      // -------------------------------------------------

      if (selectedDonateFor && selectedDonateFor !== "All") {
        if (item.name !== selectedDonateFor) {
          return false;
        }
      }

      // -------------------------------------------------
      // CATEGORY FILTER
      // -------------------------------------------------

      if (selectedCategory && selectedCategory !== "All Categories") {
        if (selectedCategory === "One Time" && item._rawType !== "Fund") {
          return false;
        }

        if (selectedCategory === "Monthly" && item._rawType !== "Monthly") {
          return false;
        }
      }

      // -------------------------------------------------
      // YEAR FILTER
      // -------------------------------------------------

      if (selectedYear && selectedYear !== "All Years") {
        const itemYear = item.financialYear || extractYear(item.date);

        if (itemYear !== selectedYear) {
          return false;
        }
      }

      // -------------------------------------------------
      // PAYMENT FILTER
      // -------------------------------------------------

      if (selectedPayment === "Payment Done") {
        if (item.transactionStatus !== "Success") {
          return false;
        }
      }

      if (selectedPayment === "Payment Not Done") {
        if (item.transactionStatus === "Success") {
          return false;
        }
      }

      return true;
    });
  }, [
    fundraiserDonations,
    searchTerm,
    selectedYear,
    selectedDonateFor,
    selectedCategory,
    selectedPayment,
  ]);

  // =========================================================
  // EXPORT TO EXCEL
  // =========================================================

  const handleExportToExcel = async () => {
    if (filteredDonations.length === 0) {
      return toast.error("No data to export");
    }

    setIsExporting(true);

    try {
      const workbook = new ExcelJS.Workbook();

      const worksheet = workbook.addWorksheet("Fundraiser Contributions");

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
          header: "Transaction ID",
          key: "txnId",
          width: 24,
        },
        {
          header: "Payment Status",
          key: "status",
          width: 18,
        },
        {
          header: "Amount (₹)",
          key: "amount",
          width: 14,
        },
      ];

      filteredDonations.forEach((item, i) => {
        worksheet.addRow({
          sno: i + 1,

          cause: sanitizeCell(item.name),

          category: sanitizeCell(item.category),

          orderNo: sanitizeCell(item.orderNo),

          date: sanitizeCell(item.date),

          txnId: sanitizeCell(item.transactionID),

          status: sanitizeCell(item.transactionStatus || item.status || "NA"),

          amount: Number(item._rawAmount || 0),
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");

      a.href = url;

      a.download = `fundraiser-contributions-${new Date().toISOString().split("T")[0]
        }.xlsx`;

      a.click();

      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);

      toast.error("Export failed");
    } finally {
      setIsExporting(false);
    }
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
          <h2 style={{ margin: 0 }}>My Contributions</h2>
          <div
            className="filter_wrap"
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            {/* SEARCH */}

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

            {/* DONATE FOR */}

            {/* {donateForOptions.length > 0 && (
              <Select
                variant="quinary"
                label="Donate For"
                name="donateFor"
                className="category-dropdown"
                id="fundraiser-donate-for"
                value={selectedDonateFor}
                onChange={(e) =>
                  setSelectedDonateFor(
                    e.target.value
                  )
                }
                options={[
                  "All",
                  ...donateForOptions,
                ]}
              />
            )} */}

            {/* CATEGORY */}

            <Select
              variant="quinary"
              label="Category"
              name="donateCategory"
              className="category-dropdown"
              id="fundraiser-donate-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              options={donateCategoryOptions}
            />

            {/* YEAR */}

            {yearOptions.length > 0 && (
              <Select
                variant="quinary"
                label="Year"
                name="year"
                className="category-dropdown year"
                id="fundraiser-year"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                options={["All Years", ...yearOptions]}
              />
            )}

            {/* PAYMENT */}

            <Select
              variant="quinary"
              label="Payment"
              name="payment"
              className="category-dropdown"
              id="fundraiser-payment"
              value={selectedPayment}
              onChange={(e) => setSelectedPayment(e.target.value)}
              options={["All", "Payment Done", "Payment Not Done"]}
            />

            {/* EXPORT */}

            {/* <button
              type="button"
              className="btn dt-btn"
              onClick={handleExportToExcel}
              disabled={isExporting}
            >
              {isExporting
                ? "Exporting..."
                : "Export to Excel"}
            </button> */}
          </div>
        </div>

        {/* DONATION TABLE */}

        {isLoading ? (
          <div className="loader-wrap">
            <p>Loading donations...</p>
          </div>
        ) : filteredDonations.length > 0 ? (
          <DonationTable donations={filteredDonations} user={user} />
        ) : (
          !isFetching && (
            <div className="not-found">
              <figure>
                <Image
                  src="/assets/images/not-found.gif"
                  width="120"
                  height="120"
                  alt="not found"
                />
              </figure>

              <p className="no-data">No Contribution available</p>
            </div>
          )
        )}
      </div>
    </>
  );
};

export default DashboardDonations;