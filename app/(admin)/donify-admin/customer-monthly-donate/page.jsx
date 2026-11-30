"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import toast from "react-hot-toast";
import ExcelJS from "exceljs";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

import {
  customerDonateAPISlice,
  useGetAllCustomerDonateOrdersQuery,
  useGetAdminFilterQuery,
  useGetDonateByOrderNoQuery,
} from "@/store/backendSlice/customerDonateAPISlice";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import {
  DonationInvoiceHiddenTemplate,
  downloadDonationInvoicePdf,
} from "@/components/frontendcomponents/molecules/DonationInvoiceModal";

const INVOICE_ELEMENT_ID = "hidden-donation-invoice-admin-customer";

const sanitizeCell = (value) => {
  if (!value) return "";
  const stringValue = String(value);
  const dangerousChars = ["=", "+", "-", "@", "\t", "\r", "\n"];
  if (dangerousChars.some((char) => stringValue.trim().startsWith(char)))
    return `'${stringValue}`;
  return stringValue.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, "");
};

// ---- Amount helpers ----
// OrderTotalAmount = donation amount only, OrderTipAmount = tip, Total = donation + tip
const toNum = (v) => Number(v || 0) || 0;

const getAmounts = (order) => {
  const donation = toNum(order?.OrderTotalAmount);
  const tip = toNum(order?.OrderTipAmount);
  return { donation, tip, total: donation + tip };
};

const isSuccessOrder = (order) =>
  String(order?.TransactionStatus || "").trim().toLowerCase() === "success";

// 125000 -> "₹1,25,000.00"
const formatINR = (value) =>
  `₹${toNum(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

// Local date -> "yyyy-mm-dd" (toISOString avoided: timezone can shift the date by 1 day)
const toYMD = (d) => {
  if (!d) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export default function ManageCustomerDonations() {
  const router = useRouter();
  const [filterText, setFilterText] = useState("");
  const [selectedFinancialYear, setSelectedFinancialYear] = useState("");
  const [selectedNGO, setSelectedNGO] = useState("");
  const [selectedNGOFund, setSelectedNGOFund] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedIsPayment, setSelectedIsPayment] = useState("");
  // Transaction status filter ("" | "Success" | "Failure")
  const [selectedStatus, setSelectedStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [expandedId, setExpandedId] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const dispatch = useDispatch();
  const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

  // NEW: total of ALL successful donations for the current filters (not just this page)
  const [successTotal, setSuccessTotal] = useState(0);
  const [successCount, setSuccessCount] = useState(0);
  const [isSumLoading, setIsSumLoading] = useState(false);

  // Single calendar range: [startDate, endDate]
  const [dateRange, setDateRange] = useState([null, null]);
  const [startDate, endDate] = dateRange;
  const fromDate = toYMD(startDate);
  const toDate = toYMD(endDate);

  // Invoice download: the clicked order row from listData
  const [selectedOrder, setSelectedOrder] = useState(null);
  const downloadingRef = useRef(false);

  const adminUserName =
    useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(
    undefined,
    {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000, // 3 minutes
      skipPollingIfUnfocused: true,
    },
  );

  const pagePermission = usePagePermission(checkData);

  const { data: filterData } = useGetAdminFilterQuery();

  const filteredNGOFunds = useMemo(() => {
    if (!selectedNGO) return [];
    return (filterData?.ngoFund || []).filter(
      (f) => String(f.NGOID) === String(selectedNGO),
    );
  }, [filterData, selectedNGO]);

  const whereCondition = useMemo(() => {
    // CHANGED: show only donations that are NOT of type "Fund"
    const conditions = ["ISNULL(CustomerDonateType,'') <> 'Fund'"];
    if (selectedFinancialYear)
      conditions.push(`DonarFinancialYear='${selectedFinancialYear}'`);
    if (selectedCustomer) conditions.push(`CustomerID=${selectedCustomer}`);
    if (selectedIsPayment !== "")
      conditions.push(`IsPayment=${selectedIsPayment}`);

    // Transaction status filter (only fixed whitelisted values reach the query)
    // Failure = anything that is not "Success" (matches the red/green card logic in the UI)
    if (selectedStatus === "Success") {
      conditions.push(`TransactionStatus='Success'`);
    } else if (selectedStatus === "Failure") {
      conditions.push(`ISNULL(TransactionStatus,'') <> 'Success'`);
    }

    // Date range filter (only accept yyyy-mm-dd, so nothing else reaches the query)
    const isValidDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
    if (isValidDate(fromDate))
      conditions.push(`CAST(OrderDate AS DATE) >= '${fromDate}'`);
    if (isValidDate(toDate))
      conditions.push(`CAST(OrderDate AS DATE) <= '${toDate}'`);

    if (selectedNGOFund) {
      conditions.push(`NGOFundID=${selectedNGOFund}`);
    } else if (selectedNGO) {
      const fundIds = (filterData?.ngoFund || [])
        .filter((f) => String(f.NGOID) === String(selectedNGO))
        .map((f) => f.NGOFundID);
      if (fundIds.length > 0) {
        conditions.push(`NGOFundID IN (${fundIds.join(",")})`);
      } else {
        conditions.push(`NGOID=${selectedNGO}`);
      }
    }
    return ` AND ${conditions.join(" AND ")}`;
  }, [
    selectedFinancialYear,
    selectedCustomer,
    selectedIsPayment,
    selectedStatus,
    fromDate,
    toDate,
    selectedNGO,
    selectedNGOFund,
    filterData,
  ]);

  const {
    data: listData,
    isLoading,
    isFetching,
    isError,
  } = useGetAllCustomerDonateOrdersQuery(
    {
      pageSize: rowsPerPage,
      pageIndex: currentPage,
      whereCondition: whereCondition,
      search: filterText,
    },
    { refetchOnMountOrArgChange: true },
  );

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) {
      router.push("/donify-admin/login");
    }
  }, [isAuthCheckSuccess, checkData, router]);

  const orders = useMemo(() => {
    if (isError || !listData?.success || !listData?.data) return [];
    return listData.data;
  }, [listData, isError]);

  const totalRecords = listData?.data?.[0]?.RecordCount || 0;
  const totalPages = Math.max(1, Math.ceil(totalRecords / rowsPerPage));

  // NEW: when the Status filter is "Success", add up the donation + tip of ALL
  // matching successful orders (every page), not only the rows on the current page.
  useEffect(() => {
    if (selectedStatus !== "Success" || isFetching || totalRecords === 0) {
      if (selectedStatus !== "Success" || totalRecords === 0) {
        setSuccessTotal(0);
        setSuccessCount(0);
      }
      setIsSumLoading(false);
      return undefined;
    }

    let cancelled = false;
    setIsSumLoading(true);

    dispatch(
      customerDonateAPISlice.endpoints.getAllCustomerDonateOrders.initiate(
        {
          pageSize: totalRecords,
          pageIndex: 1,
          whereCondition: whereCondition,
          search: filterText,
        },
        { forceRefetch: true, subscribe: false },
      ),
    )
      .unwrap()
      .then((res) => {
        if (cancelled) return;
        const rows = res?.success && Array.isArray(res?.data) ? res.data : [];
        const successRows = rows.filter(isSuccessOrder);
        const sum = successRows.reduce((acc, order) => {
          const { total } = getAmounts(order);
          return acc + total;
        }, 0);
        setSuccessTotal(sum);
        setSuccessCount(successRows.length);
      })
      .catch(() => {
        if (cancelled) return;
        setSuccessTotal(0);
        setSuccessCount(0);
      })
      .finally(() => {
        if (!cancelled) setIsSumLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedStatus, whereCondition, filterText, totalRecords, isFetching, dispatch]);

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  // ---- Invoice: hit the order-no API for the clicked order, merge with list row, download ----
  const { data: orderResponse, isFetching: isOrderFetching } =
    useGetDonateByOrderNoQuery(selectedOrder?.OrderNo, {
      skip: !selectedOrder?.OrderNo,
    });

  const rawOrderData = orderResponse?.data;
  const apiItem = Array.isArray(rawOrderData)
    ? rawOrderData[0]
    : rawOrderData || null;

  const donationItem = useMemo(() => {
    if (!selectedOrder) return null;
    const { donation, tip, total } = getAmounts(selectedOrder);
    return {
      // extra details from the order-no API (address, PAN, receipt name etc.)
      ...(apiItem || {}),
      // values from the list row always win, so the PDF matches the list data
      OrderNo: selectedOrder.OrderInvoiceNo || selectedOrder.OrderNo, // shown as Receipt No
      OrderInvoiceNo: selectedOrder.OrderInvoiceNo,
      CustomerDonateFor: selectedOrder.CustomerDonateFor,
      CustomerDonateType: selectedOrder.CustomerDonateType,
      NGOName: selectedOrder.NGOName,
      OrderDate: selectedOrder.OrderDate,
      OrderTotalAmount: donation,
      OrderTipAmount: tip,
      TotalAmount: total,
      TransactionID: selectedOrder.TransactionID,
      TransactionStatus: selectedOrder.TransactionStatus,
      IsAnonymous: Number(selectedOrder.IsAnonymous) === 1 ? 1 : 0,
      isAnonymous: Number(selectedOrder.IsAnonymous) === 1,
      CustomerName: apiItem?.ReceiptName || selectedOrder.CustomerName || "",
      CustomerEmailID:
        selectedOrder.CustomerEmailID || apiItem?.CustomerEmailID || "",
      CustomerMobileNo:
        selectedOrder.CustomerMobileNo || apiItem?.CustomerMobileNo || "",
    };
  }, [selectedOrder, apiItem]);

  const receiptUser = selectedOrder
    ? {
      CustomerName: selectedOrder.CustomerName,
      UserFullName: selectedOrder.CustomerName,
      CustomerEmailID: selectedOrder.CustomerEmailID,
      CustomerMobileNo: selectedOrder.CustomerMobileNo,
    }
    : null;

  const resetInvoice = () => {
    downloadingRef.current = false;
    setSelectedOrder(null);
  };

  useEffect(() => {
    // wait until the order-no API has finished
    if (!selectedOrder || isOrderFetching || !donationItem) return;
    if (downloadingRef.current) return;
    downloadingRef.current = true;

    const timer = setTimeout(async () => {
      try {
        await downloadDonationInvoicePdf(
          INVOICE_ELEMENT_ID,
          selectedOrder.OrderInvoiceNo || selectedOrder.OrderNo,
        );
      } finally {
        resetInvoice();
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      downloadingRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOrder, isOrderFetching, donationItem]);

  const handleDownloadInvoice = (order) => {
    if (!order?.OrderNo) {
      toast.error("Order number not found.");
      return;
    }
    if (selectedOrder) return; // download already in progress
    setSelectedOrder(order);
  };

  const handleExportToExcel = async () => {
    if (totalRecords === 0) return toast.error("No data to export");
    setIsExporting(true);
    try {
      // Fetch ALL records matching the current filters + search
      const res = await dispatch(
        customerDonateAPISlice.endpoints.getAllCustomerDonateOrders.initiate(
          {
            pageSize: totalRecords,
            pageIndex: 1,
            whereCondition: whereCondition,
            search: filterText,
          },
          { forceRefetch: true, subscribe: false },
        ),
      ).unwrap();

      const allOrders =
        res?.success && Array.isArray(res?.data) ? res.data : [];
      if (allOrders.length === 0) {
        toast.error("No data to export");
        setIsExporting(false);
        return;
      }

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Customer Monthly Donations");
      worksheet.columns = [
        { header: "S.No.", key: "sno", width: 8 },
        { header: "Order No", key: "orderNo", width: 16 },
        { header: "Customer Name", key: "customer", width: 25 },
        { header: "Email", key: "email", width: 28 },
        { header: "Mobile", key: "mobile", width: 16 },
        { header: "PAN Card No", key: "panNo", width: 18 },
        { header: "Address", key: "Address", width: 18 },
        { header: "NGO Name", key: "ngoName", width: 28 },
        { header: "Donate For", key: "donateFor", width: 30 },
        { header: "Type", key: "type", width: 14 },
        { header: "Order Date", key: "date", width: 18 },
        { header: "Transaction ID", key: "txnId", width: 24 },
        { header: "Status", key: "status", width: 12 },
        { header: "Tip Amount (₹)", key: "tip", width: 16 },
        { header: "Donation Amount (₹)", key: "donation", width: 20 },
        { header: "Total Amount (₹)", key: "total", width: 18 },
        { header: "Anonymous", key: "Anonymous", width: 18 },
      ];
      allOrders.forEach((item, i) => {
        const { donation, tip, total } = getAmounts(item);
        worksheet.addRow({
          sno: i + 1,
          orderNo: sanitizeCell(item.OrderInvoiceNo || item.OrderNo),
          customer: sanitizeCell(item.CustomerName),
          email: sanitizeCell(item.CustomerEmailID),
          mobile: sanitizeCell(item.CustomerMobileNo),
          panNo: sanitizeCell(item.CustomerPanCardNo),
          Address: sanitizeCell(item.CustomerFullAddress),
          ngoName: sanitizeCell(item.NGOName),
          donateFor: sanitizeCell(item.CustomerDonateFor),
          type: sanitizeCell(item.CustomerDonateType),
          date: sanitizeCell(item.OrderDate),
          txnId: sanitizeCell(item.TransactionID),
          status: sanitizeCell(item.TransactionStatus),
          tip,
          donation,
          total,
          Anonymous: sanitizeCell(item.IsAnonymous),
        });
      });

      // Indian-style number format for the amount columns
      ["tip", "donation", "total"].forEach((key) => {
        worksheet.getColumn(key).numFmt = "#,##,##0.00";
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `customer-monthly-donations-${new Date().toISOString().split("T")[0]}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success(`Exported ${allOrders.length} records`);
    } catch (e) {
      console.error(e);
      toast.error("Export failed");
    }
    setIsExporting(false);
  };

  return (
    <main
      style={{
        padding: "24px",
        background: "#f4f5f7",
        minHeight: "100vh",
        marginBottom: "100px",
      }}
    >
      <style>{`
        .react-datepicker-popper { z-index: 50 !important; }
        .react-datepicker__input-container { display: block; }
        .react-datepicker__close-icon { right: 4px; }
        .react-datepicker__close-icon::after {
          background-color: #ea580c;
          font-size: 14px;
          width: 18px;
          height: 18px;
          line-height: 16px;
        }

        .dn-datepicker.react-datepicker {
          font-family: inherit;
          font-size: 13px;
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
          padding: 6px;
        }
        .dn-datepicker .react-datepicker__header {
          background: #fff;
          border-bottom: 1px solid #f0f0f0;
        }
        .dn-datepicker .react-datepicker__current-month {
          font-size: 14px;
          font-weight: 700;
          color: #0f172a;
        }
        .dn-datepicker .react-datepicker__day-name {
          color: #6b7280;
          width: 2.2rem;
        }
        .dn-datepicker .react-datepicker__day {
          width: 2.2rem;
          line-height: 2.2rem;
          margin: 0.1rem;
          border-radius: 6px;
          color: #0f172a;
        }
        .dn-datepicker .react-datepicker__day:hover {
          background: #ffedd5;
        }
        .dn-datepicker .react-datepicker__day--disabled {
          color: #cbd5e1;
        }

        /* Same colour for the whole selected range */
        .dn-datepicker .react-datepicker__day--in-range,
        .dn-datepicker .react-datepicker__day--in-selecting-range {
          background: #fed7aa;
          color: #7c2d12;
        }
        .dn-datepicker .react-datepicker__day--range-start,
        .dn-datepicker .react-datepicker__day--range-end,
        .dn-datepicker .react-datepicker__day--selected {
          background: #ea580c;
          color: #fff;
          font-weight: 700;
        }
        .dn-datepicker .react-datepicker__day--keyboard-selected {
          background: transparent;
        }
      `}</style>

      <div
        style={{
          backgroundColor: "#fff",
          borderRadius: "8px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
          padding: "24px",
          marginBottom: "16px",
        }}
      >
        {/* CHANGED: title on the left, Success total on the right */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "20px",
            paddingBottom: "12px",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <h1
            style={{
              fontSize: "18px",
              fontWeight: "600",
              color: "#0f172a",
              margin: 0,
            }}
          >
            Manage Donor Monthly Donations
          </h1>

          {selectedStatus === "Success" && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "6px 14px",
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "8px",
              }}
            >
              <span style={{ fontSize: "12px", color: "#15803d", fontWeight: 600 }}>
                Success Total
                {!isSumLoading && successCount > 0 && ` (${successCount})`}
              </span>
              <span style={{ fontSize: "16px", color: "#166534", fontWeight: 700 }}>
                {isSumLoading ? "Calculating..." : formatINR(successTotal)}
              </span>
            </div>
          )}
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            alignItems: "center",
          }}
        >
          <select
            value={selectedFinancialYear}
            onChange={(e) => {
              setSelectedFinancialYear(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              padding: "8px 12px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              fontSize: "13px",
              minWidth: "160px",
              background: "#fff",
            }}
          >
            <option value="">Select Financial Year</option>
            {(filterData?.financialYear || []).map((fy, idx) => (
              <option
                key={fy.DonarFinancialYear || idx}
                value={fy.DonarFinancialYear}
              >
                {fy.DonarFinancialYear}
              </option>
            ))}
          </select>
          <select
            value={selectedNGO}
            onChange={(e) => {
              setSelectedNGO(e.target.value);
              setSelectedNGOFund("");
              setCurrentPage(1);
            }}
            style={{
              padding: "8px 12px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              fontSize: "13px",
              minWidth: "170px",
              background: "#fff",
            }}
          >
            <option value="">Select NGO</option>
            {(filterData?.ngo || []).map((n) => (
              <option key={n.NGOID} value={n.NGOID}>
                {n.NGOName}
              </option>
            ))}
          </select>
          <select
            value={selectedNGOFund}
            onChange={(e) => {
              setSelectedNGOFund(e.target.value);
              setCurrentPage(1);
            }}
            disabled={!selectedNGO}
            style={{
              padding: "8px 12px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              fontSize: "13px",
              minWidth: "170px",
              background: !selectedNGO ? "#f3f4f6" : "#fff",
              cursor: !selectedNGO ? "not-allowed" : "pointer",
            }}
          >
            <option value="">Select NGO Fund</option>
            {filteredNGOFunds.map((f) => (
              <option key={f.NGOFundID} value={f.NGOFundID}>
                {f.NGOFundName}
              </option>
            ))}
          </select>
          <select
            value={selectedCustomer}
            onChange={(e) => {
              setSelectedCustomer(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              padding: "8px 12px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              fontSize: "13px",
              minWidth: "160px",
              background: "#fff",
            }}
          >
            <option value="">Select Donor</option>
            {(filterData?.customer || []).map((c) => (
              <option key={c.CustomerID} value={c.CustomerID}>
                {c.CustomerName}
              </option>
            ))}
          </select>

          {/* Transaction Status filter (Success / Failure) */}
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              padding: "8px 12px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              fontSize: "13px",
              minWidth: "150px",
              background: "#fff",
            }}
          >
            <option value="">Status</option>
            <option value="Success">Success</option>
            <option value="Failure">Failure</option>
          </select>

          {/* Single calendar: click start date, then end date */}
          <DatePicker
            selectsRange
            startDate={startDate}
            endDate={endDate}
            onChange={(update) => {
              setDateRange(update);
              setCurrentPage(1);
            }}
            maxDate={new Date()}
            isClearable
            placeholderText="Select Date Range"
            dateFormat="dd MMM yyyy"
            monthsShown={1}
            showPopperArrow={false}
            popperPlacement="bottom-start"
            calendarClassName="dn-datepicker"
            autoComplete="off"
            customInput={
              <input
                readOnly
                style={{
                  padding: "8px 12px",
                  borderRadius: "6px",
                  border: "1px solid #d1d5db",
                  fontSize: "13px",
                  width: "230px",
                  background: "#fff",
                  cursor: "pointer",
                }}
              />
            }
          />

          <input
            type="text"
            placeholder="Search Orders"
            value={filterText}
            onChange={(e) => {
              setFilterText(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              padding: "8px 12px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              fontSize: "13px",
              minWidth: "200px",
            }}
          />
          {(selectedFinancialYear ||
            selectedNGO ||
            selectedNGOFund ||
            selectedCustomer ||
            selectedIsPayment !== "" ||
            selectedStatus !== "" ||
            startDate ||
            endDate ||
            filterText) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedFinancialYear("");
                  setSelectedNGO("");
                  setSelectedNGOFund("");
                  setSelectedCustomer("");
                  setSelectedIsPayment("");
                  setSelectedStatus("");
                  setDateRange([null, null]);
                  setFilterText("");
                  setCurrentPage(1);
                }}
                style={{
                  padding: "8px 14px",
                  borderRadius: "6px",
                  border: "1px solid #d1d5db",
                  background: "#f9fafb",
                  color: "#374151",
                  fontSize: "13px",
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                Reset
              </button>
            )}
          <button
            onClick={handleExportToExcel}
            disabled={isExporting}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              border: "none",
              background: "#16a34a",
              color: "#fff",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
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

      {(isLoading || isFetching) && (
        <div
          style={{
            backgroundColor: "#fff",
            borderRadius: "8px",
            padding: "40px",
            textAlign: "center",
            color: "#6b7280",
            fontSize: "13px",
          }}
        >
          Loading orders...
        </div>
      )}

      {!isLoading && !isFetching && orders.length === 0 && (
        <div
          style={{
            backgroundColor: "#fff",
            borderRadius: "8px",
            padding: "40px",
            textAlign: "center",
            color: "#6b7280",
            fontSize: "13px",
          }}
        >
          {isError ? "No record found" : listData?.message || "No record found"}
        </div>
      )}

      {!isLoading &&
        !isFetching &&
        orders.map((order) => {
          const isOpen = expandedId === order.CustomerDonateListID;
          const isPaid = isSuccessOrder(order);
          const cardBg = isPaid ? "#f0fdf4" : "#fef2f2";
          const cardBorder = isPaid ? "1px solid #bbf7d0" : "1px solid #fecaca";
          const headerBg = isOpen ? (isPaid ? "#dcfce7" : "#fee2e2") : cardBg;
          const dividerBorder = isPaid
            ? "1px solid #dcfce7"
            : "1px solid #fee2e2";
          const isThisDownloading =
            !!selectedOrder && selectedOrder.OrderNo === order.OrderNo;

          // Donation + Tip = Total (calculated once per order)
          const { donation, tip, total } = getAmounts(order);

          return (
            <div
              key={order.CustomerDonateListID}
              style={{
                backgroundColor: cardBg,
                borderRadius: "10px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
                marginBottom: "14px",
                overflow: "hidden",
                border: cardBorder,
                transition: "all 0.2s ease",
              }}
            >
              <div
                onClick={() => toggleExpand(order.CustomerDonateListID)}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "18px 22px",
                  cursor: "pointer",
                  background: headerBg,
                  transition: "background 0.2s ease",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "15px",
                      fontWeight: 700,
                      color: "#0f172a",
                    }}
                  >
                    Receipt No.- {order.OrderInvoiceNo || 0}
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#6b7280",
                      marginTop: "3px",
                    }}
                  >
                    Order on {order.OrderDate}
                  </div>
                </div>
                <div
                  style={{ display: "flex", alignItems: "center", gap: "18px" }}
                >
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "11px", color: "#9ca3af" }}>
                      Total Amount
                    </div>

                    <div
                      style={{
                        fontSize: "15px",
                        fontWeight: 700,
                        color: "#0f172a",
                      }}
                    >
                      {formatINR(total)}
                    </div>
                  </div>
                  <div
                    style={{
                      width: "30px",
                      height: "30px",
                      borderRadius: "50%",
                      background: isPaid ? "#dcfce7" : "#fee2e2",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 0.2s ease",
                    }}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#0f172a"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </div>
                </div>
              </div>

              {isOpen && (
                <div
                  style={{
                    borderTop: dividerBorder,
                    padding: "22px",
                    background: "#fff",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      marginBottom: "22px",
                    }}
                  >
                    <div
                      style={{
                        width: "38px",
                        height: "38px",
                        borderRadius: "50%",
                        background: "#e0e7ff",
                        color: "#4338ca",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: "14px",
                        flexShrink: 0,
                      }}
                    >
                      {order.CustomerName
                        ? order.CustomerName.charAt(0).toUpperCase()
                        : "C"}
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          color: "#111827",
                        }}
                      >
                        {order.CustomerName}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#6b7280",
                          marginTop: "2px",
                        }}
                      >
                        Email: {order.CustomerEmailID}
                      </div>
                      <div style={{ fontSize: "12px", color: "#6b7280" }}>
                        Mobile: {order.CustomerMobileNo}
                      </div>
                      {order.CustomerPanCardNo &&
                        !["NA", "N/A", "-", "NULL", "UNDEFINED"].includes(
                          String(order.CustomerPanCardNo).trim().toUpperCase(),
                        ) &&
                        String(order.CustomerPanCardNo).trim() !== "" && (
                          <div style={{ fontSize: "12px", color: "#6b7280" }}>
                            Pan Card No: {order.CustomerPanCardNo}
                          </div>
                        )}
                      <div style={{ fontSize: "12px", color: "#6b7280" }}>
                        Full Address: {order.CustomerFullAddress || "-"}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "20px",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          marginBottom: "12px",
                        }}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#0f172a"
                          strokeWidth="1.8"
                        >
                          <path d="M12 21s-8-4.5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.5-8 11-8 11z" />
                        </svg>
                        <span
                          style={{
                            fontSize: "13px",
                            fontWeight: 700,
                            color: "#0f172a",
                          }}
                        >
                          Donation Detail
                        </span>
                      </div>
                      <div
                        style={{
                          background: "#f9fafb",
                          border: "1px solid #f0f0f0",
                          borderRadius: "8px",
                          padding: "14px 16px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "13px",
                            color: "#374151",
                            marginBottom: "6px",
                          }}
                        >
                          {order.CustomerDonateFor || order.NGOName}
                        </div>
                        <div style={{ fontSize: "12px", color: "#6b7280" }}>
                          Type: Ngo
                        </div>
                        <div style={{ fontSize: "12px", color: "#6b7280" }}>
                          NGO Name: {order.NGOName}
                        </div>

                        <div
                          style={{
                            marginTop: "10px",
                            paddingTop: "10px",
                            borderTop: "1px dashed #e5e7eb",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "12px",
                              color: "#6b7280",
                              marginBottom: "4px",
                            }}
                          >
                            <span>Donation Amount</span>
                            <span style={{ color: "#111827", fontWeight: 600 }}>
                              {formatINR(donation)}
                            </span>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "12px",
                              color: "#6b7280",
                              marginBottom: "4px",
                            }}
                          >
                            <span>Tip Amount</span>
                            <span style={{ color: "#111827", fontWeight: 600 }}>
                              {formatINR(tip)}
                            </span>
                          </div>

                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "15px",
                              fontWeight: 700,
                              color: "#0f172a",
                              marginTop: "6px",
                              paddingTop: "6px",
                              borderTop: "1px solid #e5e7eb",
                            }}
                          >
                            <span>Total Amount</span>
                            <span>{formatINR(total)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          marginBottom: "12px",
                        }}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#0f172a"
                          strokeWidth="1.8"
                        >
                          <rect x="3" y="7" width="18" height="13" rx="2" />
                          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                        <span
                          style={{
                            fontSize: "13px",
                            fontWeight: 700,
                            color: "#0f172a",
                          }}
                        >
                          Transaction Detail
                        </span>
                      </div>
                      <div
                        style={{
                          background: "#f9fafb",
                          border: "1px solid #f0f0f0",
                          borderRadius: "8px",
                          padding: "14px 16px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "12px",
                            color: "#6b7280",
                            marginBottom: "6px",
                          }}
                        >
                          Anonymous:{" "}
                          <span style={{ color: "#111827", fontWeight: 600 }}>
                            {order.IsAnonymous}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: "12px",
                            color: "#6b7280",
                            marginBottom: "6px",
                          }}
                        >
                          Transaction ID:{" "}
                          <span style={{ color: "#111827", fontWeight: 600 }}>
                            {order.TransactionID}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: "12px",
                            color: "#6b7280",
                            marginBottom: "6px",
                          }}
                        >
                          Status:{" "}
                          <span
                            style={{
                              color:
                                order.TransactionStatus === "Success"
                                  ? "#16a34a"
                                  : "#dc2626",
                              fontWeight: 600,
                            }}
                          >
                            {order.TransactionStatus}
                          </span>
                        </div>
                        <div style={{ fontSize: "12px", color: "#6b7280" }}>
                          Updated By: {order.UpdatedBy}
                        </div>
                        <div style={{ fontSize: "12px", color: "#6b7280" }}>
                          Updated On: {order.UpdatedOn}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: "20px",
                      paddingTop: "16px",
                      borderTop: "1px solid #f0f0f0",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        gap: "40px",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: "11px", color: "#9ca3af" }}>
                          Settlement Cycle
                        </div>
                        <div
                          style={{
                            fontSize: "13px",
                            color: "#111827",
                            fontWeight: 600,
                          }}
                        >
                          {order.PaymentCycle}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: "11px", color: "#9ca3af" }}>
                          Payment
                        </div>
                        <div
                          style={{
                            fontSize: "13px",
                            color: "#111827",
                            fontWeight: 600,
                          }}
                        >
                          Online
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: "11px", color: "#9ca3af" }}>
                          Transaction ID
                        </div>
                        <div
                          style={{
                            fontSize: "13px",
                            color: "#111827",
                            fontWeight: 600,
                          }}
                        >
                          {order.TransactionID}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: "11px", color: "#9ca3af" }}>
                          Status
                        </div>
                        <div
                          style={{
                            fontSize: "13px",
                            color:
                              order.TransactionStatus === "Success"
                                ? "#16a34a"
                                : "#dc2626",
                            fontWeight: 600,
                          }}
                        >
                          {order.TransactionStatus}
                        </div>
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleDownloadInvoice(order)}
                        disabled={!!selectedOrder}
                        title="Download Receipt"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          padding: "6px 14px",
                          fontSize: "12px",
                          fontWeight: 600,
                          backgroundColor: "#fff7ed",
                          color: "#ea580c",
                          border: "1px solid #fed7aa",
                          borderRadius: "6px",
                          cursor: selectedOrder ? "not-allowed" : "pointer",
                          opacity:
                            selectedOrder && !isThisDownloading ? 0.5 : 1,
                          whiteSpace: "nowrap",
                        }}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="13"
                          height="13"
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
                        {isThisDownloading
                          ? "Generating..."
                          : "Download Receipt"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

      {!isLoading && !isFetching && orders.length > 0 && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            padding: "16px 8px",
            marginTop: "8px",
            backgroundColor: "#fff",
            borderRadius: "8px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            marginBottom: "90px",
          }}
        >
          <div style={{ fontSize: "13px", color: "#64748b" }}>
            Showing{" "}
            <strong style={{ color: "#0f172a", fontWeight: "600" }}>
              {totalRecords === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1}
            </strong>{" "}
            to{" "}
            <strong style={{ color: "#0f172a", fontWeight: "600" }}>
              {Math.min(currentPage * rowsPerPage, totalRecords)}
            </strong>{" "}
            of{" "}
            <strong style={{ color: "#0f172a", fontWeight: "600" }}>
              {totalRecords}
            </strong>{" "}
            entries
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            {/* Rows per page dropdown */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ fontSize: "13px", color: "#64748b" }}>
                Rows per page
              </span>
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                style={{
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #d1d5db",
                  background: "#fff",
                  fontSize: "13px",
                  color: "#374151",
                  cursor: "pointer",
                }}
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  border: "1px solid #d1d5db",
                  background: currentPage === 1 ? "#f8fafc" : "#fff",
                  color: currentPage === 1 ? "#94a3b8" : "#374151",
                  fontSize: "13px",
                  fontWeight: "500",
                  cursor: currentPage === 1 ? "not-allowed" : "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                Prev
              </button>
              <span
                style={{
                  fontSize: "13px",
                  color: "#475569",
                  fontWeight: "600",
                  padding: "0 4px",
                }}
              >
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  border: "1px solid #d1d5db",
                  background: currentPage === totalPages ? "#f8fafc" : "#fff",
                  color: currentPage === totalPages ? "#94a3b8" : "#374151",
                  fontSize: "13px",
                  fontWeight: "500",
                  cursor:
                    currentPage === totalPages ? "not-allowed" : "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Hidden printable invoice (rendered only after an invoice is requested) */}
      {donationItem && (
        <DonationInvoiceHiddenTemplate
          item={donationItem}
          user={receiptUser}
          elementId={INVOICE_ELEMENT_ID}
          showTipBreakdown={true}
          showNgoName={true}
        />
      )}
    </main>
  );
}