'use client';

export const dynamic = 'force-dynamic';

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import moment from "moment";
import ExcelJS from "exceljs";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Bar, Doughnut, Line, Pie } from "react-chartjs-2";

import { useGetNGOWiseReportQuery } from "@/store/backendSlice/reportSummaryAPISlice";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const DONIFY_NAVY = "#1c2f63";
const DONIFY_ORANGE = "#f97316";

const PALETTE = [
  "#f97316",
  "#1c2f63",
  "#0ea5e9",
  "#10b981",
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#14b8a6",
  "#6366f1",
  "#84cc16",
];

const MONTH_LABELS = [
  "Apr", "May", "Jun", "Jul", "Aug", "Sep",
  "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"
];

const sanitizeCell = (value) => {
  if (!value && value !== 0) return "";
  const stringValue = String(value);
  const dangerousChars = ["=", "+", "-", "@", "\t", "\r", "\n"];
  if (dangerousChars.some((char) => stringValue.trim().startsWith(char))) {
    return `'${stringValue}`;
  }
  return stringValue.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, "");
};

export default function NgoWiseReport() {
  const router = useRouter();

  // Filter States
  const [selectedFinancialYear, setSelectedFinancialYear] = useState("");
  const [selectedNgo, setSelectedNgo] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedFund, setSelectedFund] = useState("all");

  // View & Pagination States
  const [activeTab, setActiveTab] = useState("ngos"); // "ngos" | "funds" | "transactions"
  const [isExporting, setIsExporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(
    undefined,
    {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000,
      skipPollingIfUnfocused: true,
    }
  );

  const pagePermission = usePagePermission(checkData);

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) {
      router.push("/donify-admin/login");
    }
  }, [isAuthCheckSuccess, checkData, router]);

  const {
    data: reportData,
    isLoading,
    isFetching,
    refetch: refetchReport,
  } = useGetNGOWiseReportQuery(undefined, { refetchOnMountOrArgChange: true });

  // Datasets from API
  const ngoList = useMemo(() => reportData?.ngo || [], [reportData]);
  const ngoTypeList = useMemo(() => reportData?.ngoType || [], [reportData]);
  const ngoSummaryTable = useMemo(() => reportData?.ngoSummaryTable || [], [reportData]);
  const ngoFundTransactions = useMemo(() => reportData?.ngoFundTransactions || [], [reportData]);
  const financialYearList = useMemo(() => reportData?.financialYear || [], [reportData]);
  const ngoFinancialYearList = useMemo(() => reportData?.ngoFinancialYear || [], [reportData]);
  const ngoFundFinancialYearList = useMemo(() => reportData?.ngoFundFinancialYear || [], [reportData]);

  // Lookup Maps
  const ngoMap = useMemo(() => {
    const map = new Map();
    ngoList.forEach((n) => map.set(Number(n.NGOID), n.NGOName));
    return map;
  }, [ngoList]);

  const typeMap = useMemo(() => {
    const map = new Map();
    ngoTypeList.forEach((t) => map.set(Number(t.NGOTypeID), t.NGOTypeName));
    return map;
  }, [ngoTypeList]);

  // Financial Year Options
  const financialYearOptions = useMemo(() => {
    const set = new Set();
    financialYearList.forEach((fy) => {
      if (fy.DonarFinancialYear) set.add(fy.DonarFinancialYear);
    });
    ngoFundTransactions.forEach((tx) => {
      if (tx.DonarFinancialYear) set.add(tx.DonarFinancialYear);
    });
    return Array.from(set);
  }, [financialYearList, ngoFundTransactions]);

  // Cascading Fund Options based on selected NGO and Type
  const fundOptions = useMemo(() => {
    return ngoSummaryTable.filter((item) => {
      if (selectedNgo !== "all" && String(item.NGOID) !== String(selectedNgo)) return false;
      if (selectedType !== "all" && String(item.NGOTypeID) !== String(selectedType)) return false;
      return true;
    });
  }, [ngoSummaryTable, selectedNgo, selectedType]);

  // Auto-select first financial year when options load
  useEffect(() => {
    if (financialYearOptions.length > 0 && (selectedFinancialYear === "" || selectedFinancialYear === "all")) {
      setSelectedFinancialYear(financialYearOptions[0]);
    }
  }, [financialYearOptions]);

  // Reset fund filter if it's no longer in valid fundOptions
  useEffect(() => {
    if (selectedFund !== "all") {
      const exists = fundOptions.some((f) => String(f.NGOFundID) === String(selectedFund));
      if (!exists) setSelectedFund("all");
    }
  }, [fundOptions, selectedFund]);

  // Filtered NGO List for Tab 1
  const filteredNgoList = useMemo(() => {
    if (selectedNgo !== "all") {
      return ngoList.filter((n) => String(n.NGOID) === String(selectedNgo));
    }
    return ngoList;
  }, [ngoList, selectedNgo]);

  // Filtered Summary Table Data
  const filteredSummary = useMemo(() => {
    return ngoSummaryTable.filter((item) => {
      if (selectedNgo !== "all" && String(item.NGOID) !== String(selectedNgo)) return false;
      if (selectedType !== "all" && String(item.NGOTypeID) !== String(selectedType)) return false;
      if (selectedFund !== "all" && String(item.NGOFundID) !== String(selectedFund)) return false;
      return true;
    });
  }, [ngoSummaryTable, selectedNgo, selectedType, selectedFund]);

  // Filtered Transactions Data
  const filteredTransactions = useMemo(() => {
    return ngoFundTransactions.filter((item) => {
      if (selectedFinancialYear !== "all" && item.DonarFinancialYear !== selectedFinancialYear) {
        return false;
      }
      if (selectedNgo !== "all" && String(item.NGOID) !== String(selectedNgo)) {
        return false;
      }
      if (selectedType !== "all" && String(item.NGOTypeID) !== String(selectedType)) {
        return false;
      }
      if (selectedFund !== "all" && String(item.NGOFundID) !== String(selectedFund)) {
        return false;
      }
      return true;
    });
  }, [ngoFundTransactions, selectedFinancialYear, selectedNgo, selectedType, selectedFund]);

  // Key KPI Metrics
  const totalRaised = useMemo(() => {
    return filteredTransactions.reduce((sum, tx) => sum + (Number(tx.OrderTotalAmount) || 0), 0);
  }, [filteredTransactions]);

  const totalGoal = useMemo(() => {
    return filteredSummary.reduce((sum, f) => sum + (Number(f.TotalNGOFundsRaised) || 0), 0);
  }, [filteredSummary]);

  const uniqueDonorsCount = useMemo(() => {
    const donorSet = new Set();
    filteredTransactions.forEach((tx) => {
      if (tx.CustomerEmailID || tx.CustomerMobileNo || tx.CustomerName) {
        donorSet.add(tx.CustomerEmailID || tx.CustomerMobileNo || tx.CustomerName);
      }
    });
    return donorSet.size;
  }, [filteredTransactions]);

  // Monthly Revenue Chart Data
  const monthlyRevenueChartData = useMemo(() => {
    let revenueArray = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

    // Priority 1: Fund level FY record
    if (selectedFund !== "all") {
      const fundRow = ngoFundFinancialYearList.find(
        (r) =>
          String(r.NGOFundID) === String(selectedFund) &&
          (selectedFinancialYear === "all" || r.DonarFinancialYear === selectedFinancialYear)
      );
      if (fundRow?.Revenues) {
        revenueArray = fundRow.Revenues.split(",").map((v) => Number(v.trim()) || 0);
      }
    }
    // Priority 2: NGO level FY record
    else if (selectedNgo !== "all") {
      const ngoRow = ngoFinancialYearList.find(
        (r) =>
          String(r.NGOID) === String(selectedNgo) &&
          (selectedFinancialYear === "all" || r.DonarFinancialYear === selectedFinancialYear)
      );
      if (ngoRow?.Revenues) {
        revenueArray = ngoRow.Revenues.split(",").map((v) => Number(v.trim()) || 0);
      }
    }
    // Priority 3: Global FY record
    else {
      const globalRow = financialYearList.find(
        (r) => selectedFinancialYear === "all" || r.DonarFinancialYear === selectedFinancialYear
      );
      if (globalRow?.Revenues) {
        revenueArray = globalRow.Revenues.split(",").map((v) => Number(v.trim()) || 0);
      }
    }

    // Fallback if revenues array sum is 0 but we have transactions
    const arraySum = revenueArray.reduce((a, b) => a + b, 0);
    if (arraySum === 0 && filteredTransactions.length > 0) {
      filteredTransactions.forEach((tx) => {
        if (!tx.OrderDate) return;
        const m = moment(tx.OrderDate, ["DD MMM YYYY hh:mm A", "YYYY-MM-DD HH:mm:ss", "YYYY-MM-DD"]);
        if (m.isValid()) {
          const monthNum = m.month() + 1; // 1 to 12
          // Indian FY index: Apr(4)=0, May(5)=1 ... Dec(12)=8, Jan(1)=9, Feb(2)=10, Mar(3)=11
          const fyIndex = (monthNum + 8) % 12;
          revenueArray[fyIndex] += Number(tx.OrderTotalAmount) || 0;
        }
      });
    }

    return {
      labels: MONTH_LABELS,
      datasets: [
        {
          label: "Monthly Revenue (₹)",
          data: revenueArray,
          borderColor: DONIFY_ORANGE,
          backgroundColor: "rgba(249, 115, 22, 0.12)",
          borderWidth: 2.5,
          pointBackgroundColor: DONIFY_ORANGE,
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          tension: 0.35,
          fill: true,
        },
      ],
    };
  }, [
    selectedFund,
    selectedNgo,
    selectedFinancialYear,
    ngoFundFinancialYearList,
    ngoFinancialYearList,
    financialYearList,
    filteredTransactions,
  ]);

  // Funds Raised vs Goal Bar Chart Data
  const fundsBarChartData = useMemo(() => {
    const topFunds = filteredSummary.slice(0, 6);
    return {
      labels: topFunds.map((f) =>
        f.NGOFundName.length > 20 ? f.NGOFundName.substring(0, 18) + "..." : f.NGOFundName
      ),
      datasets: [
        {
          label: "Target Goal (₹)",
          data: topFunds.map((f) => Number(f.TotalNGOFundsRaised) || 0),
          backgroundColor: "rgba(28, 47, 99, 0.85)",
          borderRadius: 6,
        },
        {
          label: "Amount Raised (₹)",
          data: topFunds.map((f) => Number(f.TotalNGODonations) || 0),
          backgroundColor: "rgba(249, 115, 22, 0.9)",
          borderRadius: 6,
        },
      ],
    };
  }, [filteredSummary]);

  // Rounded Circle / Pie Chart: NGO Donation Share
  const ngoPieChartData = useMemo(() => {
    const targetNgos = selectedNgo !== "all"
      ? ngoList.filter((n) => String(n.NGOID) === String(selectedNgo))
      : ngoList;

    const labels = targetNgos.map((n) => n.NGOName);
    const data = targetNgos.map((n) => Number(n.TotalNGODonations) || 0);
    const totalDonations = data.reduce((a, b) => a + b, 0);

    // If total donations are 0, use proportional 1s so circles render neatly
    const finalData = totalDonations > 0 ? data : targetNgos.map(() => 1);

    return {
      labels: labels.length > 0 ? labels : ["No NGOs"],
      datasets: [
        {
          data: finalData,
          backgroundColor: PALETTE.slice(0, Math.max(1, labels.length)),
          borderColor: "#ffffff",
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    };
  }, [ngoList, selectedNgo]);

  // Reset all filters
  const handleResetFilters = () => {
    setSelectedFinancialYear(financialYearOptions[0] || "all");
    setSelectedNgo("all");
    setSelectedType("all");
    setSelectedFund("all");
    setCurrentPage(1);
  };

  const hasActiveFilters =
    (financialYearOptions.length > 0 && selectedFinancialYear !== financialYearOptions[0]) ||
    selectedNgo !== "all" ||
    selectedType !== "all" ||
    selectedFund !== "all";

  // Pagination for Transactions Table
  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, currentPage, pageSize]);

  // Excel Export Handler
  const handleExportToExcel = async () => {
    if (filteredSummary.length === 0 && filteredTransactions.length === 0) {
      return toast.error("No data available to export");
    }
    setIsExporting(true);
    const toastId = toast.loading("Generating Excel report...");
    try {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "Donify Admin";
      workbook.created = new Date();

      // Sheet 1: NGO Overview
      const ngoSheet = workbook.addWorksheet("NGO Overview");
      ngoSheet.columns = [
        { header: "S.No", key: "sno", width: 8 },
        { header: "NGO ID", key: "ngoId", width: 12 },
        { header: "NGO Name", key: "ngoName", width: 32 },
        { header: "Total Donations (₹)", key: "donations", width: 22 },
      ];
      ngoSheet.getRow(1).eachCell((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1C2F63" } };
        cell.font = { color: { argb: "FFFFFFFF" }, bold: true };
        cell.alignment = { vertical: "middle", horizontal: "center" };
      });
      ngoSheet.getRow(1).height = 26;

      filteredNgoList.forEach((n, idx) => {
        ngoSheet.addRow({
          sno: idx + 1,
          ngoId: n.NGOID,
          ngoName: sanitizeCell(n.NGOName),
          donations: Number(n.TotalNGODonations) || 0,
        });
      });

      // Sheet 2: NGO Fund Summary
      const summarySheet = workbook.addWorksheet("NGO Fund Summary");
      summarySheet.columns = [
        { header: "S.No", key: "sno", width: 8 },
        { header: "NGO Name", key: "ngoName", width: 28 },
        { header: "Category", key: "category", width: 20 },
        { header: "Fund Name", key: "fundName", width: 35 },
        { header: "Target Goal (₹)", key: "goal", width: 18 },
        { header: "Total Raised (₹)", key: "raised", width: 18 },
        { header: "Status", key: "status", width: 14 },
      ];

      summarySheet.getRow(1).eachCell((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1C2F63" } };
        cell.font = { color: { argb: "FFFFFFFF" }, bold: true };
        cell.alignment = { vertical: "middle", horizontal: "center" };
      });
      summarySheet.getRow(1).height = 26;

      filteredSummary.forEach((item, idx) => {
        summarySheet.addRow({
          sno: idx + 1,
          ngoName: sanitizeCell(ngoMap.get(Number(item.NGOID)) || `NGO #${item.NGOID}`),
          category: sanitizeCell(typeMap.get(Number(item.NGOTypeID)) || "General"),
          fundName: sanitizeCell(item.NGOFundName),
          goal: Number(item.TotalNGOFundsRaised) || 0,
          raised: Number(item.TotalNGODonations) || 0,
          status: sanitizeCell(item.FundStatus || "Active"),
        });
      });

      // Sheet 3: Transactions
      const txSheet = workbook.addWorksheet("Donation Transactions");
      txSheet.columns = [
        { header: "S.No", key: "sno", width: 8 },
        { header: "Order No", key: "orderNo", width: 20 },
        { header: "Financial Year", key: "fy", width: 16 },
        { header: "Order Date", key: "date", width: 22 },
        { header: "Cause / Fund", key: "cause", width: 32 },
        { header: "Donor Name", key: "donor", width: 26 },
        { header: "Mobile", key: "mobile", width: 16 },
        { header: "Email", key: "email", width: 28 },
        { header: "Amount (₹)", key: "amount", width: 16 },
        { header: "Transaction ID", key: "txnId", width: 26 },
        { header: "Status", key: "status", width: 14 },
      ];

      txSheet.getRow(1).eachCell((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF97316" } };
        cell.font = { color: { argb: "FFFFFFFF" }, bold: true };
        cell.alignment = { vertical: "middle", horizontal: "center" };
      });
      txSheet.getRow(1).height = 26;

      filteredTransactions.forEach((tx, idx) => {
        txSheet.addRow({
          sno: idx + 1,
          orderNo: sanitizeCell(tx.OrderInvoiceNo),
          fy: sanitizeCell(tx.DonarFinancialYear),
          date: sanitizeCell(tx.OrderDate),
          cause: sanitizeCell(tx.CustomerDonateFor),
          donor: sanitizeCell(tx.CustomerName),
          mobile: sanitizeCell(tx.CustomerMobileNo),
          email: sanitizeCell(tx.CustomerEmailID),
          amount: Number(tx.OrderTotalAmount) || 0,
          txnId: sanitizeCell(tx.TransactionID),
          status: sanitizeCell(tx.TransactionStatus),
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Donify_NGO_Wise_Report_${moment().format("YYYY-MM-DD")}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success("Excel exported successfully!", { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error("Failed to export Excel file", { id: toastId });
    } finally {
      setIsExporting(false);
    }
  };

  const handleRefresh = () => {
    refetchReport();
    toast.success("Report data refreshed!");
  };

  if (isLoading || isFetching) {
    return (
      <main style={{ padding: "30px", background: "#f8fafc", minHeight: "100vh" }}>
        <div style={{ backgroundColor: "#fff", borderRadius: "10px", padding: "60px 20px", textAlign: "center", color: "#64748b" }}>
          <div
            style={{
              width: "42px",
              height: "42px",
              border: `4px solid ${DONIFY_ORANGE}`,
              borderTopColor: "transparent",
              borderRadius: "50%",
              margin: "0 auto 16px",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          <div style={{ fontSize: "15px", fontWeight: 600, color: "#1e293b" }}>Loading NGO-Wise Report...</div>
          <div style={{ fontSize: "13px", marginTop: "4px" }}>Fetching latest fundraiser performances and metrics</div>
        </div>
      </main>
    );
  }

  return (
    <main
      style={{
        padding: "20px 24px",
        fontFamily: "'Outfit', sans-serif",
        backgroundColor: "#f8fafc",
        minHeight: "100vh",
      }}
    >
      {/* 1. Header Card */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "16px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, color: DONIFY_NAVY }}>
            NGO-Wise Performance & Donation Report
          </h1>
          <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
            Real-time analytics for NGO causes, fundraiser targets, monthly trends, and donor records.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleRefresh}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 16px",
              backgroundColor: "#f1f5f9",
              color: "#334155",
              border: "1px solid #cbd5e1",
              borderRadius: "6px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
            </svg>
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExportToExcel}
            disabled={isExporting}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 18px",
              backgroundColor: "#16a34a",
              color: "#ffffff",
              border: "none",
              borderRadius: "6px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: isExporting ? "not-allowed" : "pointer",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            {isExporting ? "Exporting..." : "Export Excel Report"}
          </button>
        </div>
      </div>

      {/* 2. Interactive Filter Bar */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          padding: "16px 20px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          border: "1px solid #e2e8f0",
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: "20px",
        }}
      >
        {/* Dropdown 1: Financial Year */}
        <select
          value={selectedFinancialYear}
          onChange={(e) => {
            setSelectedFinancialYear(e.target.value);
            setCurrentPage(1);
          }}
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: selectedFinancialYear !== "all" ? `1.5px solid ${DONIFY_ORANGE}` : "1px solid #d1d5db",
            fontSize: "13px",
            minWidth: "170px",
            background: "#fff",
            color: "#1e293b",
            fontWeight: selectedFinancialYear !== "all" ? 600 : 400,
          }}
        >
          <option value="all">All Financial Years</option>
          {financialYearOptions.map((fy) => (
            <option key={fy} value={fy}>
              {fy}
            </option>
          ))}
        </select>

        {/* Dropdown 2: NGO */}
        <select
          value={selectedNgo}
          onChange={(e) => {
            setSelectedNgo(e.target.value);
            setCurrentPage(1);
          }}
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: selectedNgo !== "all" ? `1.5px solid ${DONIFY_ORANGE}` : "1px solid #d1d5db",
            fontSize: "13px",
            minWidth: "200px",
            background: "#fff",
            color: "#1e293b",
            fontWeight: selectedNgo !== "all" ? 600 : 400,
          }}
        >
          <option value="all">All NGOs</option>
          {ngoList.map((n) => (
            <option key={n.NGOID} value={n.NGOID}>
              {n.NGOName}
            </option>
          ))}
        </select>

        {/* Dropdown 3: Category / Cause Type */}
        <select
          value={selectedType}
          onChange={(e) => {
            setSelectedType(e.target.value);
            setCurrentPage(1);
          }}
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: selectedType !== "all" ? `1.5px solid ${DONIFY_ORANGE}` : "1px solid #d1d5db",
            fontSize: "13px",
            minWidth: "180px",
            background: "#fff",
            color: "#1e293b",
            fontWeight: selectedType !== "all" ? 600 : 400,
          }}
        >
          <option value="all">All Categories</option>
          {ngoTypeList.map((t) => (
            <option key={t.NGOTypeID} value={t.NGOTypeID}>
              {t.NGOTypeName}
            </option>
          ))}
        </select>

        {/* Dropdown 4: NGO Fund / Campaign */}
        <select
          value={selectedFund}
          onChange={(e) => {
            setSelectedFund(e.target.value);
            setCurrentPage(1);
          }}
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: selectedFund !== "all" ? `1.5px solid ${DONIFY_ORANGE}` : "1px solid #d1d5db",
            fontSize: "13px",
            minWidth: "220px",
            maxWidth: "320px",
            background: "#fff",
            color: "#1e293b",
            fontWeight: selectedFund !== "all" ? 600 : 400,
          }}
        >
          <option value="all">All Funds / Campaigns</option>
          {fundOptions.map((f) => (
            <option key={f.NGOFundID} value={f.NGOFundID}>
              {f.NGOFundName}
            </option>
          ))}
        </select>

        {/* Reset Filter Button */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            style={{
              padding: "8px 14px",
              borderRadius: "6px",
              border: "1px solid #fecaca",
              background: "#fef2f2",
              color: "#dc2626",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reset Filters ✕
          </button>
        )}

        {/* Tab View Switcher */}
        <div
          style={{
            display: "flex",
            backgroundColor: "#f1f5f9",
            padding: "3px",
            borderRadius: "8px",
            gap: "2px",
            marginLeft: "auto",
          }}
        >
          <button
            type="button"
            onClick={() => { setActiveTab("ngos"); setCurrentPage(1); }}
            style={{
              border: "none",
              background: activeTab === "ngos" ? "#ffffff" : "transparent",
              color: activeTab === "ngos" ? DONIFY_NAVY : "#64748b",
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: activeTab === "ngos" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              whiteSpace: "nowrap",
            }}
          >
            NGO Overview ({filteredNgoList.length})
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab("funds"); setCurrentPage(1); }}
            style={{
              border: "none",
              background: activeTab === "funds" ? "#ffffff" : "transparent",
              color: activeTab === "funds" ? DONIFY_NAVY : "#64748b",
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: activeTab === "funds" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              whiteSpace: "nowrap",
            }}
          >
            NGO Fund Summary ({filteredSummary.length})
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab("transactions"); setCurrentPage(1); }}
            style={{
              border: "none",
              background: activeTab === "transactions" ? "#ffffff" : "transparent",
              color: activeTab === "transactions" ? DONIFY_NAVY : "#64748b",
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: activeTab === "transactions" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              whiteSpace: "nowrap",
            }}
          >
            Transactions ({filteredTransactions.length})
          </button>
        </div>
      </div>

      {/* 3. KPI Summary Metric Cards — always visible */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        {/* Metric 1 */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            padding: "18px 20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            border: "1px solid #e2e8f0",
            borderLeft: `4px solid ${DONIFY_ORANGE}`,
          }}
        >
          <div style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>
            Total Raised (Orders)
          </div>
          <div style={{ fontSize: "22px", fontWeight: 700, color: DONIFY_NAVY, marginTop: "6px" }}>
            ₹{totalRaised.toLocaleString("en-IN")}.00
          </div>
          <div style={{ fontSize: "12px", color: "#16a34a", marginTop: "4px" }}>
            Across {filteredTransactions.length} transaction(s)
          </div>
        </div>

        {/* Metric 2 */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            padding: "18px 20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            border: "1px solid #e2e8f0",
            borderLeft: "4px solid #1c2f63",
          }}
        >
          <div style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>
            Total Target Goal
          </div>
          <div style={{ fontSize: "22px", fontWeight: 700, color: DONIFY_NAVY, marginTop: "6px" }}>
            ₹{totalGoal.toLocaleString("en-IN")}.00
          </div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
            Target for {filteredSummary.length} Fund(s)
          </div>
        </div>

        {/* Metric 3 */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            padding: "18px 20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            border: "1px solid #e2e8f0",
            borderLeft: "4px solid #0ea5e9",
          }}
        >
          <div style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>
            Active Donors
          </div>
          <div style={{ fontSize: "22px", fontWeight: 700, color: DONIFY_NAVY, marginTop: "6px" }}>
            {uniqueDonorsCount}
          </div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
            Unique contributors
          </div>
        </div>

        {/* Metric 4 */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            padding: "18px 20px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
            border: "1px solid #e2e8f0",
            borderLeft: "4px solid #10b981",
          }}
        >
          <div style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>
            Funds / Campaigns
          </div>
          <div style={{ fontSize: "22px", fontWeight: 700, color: DONIFY_NAVY, marginTop: "6px" }}>
            {filteredSummary.length}
          </div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
            {ngoList.length} registered NGO(s)
          </div>
        </div>
      </div>

      {/* 4. Visual Graphs Section — only shown on NGO Overview tab */}
      {activeTab === "ngos" && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
            gap: "20px",
            marginBottom: "24px",
          }}
        >
          {/* Chart 1: Monthly Trend Line Chart */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: DONIFY_NAVY }}>
                Monthly Revenue Trend (₹)
              </h3>
              <span style={{ fontSize: "12px", color: "#64748b" }}>
                {selectedFinancialYear !== "all" ? `FY ${selectedFinancialYear}` : "All FY"}
              </span>
            </div>
            <div style={{ height: "240px", position: "relative" }}>
              <Line
                data={monthlyRevenueChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { display: false },
                    tooltip: {
                      callbacks: {
                        label: (ctx) => `Revenue: ₹${Number(ctx.raw || 0).toLocaleString("en-IN")}`,
                      },
                    },
                  },
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: {
                        callback: (v) => `₹${v}`,
                      },
                      grid: { color: "#f1f5f9" },
                    },
                    x: {
                      grid: { display: false },
                    },
                  },
                }}
              />
            </div>
          </div>

          {/* Chart 2: Target vs Raised Bar Chart */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: DONIFY_NAVY }}>
                Fund Goal vs Raised (₹)
              </h3>
              <span style={{ fontSize: "12px", color: "#64748b" }}>Top Campaigns</span>
            </div>
            <div style={{ height: "240px", position: "relative" }}>
              <Bar
                data={fundsBarChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: "top" },
                    tooltip: {
                      callbacks: {
                        label: (ctx) => `${ctx.dataset.label}: ₹${Number(ctx.raw || 0).toLocaleString("en-IN")}`,
                      },
                    },
                  },
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: {
                        callback: (v) => `₹${v}`,
                      },
                      grid: { color: "#f1f5f9" },
                    },
                    x: {
                      grid: { display: false },
                    },
                  },
                }}
              />
            </div>
          </div>

          {/* Chart 3: NGO Donation Distribution (Pie / Doughnut Chart) */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: DONIFY_NAVY }}>
                NGO Donation Distribution
              </h3>
              <span style={{ fontSize: "12px", color: "#64748b" }}>Share by NGO</span>
            </div>
            <div style={{ height: "240px", position: "relative" }}>
              <Doughnut
                data={ngoPieChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: "bottom",
                      labels: {
                        boxWidth: 12,
                        font: { size: 11 },
                      },
                    },
                    tooltip: {
                      callbacks: {
                        label: (ctx) => {
                          const val = ctx.raw || 0;
                          return ` ${ctx.label}: ₹${Number(val).toLocaleString("en-IN")}`;
                        },
                      },
                    },
                  },
                  cutout: "60%",
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 5. Tabbed Detailed Tables (NGOs, Fund Summary, and Transactions) */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          border: "1px solid #e2e8f0",
          overflow: "hidden",
        }}
      >

        {/* Tab 1: NGO Overview Table */}
        {activeTab === "ngos" && (
          <div style={{ overflowX: "auto" }}>
            {filteredNgoList.length === 0 ? (
              <div style={{ padding: "40px 20px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
                No NGO records found.
              </div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                <thead>
                  <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                    <th style={{ padding: "12px 16px", width: "50px", textAlign: "center" }}>#</th>
                    <th style={{ padding: "12px 16px" }}>NGO Name</th>
                    <th style={{ padding: "12px 16px" }}>Total Donations Received</th>
                    <th style={{ padding: "12px 16px" }}>Active Campaigns / Funds</th>
                    <th style={{ padding: "12px 16px" }}>Total Target Goal</th>
                    <th style={{ padding: "12px 16px", textAlign: "center" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredNgoList.map((ngoItem, idx) => {
                    const fundsForNgo = ngoSummaryTable.filter((f) => f.NGOID === ngoItem.NGOID);
                    const ngoGoalSum = fundsForNgo.reduce(
                      (sum, f) => sum + (Number(f.TotalNGOFundsRaised) || 0),
                      0
                    );
                    const totalDonations = Number(ngoItem.TotalNGODonations || 0);

                    return (
                      <tr key={ngoItem.NGOID} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "12px 16px", textAlign: "center", color: "#94a3b8" }}>
                          {idx + 1}
                        </td>
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: "#1e293b" }}>
                          {ngoItem.NGOName}
                        </td>
                        <td style={{ padding: "12px 16px", fontWeight: 700, color: DONIFY_ORANGE }}>
                          ₹{totalDonations.toLocaleString("en-IN")}.00
                        </td>
                        <td style={{ padding: "12px 16px", color: "#475569" }}>
                          <span
                            style={{
                              padding: "3px 10px",
                              borderRadius: "12px",
                              backgroundColor: "#f1f5f9",
                              fontSize: "12px",
                              fontWeight: 600,
                            }}
                          >
                            {fundsForNgo.length} Fund(s)
                          </span>
                        </td>
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: DONIFY_NAVY }}>
                          ₹{ngoGoalSum.toLocaleString("en-IN")}.00
                        </td>
                        <td style={{ padding: "12px 16px", textAlign: "center" }}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedNgo(String(ngoItem.NGOID));
                              setActiveTab("funds");
                              setCurrentPage(1);
                            }}
                            style={{
                              padding: "5px 12px",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                              background: "#fff",
                              color: DONIFY_NAVY,
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            View Funds
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tab 2: NGO Fund Summary Table */}
        {activeTab === "funds" && (
          <div style={{ overflowX: "auto" }}>
            {filteredSummary.length === 0 ? (
              <div style={{ padding: "40px 20px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
                No NGO fund records found matching selected filters.
              </div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                <thead>
                  <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                    <th style={{ padding: "12px 16px", width: "50px", textAlign: "center" }}>#</th>
                    <th style={{ padding: "12px 16px" }}>NGO Name</th>
                    <th style={{ padding: "12px 16px" }}>Category</th>
                    <th style={{ padding: "12px 16px" }}>Fund / Campaign Name</th>
                    <th style={{ padding: "12px 16px" }}>Target Goal (₹)</th>
                    <th style={{ padding: "12px 16px" }}>Collected (₹)</th>
                    <th style={{ padding: "12px 16px", width: "150px" }}>Progress</th>
                    <th style={{ padding: "12px 16px", textAlign: "center" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSummary.map((item, idx) => {
                    const goal = Number(item.TotalNGOFundsRaised) || 0;
                    const raised = Number(item.TotalNGODonations) || 0;
                    const pct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;
                    return (
                      <tr
                        key={`${item.NGOFundID}-${idx}`}
                        style={{ borderBottom: "1px solid #f1f5f9" }}
                      >
                        <td style={{ padding: "12px 16px", textAlign: "center", color: "#94a3b8" }}>
                          {idx + 1}
                        </td>
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: "#1e293b" }}>
                          {ngoMap.get(Number(item.NGOID)) || `NGO #${item.NGOID}`}
                        </td>
                        <td style={{ padding: "12px 16px", color: "#475569" }}>
                          <span
                            style={{
                              padding: "3px 8px",
                              borderRadius: "4px",
                              backgroundColor: "#f1f5f9",
                              fontSize: "12px",
                              fontWeight: 500,
                            }}
                          >
                            {typeMap.get(Number(item.NGOTypeID)) || "General"}
                          </span>
                        </td>
                        <td style={{ padding: "12px 16px", color: "#1e293b", fontWeight: 500 }}>
                          {item.NGOFundName}
                        </td>
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: DONIFY_NAVY }}>
                          ₹{goal.toLocaleString("en-IN")}
                        </td>
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: DONIFY_ORANGE }}>
                          ₹{raised.toLocaleString("en-IN")}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <div
                              style={{
                                flex: 1,
                                height: "6px",
                                backgroundColor: "#e2e8f0",
                                borderRadius: "3px",
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  width: `${pct}%`,
                                  height: "100%",
                                  backgroundColor: pct >= 100 ? "#16a34a" : DONIFY_ORANGE,
                                }}
                              />
                            </div>
                            <span style={{ fontSize: "11px", fontWeight: 600, color: "#64748b", minWidth: "32px" }}>
                              {pct}%
                            </span>
                          </div>
                        </td>
                        <td style={{ padding: "12px 16px", textAlign: "center" }}>
                          <span
                            style={{
                              padding: "3px 10px",
                              borderRadius: "12px",
                              fontSize: "12px",
                              fontWeight: 600,
                              backgroundColor:
                                item.FundStatus === "Active" || item.FundStatus === "Success"
                                  ? "#dcfce7"
                                  : "#fef3c7",
                              color:
                                item.FundStatus === "Active" || item.FundStatus === "Success"
                                  ? "#15803d"
                                  : "#b45309",
                            }}
                          >
                            {item.FundStatus || "Pending"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tab 3: Donation Transactions Table */}
        {activeTab === "transactions" && (
          <div style={{ marginBottom: "4rem" }}>
            <div style={{ overflowX: "auto" }}>
              {filteredTransactions.length === 0 ? (
                <div style={{ padding: "40px 20px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
                  No donation transactions found matching selected filters.
                </div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                      <th style={{ padding: "12px 16px", width: "50px", textAlign: "center" }}>#</th>
                      <th style={{ padding: "12px 16px" }}>Order No</th>
                      <th style={{ padding: "12px 16px" }}>FY</th>
                      <th style={{ padding: "12px 16px" }}>Order Date</th>
                      <th style={{ padding: "12px 16px" }}>Cause / Fund</th>
                      <th style={{ padding: "12px 16px" }}>Donor Details</th>
                      <th style={{ padding: "12px 16px" }}>Amount</th>
                      <th style={{ padding: "12px 16px" }}>Transaction ID</th>
                      <th style={{ padding: "12px 16px", textAlign: "center" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTransactions.map((tx, idx) => {
                      const globalIdx = (currentPage - 1) * pageSize + idx + 1;
                      return (
                        <tr
                          key={`${tx.TransactionID || tx.OrderInvoiceNo}-${idx}`}
                          style={{ borderBottom: "1px solid #f1f5f9" }}
                        >
                          <td style={{ padding: "12px 16px", textAlign: "center", color: "#94a3b8" }}>
                            {globalIdx}
                          </td>
                          <td style={{ padding: "12px 16px", fontWeight: 600, color: "#1e293b" }}>
                            {tx.OrderInvoiceNo || "-"}
                          </td>
                          <td style={{ padding: "12px 16px", color: "#64748b" }}>
                            {tx.DonarFinancialYear || "-"}
                          </td>
                          <td style={{ padding: "12px 16px", color: "#475569" }}>
                            {tx.OrderDate || "-"}
                          </td>
                          <td style={{ padding: "12px 16px", color: "#1e293b", fontWeight: 500 }}>
                            {tx.CustomerDonateFor || "-"}
                          </td>
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ fontWeight: 600, color: "#1e293b" }}>{tx.CustomerName || "-"}</div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              {tx.CustomerMobileNo} {tx.CustomerEmailID ? `| ${tx.CustomerEmailID}` : ""}
                            </div>
                          </td>
                          <td style={{ padding: "12px 16px", fontWeight: 700, color: "#16a34a" }}>
                            ₹{Number(tx.OrderTotalAmount || 0).toLocaleString("en-IN")}.00
                          </td>
                          <td style={{ padding: "12px 16px", fontFamily: "monospace", fontSize: "12px", color: "#64748b" }}>
                            {tx.TransactionID || "-"}
                          </td>
                          <td style={{ padding: "12px 16px", textAlign: "center" }}>
                            <span
                              style={{
                                padding: "3px 10px",
                                borderRadius: "12px",
                                fontSize: "12px",
                                fontWeight: 600,
                                backgroundColor: tx.TransactionStatus === "Success" ? "#dcfce7" : "#fee2e2",
                                color: tx.TransactionStatus === "Success" ? "#15803d" : "#b91c1c",
                              }}
                            >
                              {tx.TransactionStatus || "Success"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Pagination Controls */}
            {filteredTransactions.length > pageSize && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px 20px",
                  borderTop: "1px solid #e2e8f0",
                  backgroundColor: "#f8fafc",
                  fontSize: "13px",
                  color: "#64748b",
                }}
              >
                <div>
                  Showing {(currentPage - 1) * pageSize + 1} to{" "}
                  {Math.min(currentPage * pageSize, filteredTransactions.length)} of {filteredTransactions.length}{" "}
                  transactions
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "6px",
                      border: "1px solid #d1d5db",
                      background: "#fff",
                      cursor: currentPage === 1 ? "not-allowed" : "pointer",
                      opacity: currentPage === 1 ? 0.5 : 1,
                    }}
                  >
                    Previous
                  </button>
                  <span>
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "6px",
                      border: "1px solid #d1d5db",
                      background: "#fff",
                      cursor: currentPage === totalPages ? "not-allowed" : "pointer",
                      opacity: currentPage === totalPages ? 0.5 : 1,
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
