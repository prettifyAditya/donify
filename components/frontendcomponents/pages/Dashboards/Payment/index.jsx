


"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import ExcelJS from "exceljs";

import { PaymentTable } from "./PaymentTable";
import Select from "@/components/frontendcomponents/atoms/Select";
import CustomDatePicker from "@/components/frontendcomponents/atoms/CustomDatePicker";

import { useGetDonateByCustomerQuery } from "@/store/backendSlice/customerNGOPaymentAPISlice";

import {
  DonationInvoiceHiddenTemplate,
  downloadDonationInvoicePdf,
} from "@/components/frontendcomponents/molecules/DonationInvoiceModal";

/* =========================================================
   Sanitize Excel Cell
========================================================= */

const sanitizeCell = (value) => {
  if (!value && value !== 0) return "";

  const stringValue = String(value);

  const dangerousChars = ["=", "+", "-", "@", "\t", "\r", "\n"];

  if (dangerousChars.some((char) => stringValue.trim().startsWith(char))) {
    return `'${stringValue}`;
  }

  return stringValue.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, "");
};

/* =========================================================
   Parse Date
========================================================= */

const parseDMY = (str) => {
  if (!str) return null;

  const parsed = new Date(str);

  return isNaN(parsed.getTime()) ? null : parsed;
};

/* =========================================================
   Dashboard Payment
========================================================= */

const DashboardPayment = () => {
  const { user, isLoggedIn } = useSelector((state) => state.auth);

  /* =====================================================
       Filters
    ===================================================== */

  const [statusFilter, setStatusFilter] = useState("");

  const [searchText, setSearchText] = useState("");

  const [dateFilter, setDateFilter] = useState("");

  /*
   * NEW:
   * NGO Fund Name Filter
   */
  const [fundFilter, setFundFilter] = useState("");

  /* =====================================================
       Other States
    ===================================================== */

  const [isExporting, setIsExporting] = useState(false);

  const [selectedInvoiceItem, setSelectedInvoiceItem] = useState(null);

  /* =====================================================
       NGO ID
    ===================================================== */

  const ngoID = user?.NGOID || user?.CustomerID;

  /* =====================================================
       Get Payment Data
    ===================================================== */

  const {
    data: paymentData,
    isLoading,
    isFetching,
  } = useGetDonateByCustomerQuery(ngoID, {
    skip: !isLoggedIn || !ngoID,
    refetchOnMountOrArgChange: true,
  });

  const payments = paymentData?.data || [];

  /* =====================================================
       UNIQUE NGO FUND NAME OPTIONS
    ===================================================== */

  const fundOptions = useMemo(() => {
    const uniqueFunds = [
      ...new Set(
        payments
          .map((item) => item.NGOFundName)
          .filter((name) => name && name.trim() !== ""),
      ),
    ];

    return uniqueFunds.sort((a, b) => a.localeCompare(b));
  }, [payments]);

  /* =====================================================
       Group Payments By NGOFundID
    ===================================================== */

  const groupedPayments = useMemo(() => {
    const groups = {};

    payments.forEach((item) => {
      const key = item.NGOFundID || item.NGOFundName || "general";

      if (!groups[key]) {
        groups[key] = {
          groupId: key,

          NGOFundID: item.NGOFundID,

          NGOFundName: item.NGOFundName || "General Cause",

          NGOFundImage: item.NGOFundImage,

          NGOName: item.NGOName || item.CustomerName || "NGO Foundation",

          NGOLogo: item.NGOLogo,

          CustomerName: item.CustomerName,

          CustomerEmailID: item.CustomerEmailID,

          CustomerMobileNo: item.CustomerMobileNo,

          items: [],

          totalAmount: 0,

          latestDate: item.CreatedOn,
        };
      }

      groups[key].items.push(item);

      groups[key].totalAmount += Number(item.TotalPayments) || 0;
    });

    return Object.values(groups);
  }, [payments]);

  /* =====================================================
       FILTER GROUPS
       
       Filters:
       1. Fundraiser
       2. Status
       3. Date
       4. Search
    ===================================================== */

  const filteredGroups = useMemo(() => {
    return groupedPayments

      .map((group) => {
        const matchingItems = group.items.filter((item) => {
          /* =================================
                           Fundraiser / NGOFundName Filter
                        ================================= */

          if (fundFilter && group.NGOFundName !== fundFilter) {
            return false;
          }

          /* =================================
                           Status Filter
                        ================================= */

          if (statusFilter === "Confirmed" && item.ActiveStatus !== 1) {
            return false;
          }

          if (statusFilter === "Pending" && item.ActiveStatus === 1) {
            return false;
          }

          /* =================================
                           Date Filter
                        ================================= */

          if (dateFilter) {
            const itemDate = parseDMY(item.CreatedOn);

            if (!itemDate) {
              return false;
            }

            const [startDate, endDate] = dateFilter;

            if (startDate) {
              const start = new Date(startDate);
              start.setHours(0, 0, 0, 0);
              if (itemDate < start) return false;
            }

            if (endDate) {
              const end = new Date(endDate);
              end.setHours(23, 59, 59, 999);
              if (itemDate > end) return false;
            }
          }

          /* =================================
                           Search Filter
                        ================================= */

          if (searchText.trim()) {
            const q = searchText.trim().toLowerCase();

            const match =
              (group.NGOFundName &&
                group.NGOFundName.toLowerCase().includes(q)) ||
              (group.NGOName && group.NGOName.toLowerCase().includes(q)) ||
              (group.CustomerName &&
                group.CustomerName.toLowerCase().includes(q)) ||
              (item.PaymentNo &&
                String(item.PaymentNo).toLowerCase().includes(q)) ||
              (item.PaymentMode &&
                item.PaymentMode.toLowerCase().includes(q)) ||
              (item.PaymentMOdeOtherDescription &&
                item.PaymentMOdeOtherDescription.toLowerCase().includes(q));

            if (!match) {
              return false;
            }
          }

          return true;
        });

        /* =====================================
                   Remove Empty Groups
                ===================================== */

        if (matchingItems.length === 0) {
          return null;
        }

        /* =====================================
                   Calculate Filtered Amount
                ===================================== */

        const totalFilteredAmount = matchingItems.reduce(
          (sum, item) => sum + (Number(item.TotalPayments) || 0),
          0,
        );

        return {
          ...group,

          items: matchingItems,

          totalAmount: totalFilteredAmount,
        };
      })

      .filter(Boolean);
  }, [groupedPayments, statusFilter, searchText, dateFilter, fundFilter]);

  /* =====================================================
       Convert Groups To Payment Rows
    ===================================================== */

  const recentMyPayment = useMemo(() => {
    return filteredGroups.flatMap((group) =>
      group.items.map((item) => ({
        ...item,

        /* Group Information */

        NGOFundID: item.NGOFundID || group.NGOFundID,

        NGOFundName: item.NGOFundName || group.NGOFundName,

        NGOFundImage: item.NGOFundImage || group.NGOFundImage,

        NGOName: item.NGOName || group.NGOName,

        NGOLogo: item.NGOLogo || group.NGOLogo,

        CustomerName: item.CustomerName || group.CustomerName,

        CustomerEmailID: item.CustomerEmailID || group.CustomerEmailID,

        CustomerMobileNo: item.CustomerMobileNo || group.CustomerMobileNo,

        /* Payment Amounts */

        GrossAmount: Number(item.GrossAmount || 0),

        PlatformFee: Number(item.PlatformFee || 0),

        TotalPayments: Number(item.TotalPayments || 0),
      })),
    );
  }, [filteredGroups]);

  /* =====================================================
       Reset Filters
    ===================================================== */

  const handleResetFilters = () => {
    setSearchText("");

    setStatusFilter("");

    setDateFilter([null, null]);

    setFundFilter("");
  };

  /* =====================================================
       Export To Excel
    ===================================================== */

  const handleExportToExcel = async () => {
    if (recentMyPayment.length === 0) {
      return toast.error("No payment data to export");
    }

    setIsExporting(true);

    try {
      const workbook = new ExcelJS.Workbook();

      const worksheet = workbook.addWorksheet("My Payments");

      worksheet.columns = [
        {
          header: "S.No.",
          key: "sno",
          width: 8,
        },

        {
          header: "Payment No",
          key: "paymentNo",
          width: 18,
        },

        {
          header: "Cause",
          key: "cause",
          width: 35,
        },

        {
          header: "Payment Mode",
          key: "mode",
          width: 16,
        },

        {
          header: "Date",
          key: "date",
          width: 20,
        },

        {
          header: "Gross Amount (₹)",
          key: "grossAmount",
          width: 18,
        },

        {
          header: "Platform Fee (₹)",
          key: "platformFee",
          width: 18,
        },

        {
          header: "Net Settled (₹)",
          key: "netSettled",
          width: 18,
        },

        {
          header: "UTR No./Remark",
          key: "description",
          width: 30,
        },
      ];

      /* Header Styling */

      worksheet.getRow(1).eachCell((cell) => {
        cell.fill = {
          type: "pattern",

          pattern: "solid",

          fgColor: {
            argb: "FF1C2F63",
          },
        };

        cell.font = {
          color: {
            argb: "FFFFFFFF",
          },

          bold: true,

          size: 11,
        };

        cell.alignment = {
          vertical: "middle",

          horizontal: "center",
        };
      });

      worksheet.getRow(1).height = 26;

      /* Add Rows */

      recentMyPayment.forEach((item, index) => {
        worksheet.addRow({
          sno: index + 1,

          paymentNo: sanitizeCell(item.PaymentNo),

          cause: sanitizeCell(item.NGOFundName || "—"),

          mode: sanitizeCell(item.PaymentMode || "Online"),

          date: sanitizeCell(item.CreatedOn),

          grossAmount: Number(item.GrossAmount || 0),

          platformFee: Number(item.PlatformFee || 0),

          netSettled: Number(item.TotalPayments || 0),

          description: sanitizeCell(item.PaymentMOdeOtherDescription || "—"),
        });
      });

      /* Download Excel */

      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");

      a.href = url;

      a.download = `my-payments-${new Date().toISOString().split("T")[0]}.xlsx`;

      a.click();

      window.URL.revokeObjectURL(url);

      toast.success("Excel exported successfully!");
    } catch (error) {
      console.error(error);

      toast.error("Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  /* =====================================================
       Download Invoice
    ===================================================== */

  const handleDownloadInvoice = async (item) => {
    setSelectedInvoiceItem({
      OrderNo: item.PaymentNo,

      CustomerDonateFor: item.NGOFundName || "Customer NGO Payment",

      DonateCategory: item.PaymentMode || "Online",

      CustomerDonateType: "Payment",

      OrderTotalAmount: Number(item.TotalPayments) || 0,

      OrderDate: item.CreatedOn,

      TransactionID: item.PaymentNo,

      TransactionStatus: item.ActiveStatus === 1 ? "Success" : "Pending",
    });

    setTimeout(async () => {
      await downloadDonationInvoicePdf(
        "hidden-payment-invoice",
        item.PaymentNo,
      );
    }, 200);
  };

  /* =====================================================
       UI
    ===================================================== */

  return (
    <>
      <div className="donations">
        {/* =========================================
                    Header & Filters
                ========================================= */}

        <div
          className="upper-sec"
          style={{
            marginBottom: "20px",
          }}
        >
          <h2>Settlement Details</h2>

          <div
            className="filter-row"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            {/* ===============================
                            Search
                        =============================== */}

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
                placeholder="Search by cause, payment no, mode..."
                className="search-input-field"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>

            {/* ===============================
                            NGO Fund Name Filter
                        =============================== */}

            <Select
              variant="quinary"
              label="Fundraiser"
              name="fundFilter"
              className="category-dropdown"
              id="fundFilter"
              value={fundFilter}
              onChange={(e) => setFundFilter(e.target.value)}
              options={fundOptions}
            />

            {/* ===============================
                            Status
                            
                            Currently commented in your
                            original code
                        =============================== */}

            {/*
                        <Select
                            variant="quinary"
                            label="Status"
                            name="statusFilter"
                            className="category-dropdown"
                            id="statusFilter"
                            value={statusFilter}
                            onChange={(e) =>
                                setStatusFilter(
                                    e.target.value
                                )
                            }
                            options={[
                                "Confirmed",
                                "Pending",
                            ]}
                        />
                        */}

            {/* Date */}
            <div className="custom-datepicker-wrapper">
              <CustomDatePicker
                type="range"
                value={dateFilter}
                onChange={(date) => setDateFilter(date)}
                className="form-control p-0 border-0 d-inline-block"
                placeholder="Select Date Range"
                isClearable={true}
                style={{
                  width: "auto",
                }}
              />
            </div>

            {/* ===============================
                            Reset
                        =============================== */}

            {(searchText || statusFilter || dateFilter || fundFilter) && (
              <button
                type="button"
                className="btn dt-btn"
                onClick={handleResetFilters}
              >
                Reset
              </button>
            )}

            {/* ===============================
                            Export
                        =============================== */}

            <button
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

                fontWeight: 600,

                fontSize: "13px",

                padding: "8px 16px",

                borderRadius: "6px",

                cursor: isExporting ? "not-allowed" : "pointer",

                whiteSpace: "nowrap",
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
            </button>
          </div>
        </div>

        {/* =========================================
                    Payment Table
                ========================================= */}

        {isLoading ? (
          <div className="loader-wrap">
            <p>Loading payments...</p>
          </div>
        ) : recentMyPayment.length > 0 ? (
          <PaymentTable payments={recentMyPayment} />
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

              <p className="no-data">No payments found</p>
            </div>
          )
        )}
      </div>

      {/* =============================================
                Hidden Invoice PDF
            ============================================= */}

      {selectedInvoiceItem && (
        <div
          style={{
            position: "fixed",
            left: "-9999px",
            top: "-9999px",
            zIndex: -100,
          }}
        >
          <DonationInvoiceHiddenTemplate
            item={selectedInvoiceItem}

            user={{
              CustomerName:
                user?.UserFullName ||
                user?.CustomerName ||
                selectedInvoiceItem?.CustomerName ||
                "Donor",

              CustomerEmailID:
                user?.CustomerEmailID || selectedInvoiceItem?.CustomerEmailID,

              CustomerMobileNo:
                user?.CustomerMobileNo || selectedInvoiceItem?.CustomerMobileNo,
            }}

            elementId="hidden-payment-invoice"
          />
        </div>
      )}
    </>
  );
};

export default DashboardPayment;





// "use client";

// import React, { useState, useMemo } from "react";
// import Image from "next/image";
// import { useSelector } from "react-redux";
// import toast from "react-hot-toast";
// import ExcelJS from "exceljs";

// import { PaymentTable } from "./PaymentTable";
// import Select from "@/components/frontendcomponents/atoms/Select";

// import { useGetDonateByCustomerQuery } from "@/store/backendSlice/customerNGOPaymentAPISlice";

// import {
//   DonationInvoiceHiddenTemplate,
//   downloadDonationInvoicePdf,
// } from "@/components/frontendcomponents/molecules/DonationInvoiceModal";

// const sanitizeCell = (value) => {
//   if (!value && value !== 0) return "";

//   const stringValue = String(value);

//   const dangerousChars = ["=", "+", "-", "@", "\t", "\r", "\n"];

//   if (dangerousChars.some((char) => stringValue.trim().startsWith(char))) {
//     return `'${stringValue}`;
//   }

//   return stringValue.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, "");
// };

// const parseDMY = (str) => {
//   if (!str) return null;

//   const parsed = new Date(str);

//   return isNaN(parsed.getTime()) ? null : parsed;
// };

// const DashboardPayment = () => {
//   const { user, isLoggedIn } = useSelector((state) => state.auth);

//   const [statusFilter, setStatusFilter] = useState("");
//   const [searchText, setSearchText] = useState("");
//   const [dateFilter, setDateFilter] = useState("");
//   const [isExporting, setIsExporting] = useState(false);
//   const [selectedInvoiceItem, setSelectedInvoiceItem] = useState(null);

//   const ngoID = user?.NGOID || user?.CustomerID;

//   const {
//     data: paymentData,
//     isLoading,
//     isFetching,
//   } = useGetDonateByCustomerQuery(ngoID, {
//     skip: !isLoggedIn || !ngoID,
//     refetchOnMountOrArgChange: true,
//   });

//   const payments = paymentData?.data || [];

//   /*
//    * Group payments by NGOFundID
//    */
//   const groupedPayments = useMemo(() => {
//     const groups = {};

//     payments.forEach((item) => {
//       const key = item.NGOFundID || item.NGOFundName || "general";

//       if (!groups[key]) {
//         groups[key] = {
//           groupId: key,

//           NGOFundID: item.NGOFundID,

//           NGOFundName: item.NGOFundName || "General Cause",

//           NGOFundImage: item.NGOFundImage,

//           NGOName: item.NGOName || item.CustomerName || "NGO Foundation",

//           NGOLogo: item.NGOLogo,

//           CustomerName: item.CustomerName,

//           CustomerEmailID: item.CustomerEmailID,

//           CustomerMobileNo: item.CustomerMobileNo,

//           items: [],

//           totalAmount: 0,

//           latestDate: item.CreatedOn,
//         };
//       }

//       groups[key].items.push(item);

//       groups[key].totalAmount += Number(item.TotalPayments) || 0;
//     });

//     return Object.values(groups);
//   }, [payments]);

//   /*
//    * Apply Search / Status / Date filters
//    *
//    * Existing filtering logic remains same.
//    */
//   const filteredGroups = useMemo(() => {
//     return groupedPayments
//       .map((group) => {
//         const matchingItems = group.items.filter((item) => {
//           /*
//            * Status Filter
//            */
//           if (statusFilter === "Confirmed" && item.ActiveStatus !== 1) {
//             return false;
//           }

//           if (statusFilter === "Pending" && item.ActiveStatus === 1) {
//             return false;
//           }

//           /*
//            * Date Filter
//            */
//           if (dateFilter) {
//             const itemDate = parseDMY(item.CreatedOn);

//             if (!itemDate) {
//               return false;
//             }

//             const selected = new Date(dateFilter);

//             const sameDay =
//               itemDate.getFullYear() === selected.getFullYear() &&
//               itemDate.getMonth() === selected.getMonth() &&
//               itemDate.getDate() === selected.getDate();

//             if (!sameDay) {
//               return false;
//             }
//           }

//           /*
//            * Search Filter
//            */
//           if (searchText.trim()) {
//             const q = searchText.trim().toLowerCase();

//             const match =
//               (group.NGOFundName &&
//                 group.NGOFundName.toLowerCase().includes(q)) ||
//               (group.NGOName && group.NGOName.toLowerCase().includes(q)) ||
//               (group.CustomerName &&
//                 group.CustomerName.toLowerCase().includes(q)) ||
//               (item.PaymentNo &&
//                 String(item.PaymentNo).toLowerCase().includes(q)) ||
//               (item.PaymentMode &&
//                 item.PaymentMode.toLowerCase().includes(q)) ||
//               (item.PaymentMOdeOtherDescription &&
//                 item.PaymentMOdeOtherDescription.toLowerCase().includes(q));

//             if (!match) {
//               return false;
//             }
//           }

//           return true;
//         });

//         /*
//          * Remove group if no payment
//          * matches the filters.
//          */
//         if (matchingItems.length === 0) {
//           return null;
//         }

//         /*
//          * Calculate filtered group amount
//          */
//         const totalFilteredAmount = matchingItems.reduce(
//           (sum, item) => sum + (Number(item.TotalPayments) || 0),
//           0,
//         );

//         return {
//           ...group,

//           items: matchingItems,

//           totalAmount: totalFilteredAmount,
//         };
//       })

//       .filter(Boolean);
//   }, [groupedPayments, statusFilter, searchText, dateFilter]);

//   /*
//    * Convert grouped filtered data
//    * into individual payment rows
//    *
//    * PaymentTable expects:
//    *
//    * payments = [
//    *   {
//    *      CustomerNGOPaymentID,
//    *      PaymentNo,
//    *      NGOFundName,
//    *      NGOFundImage,
//    *      GrossAmount,
//    *      PlatformFee,
//    *      TotalPayments,
//    *      ...
//    *   }
//    * ]
//    */
//   const recentMyPayment = useMemo(() => {
//     return filteredGroups.flatMap((group) =>
//       group.items.map((item) => ({
//         ...item,

//         /*
//          * Group information
//          */
//         NGOFundID: item.NGOFundID || group.NGOFundID,

//         NGOFundName: item.NGOFundName || group.NGOFundName,

//         NGOFundImage: item.NGOFundImage || group.NGOFundImage,

//         NGOName: item.NGOName || group.NGOName,

//         NGOLogo: item.NGOLogo || group.NGOLogo,

//         CustomerName: item.CustomerName || group.CustomerName,

//         CustomerEmailID: item.CustomerEmailID || group.CustomerEmailID,

//         CustomerMobileNo: item.CustomerMobileNo || group.CustomerMobileNo,

//         /*
//          * Payment Amounts
//          */
//         GrossAmount: Number(item.GrossAmount || 0),

//         PlatformFee: Number(item.PlatformFee || 0),

//         TotalPayments: Number(item.TotalPayments || 0),
//       })),
//     );
//   }, [filteredGroups]);

//   /*
//    * Reset Filters
//    */
//   const handleResetFilters = () => {
//     setSearchText("");

//     setStatusFilter("");

//     setDateFilter("");
//   };

//   /*
//    * Export Filtered Payments
//    */
//   const handleExportToExcel = async () => {
//     if (recentMyPayment.length === 0) {
//       return toast.error("No payment data to export");
//     }

//     setIsExporting(true);

//     try {
//       const workbook = new ExcelJS.Workbook();

//       const worksheet = workbook.addWorksheet("My Payments");

//       worksheet.columns = [
//         {
//           header: "S.No.",
//           key: "sno",
//           width: 8,
//         },

//         {
//           header: "Payment No",
//           key: "paymentNo",
//           width: 18,
//         },

//         {
//           header: "Cause",
//           key: "cause",
//           width: 35,
//         },

//         {
//           header: "Payment Mode",
//           key: "mode",
//           width: 16,
//         },

//         {
//           header: "Date",
//           key: "date",
//           width: 20,
//         },

//         {
//           header: "Gross Amount (₹)",
//           key: "grossAmount",
//           width: 18,
//         },

//         {
//           header: "Platform Fee (₹)",
//           key: "platformFee",
//           width: 18,
//         },

//         {
//           header: "Net Settled (₹)",
//           key: "netSettled",
//           width: 18,
//         },

//         {
//           header: "UTR No./Remark",
//           key: "description",
//           width: 30,
//         },
//       ];

//       /*
//        * Header Styling
//        */
//       worksheet.getRow(1).eachCell((cell) => {
//         cell.fill = {
//           type: "pattern",

//           pattern: "solid",

//           fgColor: {
//             argb: "FF1C2F63",
//           },
//         };

//         cell.font = {
//           color: {
//             argb: "FFFFFFFF",
//           },

//           bold: true,

//           size: 11,
//         };

//         cell.alignment = {
//           vertical: "middle",

//           horizontal: "center",
//         };
//       });

//       worksheet.getRow(1).height = 26;

//       /*
//        * Add Rows
//        */
//       recentMyPayment.forEach((item, index) => {
//         worksheet.addRow({
//           sno: index + 1,

//           paymentNo: sanitizeCell(item.PaymentNo),
//           cause: sanitizeCell(item.NGOFundName || "—"),
//           mode: sanitizeCell(item.PaymentMode || "Online"),
//           date: sanitizeCell(item.CreatedOn),
//           grossAmount: Number(item.GrossAmount || 0),
//           platformFee: Number(item.PlatformFee || 0),
//           netSettled: Number(item.TotalPayments || 0),
//           description: sanitizeCell(item.PaymentMOdeOtherDescription || "—"),
//         });
//       });

//       /*
//        * Download Excel
//        */
//       const buffer = await workbook.xlsx.writeBuffer();

//       const blob = new Blob([buffer], {
//         type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
//       });

//       const url = window.URL.createObjectURL(blob);

//       const a = document.createElement("a");

//       a.href = url;

//       a.download = `my-payments-${new Date().toISOString().split("T")[0]}.xlsx`;

//       a.click();

//       window.URL.revokeObjectURL(url);

//       toast.success("Excel exported successfully!");
//     } catch (error) {
//       console.error(error);

//       toast.error("Export failed");
//     } finally {
//       setIsExporting(false);
//     }
//   };

//   /*
//    * Individual Invoice
//    *
//    * Kept for existing invoice functionality.
//    */
//   const handleDownloadInvoice = async (item) => {
//     setSelectedInvoiceItem({
//       OrderNo: item.PaymentNo,

//       CustomerDonateFor: item.NGOFundName || "Customer NGO Payment",

//       DonateCategory: item.PaymentMode || "Online",

//       CustomerDonateType: "Payment",

//       OrderTotalAmount: Number(item.TotalPayments) || 0,

//       OrderDate: item.CreatedOn,

//       TransactionID: item.PaymentNo,

//       TransactionStatus: item.ActiveStatus === 1 ? "Success" : "Pending",
//     });

//     setTimeout(async () => {
//       await downloadDonationInvoicePdf(
//         "hidden-payment-invoice",
//         item.PaymentNo,
//       );
//     }, 200);
//   };

//   return (
//     <>
//       <div className="donations">
//         {/* =========================
//             Header & Filters
//         ========================== */}

//         <div
//           className="upper-sec"
//           style={{
//             marginBottom: "20px",
//           }}
//         >
//           <h2>Settlement Details</h2>

//           <div
//             className="filter-row"
//             style={{
//               display: "flex",
//               alignItems: "center",
//               gap: "10px",
//               flexWrap: "wrap",
//             }}
//           >
//             {/* Search */}

//             <div className="custom-search">
//               <figure className="search-icon-wrap">
//                 <Image
//                   src="/assets/icon/search-gray.svg"
//                   alt="search"
//                   width={20}
//                   height={20}
//                 />
//               </figure>

//               <input
//                 type="search"
//                 placeholder="Search by cause, payment no, mode..."
//                 className="search-input-field"
//                 value={searchText}
//                 onChange={(e) => setSearchText(e.target.value)}
//               />
//             </div>

//             {/* Status */}

//             {/* <Select
//               variant="quinary"
//               label="Status"
//               name="statusFilter"
//               className="category-dropdown"
//               id="statusFilter"
//               value={statusFilter}
//               onChange={(e) =>
//                 setStatusFilter(
//                   e.target.value
//                 )
//               }
//               options={[
//                 "Confirmed",
//                 "Pending",
//               ]}
//             /> */}

//             {/* Date */}

//             <input
//               type="date"
//               value={dateFilter}
//               onChange={(e) => setDateFilter(e.target.value)}
//               className="form-control"
//               style={{
//                 width: "auto",
//               }}
//             />

//             {/* Reset */}

//             {(searchText || statusFilter || dateFilter) && (
//               <button
//                 type="button"
//                 className="btn dt-btn"
//                 onClick={handleResetFilters}
//               >
//                 Reset
//               </button>
//             )}

//             {/* Export */}

//             <button
//               type="button"
//               className="btn dt-btn"
//               onClick={handleExportToExcel}
//               disabled={isExporting}
//               style={{
//                 backgroundColor: "#16a34a",

//                 color: "#fff",

//                 border: "none",

//                 display: "inline-flex",

//                 alignItems: "center",

//                 gap: "6px",

//                 fontWeight: 600,

//                 fontSize: "13px",

//                 padding: "8px 16px",

//                 borderRadius: "6px",

//                 cursor: isExporting ? "not-allowed" : "pointer",

//                 whiteSpace: "nowrap",
//               }}
//             >
//               <svg
//                 xmlns="http://www.w3.org/2000/svg"
//                 width="14"
//                 height="14"
//                 viewBox="0 0 24 24"
//                 fill="none"
//                 stroke="currentColor"
//                 strokeWidth="2"
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//               >
//                 <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />

//                 <polyline points="7 10 12 15 17 10" />

//                 <line x1="12" y1="15" x2="12" y2="3" />
//               </svg>

//               {isExporting ? "Exporting..." : "Export to Excel"}
//             </button>
//           </div>
//         </div>

//         {/* =========================
//             Payment Table
//         ========================== */}

//         {isLoading ? (
//           <div className="loader-wrap">
//             <p>Loading payments...</p>
//           </div>
//         ) : recentMyPayment.length > 0 ? (
//           /*
//            * Only filtered payment data
//            * is passed to PaymentTable.
//            */
//           <PaymentTable payments={recentMyPayment} />
//         ) : (
//           !isFetching && (
//             <div className="not-found">
//               <figure>
//                 <Image
//                   src="/assets/images/not-found.gif"
//                   width="120"
//                   height="120"
//                   alt="not found"
//                 />
//               </figure>

//               <p className="no-data">No payments found</p>
//             </div>
//           )
//         )}
//       </div>

//       {/* =========================
//           Hidden Invoice PDF
//       ========================== */}

//       {selectedInvoiceItem && (
//         <div
//           style={{
//             position: "fixed",
//             left: "-9999px",
//             top: "-9999px",
//             zIndex: -100,
//           }}
//         >
//           <DonationInvoiceHiddenTemplate
//             item={selectedInvoiceItem}

//             user={{
//               CustomerName:
//                 user?.UserFullName ||
//                 user?.CustomerName ||
//                 selectedInvoiceItem?.CustomerName ||
//                 "Donor",

//               CustomerEmailID:
//                 user?.CustomerEmailID || selectedInvoiceItem?.CustomerEmailID,

//               CustomerMobileNo:
//                 user?.CustomerMobileNo || selectedInvoiceItem?.CustomerMobileNo,
//             }}

//             elementId="hidden-payment-invoice"
//           />
//         </div>
//       )}
//     </>
//   );
// };

// export default DashboardPayment;

