'use client';

export const dynamic = 'force-dynamic';

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import moment from "moment";
import ExcelJS from "exceljs";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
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

import {
  useGetAdminDashboardQuery,
  useGetMonthWiseReportQuery,
} from "@/store/backendSlice/reportSummaryAPISlice";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";

ChartJS.register(
  CategoryScale,
  LinearScale,
  RadialLinearScale,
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
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedNgo, setSelectedNgo] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedFund, setSelectedFund] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // View States
  const [activeTab, setActiveTab] = useState("overview"); // overview, ngosummary, table
  const [selectedItem, setSelectedItem] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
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
    data: dashData,
    isLoading: dashLoading,
    refetch: refetchDashboard,
  } = useGetAdminDashboardQuery();

  const {
    data: chartData,
    isLoading: chartLoading,
    refetch: refetchMonthly,
  } = useGetMonthWiseReportQuery();

  // Raw API Datasets
  const rawDonations = useMemo(() => dashData?.recentDonates || [], [dashData]);
  const rawNgos = useMemo(() => dashData?.upCommingDonation || [], [dashData]);
  const rawNgoTypes = useMemo(() => dashData?.recentMonthlyDonate || [], [dashData]);
  const rawFunds = useMemo(() => dashData?.overDueDonation || [], [dashData]);

  // Dropdown 1: Distinct NGOs List (combining View_NGOData & UpdatedBy)
  const ngoOptions = useMemo(() => {
    const map = new Map();
    rawNgos.forEach((ngo) => {
      if (ngo.NGOName) {
        map.set(ngo.NGOName.trim(), { id: ngo.NGOID, name: ngo.NGOName.trim() });
      }
    });
    rawDonations.forEach((item) => {
      if (item.UpdatedBy && !map.has(item.UpdatedBy.trim())) {
        map.set(item.UpdatedBy.trim(), { id: item.UpdatedBy.trim(), name: item.UpdatedBy.trim() });
      }
    });
    return Array.from(map.values());
  }, [rawNgos, rawDonations]);

  // Dropdown 2: Distinct Types List (combining Mst_NGOTypeData & CustomerDonateType)
  const typeOptions = useMemo(() => {
    const set = new Set();
    rawDonations.forEach((item) => {
      if (item.CustomerDonateType) set.add(item.CustomerDonateType.trim());
    });
    rawNgoTypes.forEach((t) => {
      if (t.NGOTypeName) set.add(t.NGOTypeName.trim());
    });
    return Array.from(set);
  }, [rawDonations, rawNgoTypes]);

  // Dropdown 3: Distinct Fund Names (combining View_NGOFundData & CustomerDonateFor)
  const fundOptions = useMemo(() => {
    const set = new Set();
    rawFunds.forEach((f) => {
      if (f.NGOFundName) set.add(f.NGOFundName.trim());
    });
    rawDonations.forEach((item) => {
      if (item.CustomerDonateFor) set.add(item.CustomerDonateFor.trim());
    });
    return Array.from(set);
  }, [rawFunds, rawDonations]);

  // Filtered Donations - Reacts to ALL filters
  const filteredDonations = useMemo(() => {
    return rawDonations.filter((item) => {
      // 1. Search Query
      const matchSearch =
        !searchTerm ||
        (item.CustomerName && item.CustomerName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.CustomerDonateFor &&
          item.CustomerDonateFor.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.CustomerEmailID &&
          item.CustomerEmailID.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.CustomerMobileNo &&
          item.CustomerMobileNo.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.TransactionID &&
          item.TransactionID.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.OrderNo && String(item.OrderNo).includes(searchTerm)) ||
        (item.UpdatedBy && item.UpdatedBy.toLowerCase().includes(searchTerm.toLowerCase()));

      // 2. NGO Filter
      const matchNgo =
        selectedNgo === "all" ||
        (item.UpdatedBy && item.UpdatedBy.trim().toLowerCase() === selectedNgo.toLowerCase()) ||
        (item.CustomerName && item.CustomerName.trim().toLowerCase() === selectedNgo.toLowerCase());

      // 3. Type Filter
      const matchType =
        selectedType === "all" ||
        (item.CustomerDonateType &&
          item.CustomerDonateType.trim().toLowerCase() === selectedType.toLowerCase());

      // 4. Fund Name Filter
      const matchFund =
        selectedFund === "all" ||
        (item.CustomerDonateFor &&
          item.CustomerDonateFor.trim().toLowerCase() === selectedFund.toLowerCase());

      // 5. Status Filter
      const matchStatus =
        selectedStatus === "all" ||
        (item.TransactionStatus &&
          item.TransactionStatus.trim().toLowerCase() === selectedStatus.toLowerCase());

      return matchSearch && matchNgo && matchType && matchFund && matchStatus;
    });
  }, [rawDonations, searchTerm, selectedNgo, selectedType, selectedFund, selectedStatus]);

  // Aggregated NGO & Cause Statistics (computed strictly from filteredDonations)
  const ngoSummaryList = useMemo(() => {
    const group = {};
    filteredDonations.forEach((item) => {
      const key = item.CustomerDonateFor ? item.CustomerDonateFor.trim() : "General Fund";
      if (!group[key]) {
        group[key] = {
          causeName: key,
          ngoFundId: item.NGOFundID || "N/A",
          type: item.CustomerDonateType || "Fund",
          updatedBy: item.UpdatedBy || "Donify Foundation",
          totalAmount: 0,
          totalDonors: 0,
          successCount: 0,
          lastOrderDate: item.OrderDate || "",
          donations: [],
        };
      }
      const amt = Number(item.OrderTotalAmount) || 0;
      group[key].totalAmount += amt;
      group[key].totalDonors += 1;
      if (item.TransactionStatus?.toLowerCase() === "success") {
        group[key].successCount += 1;
      }
      group[key].donations.push(item);
    });

    return Object.values(group).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [filteredDonations]);

  // KPI Metrics (strictly computed from filteredDonations)
  const metrics = useMemo(() => {
    const totalAmount = filteredDonations.reduce(
      (sum, item) => sum + (Number(item.OrderTotalAmount) || 0),
      0
    );
    const totalCount = filteredDonations.length;
    const avgDonation = totalCount > 0 ? Math.round(totalAmount / totalCount) : 0;
    const successCount = filteredDonations.filter(
      (d) => d.TransactionStatus?.toLowerCase() === "success"
    ).length;
    const successRate = totalCount > 0 ? ((successCount / totalCount) * 100).toFixed(1) : "0";
    const totalNGOs = ngoSummaryList.length;
    const topNGO = ngoSummaryList[0] || null;

    return {
      totalAmount,
      totalCount,
      avgDonation,
      successRate,
      totalNGOs,
      topNGO,
    };
  }, [filteredDonations, ngoSummaryList]);

  // Chart 1: Top NGOs/Causes by Total Amount Raised (Horizontal Bar)
  const topNgosBarChartData = useMemo(() => {
    const topList = ngoSummaryList.slice(0, 7);
    const labels = topList.map((item) =>
      item.causeName.length > 28 ? item.causeName.substring(0, 26) + "..." : item.causeName
    );
    const amounts = topList.map((item) => item.totalAmount);

    return {
      labels: labels.length > 0 ? labels : ["No data matching filter"],
      datasets: [
        {
          label: "Total Raised (₹)",
          data: amounts.length > 0 ? amounts : [0],
          backgroundColor: topList.length > 0 ? topList.map((_, i) => PALETTE[i % PALETTE.length]) : ["#cbd5e1"],
          borderColor: topList.length > 0 ? topList.map((_, i) => PALETTE[i % PALETTE.length]) : ["#94a3b8"],
          borderRadius: 6,
          borderWidth: 1,
          barPercentage: 0.65,
        },
      ],
    };
  }, [ngoSummaryList]);

  // Chart 2: Donation Channels / Types Breakdown (Doughnut)
  const typeDonutChartData = useMemo(() => {
    const typeMap = {};
    filteredDonations.forEach((item) => {
      const type = item.CustomerDonateType || "Fund";
      typeMap[type] = (typeMap[type] || 0) + (Number(item.OrderTotalAmount) || 0);
    });
    const labels = Object.keys(typeMap);
    const data = Object.values(typeMap);

    return {
      labels: labels.length > 0 ? labels : ["No Data"],
      datasets: [
        {
          data: data.length > 0 ? data : [1],
          backgroundColor:
            data.length > 0
              ? [DONIFY_ORANGE, DONIFY_NAVY, "#0ea5e9", "#10b981", "#8b5cf6"]
              : ["#e2e8f0"],
          hoverOffset: 6,
          borderWidth: 2,
          borderColor: "#fff",
        },
      ],
    };
  }, [filteredDonations]);

  // Chart 3: Payment Health / Transaction Status (Pie)
  const statusPieChartData = useMemo(() => {
    const statusMap = { Success: 0, Pending: 0, Failed: 0 };
    filteredDonations.forEach((item) => {
      const status = item.TransactionStatus || "Success";
      if (status.toLowerCase() === "success") statusMap.Success += 1;
      else if (status.toLowerCase() === "pending") statusMap.Pending += 1;
      else statusMap.Failed += 1;
    });

    const hasData = filteredDonations.length > 0;

    return {
      labels: ["Success", "Pending", "Failed"],
      datasets: [
        {
          data: hasData
            ? [statusMap.Success, statusMap.Pending, statusMap.Failed]
            : [0, 0, 0],
          backgroundColor: ["#10b981", "#f59e0b", "#ef4444"],
          borderWidth: 2,
          borderColor: "#fff",
        },
      ],
    };
  }, [filteredDonations]);

  // Chart 4: Month-Wise Dynamic Trend Chart (Line)
  const monthlyTrendData = useMemo(() => {
    const isFiltered =
      selectedNgo !== "all" ||
      selectedType !== "all" ||
      selectedFund !== "all" ||
      selectedStatus !== "all" ||
      searchTerm.trim() !== "";

    let currentYearMonthly = Array(12).fill(0);

    if (isFiltered) {
      // Aggregate months directly from filtered donations
      filteredDonations.forEach((item) => {
        if (item.OrderDate) {
          const parsed = moment(item.OrderDate, ["DD MMM YYYY hh:mm A", "DD MMM YYYY", "YYYY-MM-DD"]);
          if (parsed.isValid()) {
            const m = parsed.month(); // 0 to 11
            currentYearMonthly[m] += Number(item.OrderTotalAmount) || 0;
          }
        }
      });
    } else {
      currentYearMonthly = chartData?.currentYearArray || Array(12).fill(0);
    }

    return {
      labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      datasets: [
        {
          label: "Current Year (₹)",
          data: currentYearMonthly,
          borderColor: DONIFY_ORANGE,
          backgroundColor: "rgba(249, 115, 22, 0.12)",
          tension: 0.4,
          fill: true,
          borderWidth: 2.5,
          pointRadius: 3,
          pointBackgroundColor: DONIFY_ORANGE,
        },
        {
          label: "Previous Year (₹)",
          data: chartData?.previousYearArray || Array(12).fill(0),
          borderColor: DONIFY_NAVY,
          backgroundColor: "rgba(28, 47, 99, 0.05)",
          tension: 0.4,
          fill: true,
          borderWidth: 2,
          pointRadius: 2,
          pointBackgroundColor: DONIFY_NAVY,
        },
      ],
    };
  }, [chartData, filteredDonations, selectedNgo, selectedType, selectedFund, selectedStatus, searchTerm]);

  // Pagination for Detailed Donations Table
  const totalPages = Math.ceil(filteredDonations.length / pageSize) || 1;
  const paginatedDonations = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDonations.slice(start, start + pageSize);
  }, [filteredDonations, currentPage, pageSize]);

  // Reset pagination on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedNgo, selectedType, selectedFund, selectedStatus]);

  // Reset All Filters
  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedNgo("all");
    setSelectedType("all");
    setSelectedFund("all");
    setSelectedStatus("all");
    toast.success("Filters reset to default");
  };

  // Export to Excel Function
  const handleExportToExcel = async () => {
    if (filteredDonations.length === 0) {
      toast.error("No data available to export");
      return;
    }

    setIsExporting(true);
    const toastId = toast.loading("Generating NGO Report Excel file...");

    try {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "Donify Admin";
      workbook.created = new Date();

      // Sheet 1: NGO Summary
      const summarySheet = workbook.addWorksheet("NGO Summary");
      summarySheet.columns = [
        { header: "NGO / Cause Name", key: "causeName", width: 45 },
        { header: "Type", key: "type", width: 18 },
        { header: "Total Raised (₹)", key: "totalAmount", width: 22 },
        { header: "Total Donors", key: "totalDonors", width: 16 },
        { header: "Average Ticket (₹)", key: "avgAmount", width: 20 },
        { header: "Success Rate (%)", key: "successRate", width: 18 },
        { header: "Updated By", key: "updatedBy", width: 25 },
        { header: "Last Recorded Date", key: "lastOrderDate", width: 24 },
      ];

      summarySheet.getRow(1).eachCell((cell) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF1C2F63" },
        };
        cell.font = { color: { argb: "FFFFFFFF" }, bold: true, size: 11 };
        cell.alignment = { vertical: "middle", horizontal: "center" };
      });
      summarySheet.getRow(1).height = 28;

      ngoSummaryList.forEach((row) => {
        const avg = row.totalDonors > 0 ? Math.round(row.totalAmount / row.totalDonors) : 0;
        const rate =
          row.totalDonors > 0 ? ((row.successCount / row.totalDonors) * 100).toFixed(1) : "100";
        summarySheet.addRow({
          causeName: sanitizeCell(row.causeName),
          type: sanitizeCell(row.type),
          totalAmount: row.totalAmount,
          totalDonors: row.totalDonors,
          avgAmount: avg,
          successRate: rate + "%",
          updatedBy: sanitizeCell(row.updatedBy),
          lastOrderDate: sanitizeCell(row.lastOrderDate),
        });
      });

      // Sheet 2: All Donations Drilldown
      const detailSheet = workbook.addWorksheet("Donation Transactions");
      detailSheet.columns = [
        { header: "Order No", key: "orderNo", width: 14 },
        { header: "NGO / Cause", key: "cause", width: 40 },
        { header: "Type", key: "type", width: 16 },
        { header: "Donor Name", key: "name", width: 25 },
        { header: "Donor Mobile", key: "mobile", width: 18 },
        { header: "Donor Email", key: "email", width: 28 },
        { header: "Amount (₹)", key: "amount", width: 18 },
        { header: "Transaction ID", key: "txnId", width: 30 },
        { header: "Status", key: "status", width: 16 },
        { header: "Order Date", key: "orderDate", width: 24 },
        { header: "Updated By", key: "updatedBy", width: 24 },
      ];

      detailSheet.getRow(1).eachCell((cell) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF97316" },
        };
        cell.font = { color: { argb: "FFFFFFFF" }, bold: true, size: 11 };
        cell.alignment = { vertical: "middle", horizontal: "center" };
      });
      detailSheet.getRow(1).height = 28;

      filteredDonations.forEach((item) => {
        detailSheet.addRow({
          orderNo: sanitizeCell(item.OrderNo),
          cause: sanitizeCell(item.CustomerDonateFor),
          type: sanitizeCell(item.CustomerDonateType),
          name: sanitizeCell(item.CustomerName),
          mobile: sanitizeCell(item.CustomerMobileNo),
          email: sanitizeCell(item.CustomerEmailID),
          amount: Number(item.OrderTotalAmount) || 0,
          txnId: sanitizeCell(item.TransactionID),
          status: sanitizeCell(item.TransactionStatus),
          orderDate: sanitizeCell(item.OrderDate),
          updatedBy: sanitizeCell(item.UpdatedBy),
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `Donify_NGO_Wise_Report_${moment().format("YYYY-MM-DD_HHmm")}.xlsx`;
      anchor.click();
      window.URL.revokeObjectURL(url);

      toast.success("Excel exported successfully!", { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate Excel file", { id: toastId });
    } finally {
      setIsExporting(false);
    }
  };

  const handleRefresh = () => {
    refetchDashboard();
    refetchMonthly();
    toast.success("Data refreshed!");
  };

  if (dashLoading || chartLoading) {
    return (
      <div
        style={{
          minHeight: "75vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "14px",
        }}
      >
        <div
          style={{
            width: "48px",
            height: "48px",
            border: "4px solid #f97316",
            borderRadius: "50%",
            borderTopColor: "transparent",
            animation: "spin 0.9s linear infinite",
          }}
        />
        <p style={{ color: "#64748B", fontSize: "14px", fontWeight: "500" }}>
          Loading NGO-Wise Report & Visualizations...
        </p>
        <style jsx global>{`
          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </div>
    );
  }

  const hasActiveFilters =
    searchTerm !== "" ||
    selectedNgo !== "all" ||
    selectedType !== "all" ||
    selectedFund !== "all" ||
    selectedStatus !== "all";

  return (
    <main
      style={{
        padding: "16px 20px",
        fontFamily: "'Outfit', sans-serif",
        backgroundColor: "#f8fafc",
        minHeight: "100vh",
      }}
    >
      {/* 1. Header Banner */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "14px",
          padding: "20px 24px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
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
          <h1
            style={{
              margin: 0,
              fontSize: "24px",
              fontWeight: 700,
              color: DONIFY_NAVY,
              letterSpacing: "-0.5px",
            }}
          >
            Donify Report
          </h1>
          <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
            Comprehensive breakdown of cause contributions, top fundraisers, transaction health, and channel analytics.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <button
            onClick={handleRefresh}
            title="Refresh latest data"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 16px",
              backgroundColor: "#f1f5f9",
              color: "#334155",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#e2e8f0")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#f1f5f9")}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
            </svg>
            Refresh
          </button>

          <button
            onClick={handleExportToExcel}
            disabled={isExporting}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "9px 18px",
              backgroundColor: "#10b981",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: isExporting ? "not-allowed" : "pointer",
              boxShadow: "0 2px 6px rgba(16, 185, 129, 0.3)",
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) => !isExporting && (e.currentTarget.style.backgroundColor = "#059669")}
            onMouseLeave={(e) => !isExporting && (e.currentTarget.style.backgroundColor = "#10b981")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            {isExporting ? "Exporting..." : "Export Excel Report"}
          </button>
        </div>
      </div>

      {/* 2. Top Interactive Filter Bar (Directly below header) */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "14px",
          padding: "16px 20px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          border: "1px solid #e2e8f0",
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: "20px",
        }}
      >
        {/* Search Input */}
        <div style={{ flex: "1 1 220px", position: "relative" }}>
          <input
            type="text"
            placeholder="Search by Donor, Order#, Txn, NGO..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: "100%",
              padding: "9px 12px 9px 36px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
              outline: "none",
              color: "#1e293b",
            }}
          />
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ position: "absolute", left: "11px", top: "11px" }}
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>

        {/* 1st Dropdown: NGO */}
        <select
          value={selectedNgo}
          onChange={(e) => setSelectedNgo(e.target.value)}
          style={{
            padding: "9px 12px",
            borderRadius: "8px",
            border: selectedNgo !== "all" ? `1.5px solid ${DONIFY_ORANGE}` : "1px solid #cbd5e1",
            fontSize: "13px",
            color: selectedNgo !== "all" ? DONIFY_NAVY : "#334155",
            fontWeight: selectedNgo !== "all" ? "600" : "400",
            outline: "none",
            backgroundColor: "#fff",
            flex: "1 1 180px",
          }}
        >
          <option value="all">All NGOs ({ngoOptions.length})</option>
          {ngoOptions.map((ngo, idx) => (
            <option key={idx} value={ngo.name}>
              {ngo.name}
            </option>
          ))}
        </select>

        {/* 2nd Dropdown: Type */}
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          style={{
            padding: "9px 12px",
            borderRadius: "8px",
            border: selectedType !== "all" ? `1.5px solid ${DONIFY_ORANGE}` : "1px solid #cbd5e1",
            fontSize: "13px",
            color: selectedType !== "all" ? DONIFY_NAVY : "#334155",
            fontWeight: selectedType !== "all" ? "600" : "400",
            outline: "none",
            backgroundColor: "#fff",
            flex: "0 1 140px",
          }}
        >
          <option value="all">All Types</option>
          {typeOptions.map((type, idx) => (
            <option key={idx} value={type}>
              {type}
            </option>
          ))}
        </select>

        {/* 3rd Dropdown: Fund Name */}
        <select
          value={selectedFund}
          onChange={(e) => setSelectedFund(e.target.value)}
          style={{
            padding: "9px 12px",
            borderRadius: "8px",
            border: selectedFund !== "all" ? `1.5px solid ${DONIFY_ORANGE}` : "1px solid #cbd5e1",
            fontSize: "13px",
            color: selectedFund !== "all" ? DONIFY_NAVY : "#334155",
            fontWeight: selectedFund !== "all" ? "600" : "400",
            outline: "none",
            backgroundColor: "#fff",
            flex: "1 1 200px",
          }}
        >
          <option value="all">All Funds / Causes ({fundOptions.length})</option>
          {fundOptions.map((fund, idx) => (
            <option key={idx} value={fund}>
              {fund}
            </option>
          ))}
        </select>

        {/* 4th Dropdown: Status */}
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          style={{
            padding: "9px 12px",
            borderRadius: "8px",
            border: selectedStatus !== "all" ? `1.5px solid ${DONIFY_ORANGE}` : "1px solid #cbd5e1",
            fontSize: "13px",
            color: selectedStatus !== "all" ? DONIFY_NAVY : "#334155",
            fontWeight: selectedStatus !== "all" ? "600" : "400",
            outline: "none",
            backgroundColor: "#fff",
            flex: "0 1 130px",
          }}
        >
          <option value="all">All Status</option>
          <option value="Success">Success</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
        </select>

        {/* Reset Filter Button */}
        {hasActiveFilters && (
          <button
            onClick={handleResetFilters}
            style={{
              padding: "9px 14px",
              borderRadius: "8px",
              border: "1px solid #fecaca",
              backgroundColor: "#fef2f2",
              color: "#dc2626",
              fontSize: "12px",
              fontWeight: "600",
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
            onClick={() => setActiveTab("overview")}
            style={{
              border: "none",
              background: activeTab === "overview" ? "#ffffff" : "transparent",
              color: activeTab === "overview" ? DONIFY_NAVY : "#64748b",
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: activeTab === "overview" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
            }}
          >
            Analytics & Charts
          </button>
          <button
            onClick={() => setActiveTab("ngosummary")}
            style={{
              border: "none",
              background: activeTab === "ngosummary" ? "#ffffff" : "transparent",
              color: activeTab === "ngosummary" ? DONIFY_NAVY : "#64748b",
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: activeTab === "ngosummary" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
            }}
          >
            NGO Summary Table
          </button>
          <button
            onClick={() => setActiveTab("table")}
            style={{
              border: "none",
              background: activeTab === "table" ? "#ffffff" : "transparent",
              color: activeTab === "table" ? DONIFY_NAVY : "#64748b",
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: activeTab === "table" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
            }}
          >
            Transactions ({filteredDonations.length})
          </button>
        </div>
      </div>

      {/* 3. KPI Stats Grid (Dynamic based on active filters) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        {/* Card 1 */}
        <div
          style={{
            backgroundColor: "#fff",
            borderRadius: "12px",
            padding: "16px 18px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            borderTop: `4px solid ${DONIFY_ORANGE}`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase" }}>
              Total Raised
            </span>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "#FFF3E0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: DONIFY_ORANGE,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
          </div>
          <div style={{ fontSize: "22px", fontWeight: "700", color: "#1E293B" }}>
            ₹{metrics.totalAmount.toLocaleString()}
          </div>
          <span style={{ fontSize: "11px", color: "#10b981", fontWeight: "600" }}>
            {hasActiveFilters ? "Filtered Total" : "Across all causes & funds"}
          </span>
        </div>

        {/* Card 2 */}
        <div
          style={{
            backgroundColor: "#fff",
            borderRadius: "12px",
            padding: "16px 18px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            borderTop: `4px solid ${DONIFY_NAVY}`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase" }}>
              Active Causes / NGOs
            </span>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "#E8ECF7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: DONIFY_NAVY,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
          </div>
          <div style={{ fontSize: "22px", fontWeight: "700", color: "#1E293B" }}>
            {metrics.totalNGOs}
          </div>
          <span style={{ fontSize: "11px", color: "#64748B", fontWeight: "500" }}>
            Causes matched
          </span>
        </div>

        {/* Card 3 */}
        <div
          style={{
            backgroundColor: "#fff",
            borderRadius: "12px",
            padding: "16px 18px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            borderTop: `4px solid #0ea5e9`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase" }}>
              Total Donations
            </span>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "#e0f2fe",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#0284c7",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </div>
          </div>
          <div style={{ fontSize: "22px", fontWeight: "700", color: "#1E293B" }}>
            {metrics.totalCount}
          </div>
          <span style={{ fontSize: "11px", color: "#64748B", fontWeight: "500" }}>
            Transactions matched
          </span>
        </div>

        {/* Card 4 */}
        <div
          style={{
            backgroundColor: "#fff",
            borderRadius: "12px",
            padding: "16px 18px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            borderTop: `4px solid #10b981`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase" }}>
              Average Ticket
            </span>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "#d1fae5",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#059669",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
          </div>
          <div style={{ fontSize: "22px", fontWeight: "700", color: "#1E293B" }}>
            ₹{metrics.avgDonation.toLocaleString()}
          </div>
          <span style={{ fontSize: "11px", color: "#10b981", fontWeight: "600" }}>
            Per transaction average
          </span>
        </div>

        {/* Card 5 */}
        <div
          style={{
            backgroundColor: "#fff",
            borderRadius: "12px",
            padding: "16px 18px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            borderTop: `4px solid #8b5cf6`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase" }}>
              Success Rate
            </span>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "#ede9fe",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#7c3aed",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
          </div>
          <div style={{ fontSize: "22px", fontWeight: "700", color: "#1E293B" }}>
            {metrics.successRate}%
          </div>
          <span style={{ fontSize: "11px", color: "#64748B", fontWeight: "500" }}>
            Payment conversion rate
          </span>
        </div>

        {/* Card 6 */}
        <div
          style={{
            backgroundColor: "#fff",
            borderRadius: "12px",
            padding: "16px 18px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            borderTop: `4px solid #f59e0b`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "600", color: "#64748B", textTransform: "uppercase" }}>
              Top NGO / Fund
            </span>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "#fef3c7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#d97706",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </div>
          </div>
          <div
            style={{
              fontSize: "14px",
              fontWeight: "700",
              color: "#1E293B",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title={metrics.topNGO?.causeName || "N/A"}
          >
            {metrics.topNGO ? metrics.topNGO.causeName : "N/A"}
          </div>
          <span style={{ fontSize: "11px", color: DONIFY_ORANGE, fontWeight: "700" }}>
            ₹{metrics.topNGO ? metrics.topNGO.totalAmount.toLocaleString() : "0"} raised
          </span>
        </div>
      </div>

      {/* 4. TAB 1: Graphs & Visualizations (Dynamic based on active filters) */}
      {activeTab === "overview" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", marginBottom: "4rem" }}>
          {/* Row 1: Top NGOs Bar Chart & Donation Type Doughnut */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
              gap: "20px",
            }}
          >
            {/* Chart 1: Top NGOs Horizontal Bar */}
            <div
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "14px",
                padding: "20px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: DONIFY_NAVY, height: "36px" }}>
                    Top NGOs / Causes by Collection
                  </h3>
                  <p style={{ margin: "0px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                    Total donation volume raised per cause
                  </p>
                </div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "600",
                    color: DONIFY_ORANGE,
                    backgroundColor: "#FFF3E0",
                    padding: "3px 8px",
                    borderRadius: "4px",
                  }}
                >
                  {ngoSummaryList.length > 0 ? `Top ${Math.min(7, ngoSummaryList.length)} Causes` : "No Data"}
                </span>
              </div>
              <div style={{ height: "300px", position: "relative" }}>
                <Bar
                  data={topNgosBarChartData}
                  options={{
                    indexAxis: "y",
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: false },
                      tooltip: {
                        callbacks: {
                          label: (context) => ` Raised: ₹${context.raw?.toLocaleString()}`,
                        },
                      },
                    },
                    scales: {
                      x: {
                        grid: { borderDash: [4, 4] },
                        ticks: {
                          callback: (value) => `₹${value.toLocaleString()}`,
                          font: { size: 11 },
                        },
                      },
                      y: {
                        grid: { display: false },
                        ticks: { font: { size: 11, weight: "500" } },
                      },
                    },
                  }}
                />
              </div>
            </div>

            {/* Chart 2: Donation Type Doughnut */}
            <div
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "14px",
                padding: "20px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: DONIFY_NAVY, height: "36px" }}>
                    Donation Channels Breakdown
                  </h3>
                  <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                    Share across Fund, Campaign & Programs
                  </p>
                </div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "600",
                    color: DONIFY_NAVY,
                    backgroundColor: "#E8ECF7",
                    padding: "3px 8px",
                    borderRadius: "4px",
                  }}
                >
                  Volume Share
                </span>
              </div>
              <div style={{ height: "300px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Doughnut
                  data={typeDonutChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "68%",
                    plugins: {
                      legend: {
                        position: "bottom",
                        labels: { boxWidth: 12, padding: 14, font: { size: 11 } },
                      },
                      tooltip: {
                        callbacks: {
                          label: (context) => ` ₹${context.raw?.toLocaleString()}`,
                        },
                      },
                    },
                  }}
                />
              </div>
            </div>
          </div>

          {/* Row 2: Monthly Trends & Status Distribution */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "20px",
            }}
          >
            {/* Chart 3: Annual Month-wise Trend Line */}
            <div
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "14px",
                padding: "20px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
                gridColumn: "span 2",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: DONIFY_NAVY, height: "36px" }}>
                    Annual NGO Donation Trajectory
                  </h3>
                  <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                    Month-over-month comparison (Current Year vs Previous Year)
                  </p>
                </div>
                <div style={{ fontSize: "16px", fontWeight: "700", color: DONIFY_ORANGE }}>
                  ₹{metrics.totalAmount.toLocaleString()}
                </div>
              </div>
              <div style={{ height: "280px" }}>
                <Line
                  data={monthlyTrendData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: "top",
                        align: "end",
                        labels: { boxWidth: 10, font: { size: 11 } },
                      },
                      tooltip: {
                        callbacks: {
                          label: (context) => ` ${context.dataset.label}: ₹${context.raw?.toLocaleString()}`,
                        },
                      },
                    },
                    scales: {
                      x: { grid: { display: false } },
                      y: {
                        grid: { borderDash: [4, 4] },
                        ticks: {
                          callback: (value) => `₹${value.toLocaleString()}`,
                          font: { size: 11 },
                        },
                      },
                    },
                  }}
                />
              </div>
            </div>

            {/* Chart 4: Transaction Status Pie */}
            <div
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "14px",
                padding: "20px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: DONIFY_NAVY, height: "36px" }}>
                    Payment Health
                  </h3>
                  <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                    Success vs Pending vs Failed
                  </p>
                </div>
              </div>
              <div style={{ height: "280px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Pie
                  data={statusPieChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: "bottom",
                        labels: { boxWidth: 12, padding: 12, font: { size: 11 } },
                      },
                      tooltip: {
                        callbacks: {
                          label: (context) => ` ${context.label}: ${context.raw} donations`,
                        },
                      },
                    },
                  }}
                />
              </div>
            </div>
          </div>

          {/* Quick Top Cause Leaderboard Cards */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              padding: "20px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: DONIFY_NAVY }}>
                NGO & Cause Leadership Leaderboard
              </h3>
              <button
                onClick={() => setActiveTab("ngosummary")}
                style={{
                  border: "none",
                  backgroundColor: "transparent",
                  color: DONIFY_ORANGE,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                View Full Summary Table →
              </button>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "14px",
              }}
            >
              {ngoSummaryList.length === 0 && (
                <div style={{ color: "#94a3b8", fontSize: "13px", padding: "20px 0" }}>
                  No causes match your current filter criteria.
                </div>
              )}
              {ngoSummaryList.slice(0, 4).map((item, idx) => {
                const percentShare =
                  metrics.totalAmount > 0
                    ? ((item.totalAmount / metrics.totalAmount) * 100).toFixed(1)
                    : 0;
                return (
                  <div
                    key={idx}
                    style={{
                      padding: "14px 16px",
                      borderRadius: "10px",
                      backgroundColor: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: "700",
                          backgroundColor: idx === 0 ? "#FFF3E0" : "#E8ECF7",
                          color: idx === 0 ? DONIFY_ORANGE : DONIFY_NAVY,
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        RANK #{idx + 1}
                      </span>
                      <span style={{ fontSize: "11px", fontWeight: "700", color: "#10b981" }}>
                        {percentShare}% share
                      </span>
                    </div>
                    <h4
                      style={{
                        margin: 0,
                        fontSize: "14px",
                        fontWeight: "600",
                        color: "#1E293B",
                        lineHeight: "1.3",
                      }}
                    >
                      {item.causeName}
                    </h4>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "12px", color: "#64748B" }}>
                        {item.totalDonors} Donors
                      </span>
                      <span style={{ fontSize: "15px", fontWeight: "700", color: DONIFY_NAVY }}>
                        ₹{item.totalAmount.toLocaleString()}
                      </span>
                    </div>
                    <div
                      style={{
                        width: "100%",
                        height: "6px",
                        backgroundColor: "#e2e8f0",
                        borderRadius: "3px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min(100, Math.max(5, percentShare))}%`,
                          height: "100%",
                          backgroundColor: PALETTE[idx % PALETTE.length],
                          borderRadius: "3px",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 5. TAB 2: NGO Summary Table (Dynamic based on active filters) */}
      {activeTab === "ngosummary" && (
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "14px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
            overflow: "hidden",
            marginBottom: "4rem",
          }}
        >
          <div
            style={{
              padding: "16px 20px",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: DONIFY_NAVY }}>
                NGO-Wise Aggregated Summary
              </h3>
              <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                Total funds, donor counts, average tickets, and success rates grouped by cause
              </p>
            </div>
            <div style={{ fontSize: "13px", fontWeight: "600", color: DONIFY_ORANGE }}>
              {ngoSummaryList.length} Causes Listed
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ backgroundColor: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                  <th style={{ padding: "12px 16px", textAlign: "left", color: "#475569", fontWeight: "600" }}>
                    NGO / Cause Name
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "left", color: "#475569", fontWeight: "600" }}>
                    Type
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "right", color: "#475569", fontWeight: "600" }}>
                    Total Donors
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "right", color: "#475569", fontWeight: "600" }}>
                    Total Raised (₹)
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "right", color: "#475569", fontWeight: "600" }}>
                    Avg Ticket
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "center", color: "#475569", fontWeight: "600" }}>
                    Success Rate
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "left", color: "#475569", fontWeight: "600" }}>
                    Updated By
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "center", color: "#475569", fontWeight: "600" }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {ngoSummaryList.length === 0 && (
                  <tr>
                    <td colSpan="8" style={{ padding: "40px", textAlign: "center", color: "#94a3b8" }}>
                      No NGO cause data found matching active filters.
                    </td>
                  </tr>
                )}
                {ngoSummaryList.map((row, idx) => {
                  const avg = row.totalDonors > 0 ? Math.round(row.totalAmount / row.totalDonors) : 0;
                  const rate =
                    row.totalDonors > 0
                      ? ((row.successCount / row.totalDonors) * 100).toFixed(1)
                      : "100";

                  return (
                    <tr
                      key={idx}
                      style={{
                        borderBottom: "1px solid #f1f5f9",
                        transition: "background-color 0.15s",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#fafafa")}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                    >
                      <td style={{ padding: "12px 16px", color: "#1E293B", fontWeight: "600" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span
                            style={{
                              width: "22px",
                              height: "22px",
                              borderRadius: "50%",
                              backgroundColor: idx < 3 ? "#FFF3E0" : "#F1F5F9",
                              color: idx < 3 ? DONIFY_ORANGE : "#64748B",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "11px",
                              fontWeight: "700",
                            }}
                          >
                            {idx + 1}
                          </span>
                          <span>{row.causeName}</span>
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            backgroundColor: "#E8ECF7",
                            color: DONIFY_NAVY,
                            padding: "3px 8px",
                            borderRadius: "4px",
                            fontWeight: "600",
                          }}
                        >
                          {row.type}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: "600" }}>
                        {row.totalDonors}
                      </td>
                      <td
                        style={{
                          padding: "12px 16px",
                          textAlign: "right",
                          fontWeight: "700",
                          color: DONIFY_ORANGE,
                        }}
                      >
                        ₹{row.totalAmount.toLocaleString()}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", color: "#475569" }}>
                        ₹{avg.toLocaleString()}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: "600",
                            color: Number(rate) >= 90 ? "#10b981" : "#f59e0b",
                          }}
                        >
                          {rate}%
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", color: "#64748B", fontSize: "12px" }}>
                        {row.updatedBy}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        <button
                          onClick={() => {
                            setSelectedFund(row.causeName);
                            setActiveTab("table");
                          }}
                          style={{
                            border: "none",
                            backgroundColor: DONIFY_NAVY,
                            color: "#ffffff",
                            padding: "5px 12px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: "600",
                            cursor: "pointer",
                          }}
                        >
                          Filter Transactions
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. TAB 3: All Transactions Drilldown (Dynamic based on active filters) */}
      {activeTab === "table" && (
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "14px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
            overflow: "hidden",
            marginBottom: "4rem",
          }}
        >
          <div
            style={{
              padding: "16px 20px",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: DONIFY_NAVY }}>
                NGO Donation Transactions ({filteredDonations.length})
              </h3>
              <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                Complete individual donation logs with receipt views
              </p>
            </div>

            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                style={{
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#FFF3E0",
                  color: DONIFY_ORANGE,
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Clear All Filters ✕
              </button>
            )}
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ backgroundColor: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                  <th style={{ padding: "12px 16px", textAlign: "left", color: "#475569", fontWeight: "600" }}>
                    Order #
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "left", color: "#475569", fontWeight: "600" }}>
                    NGO / Cause
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "left", color: "#475569", fontWeight: "600" }}>
                    Donor Details
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "left", color: "#475569", fontWeight: "600" }}>
                    Type
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "right", color: "#475569", fontWeight: "600" }}>
                    Amount (₹)
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "center", color: "#475569", fontWeight: "600" }}>
                    Status
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "left", color: "#475569", fontWeight: "600" }}>
                    Date
                  </th>
                  <th style={{ padding: "12px 16px", textAlign: "center", color: "#475569", fontWeight: "600" }}>
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedDonations.length === 0 && (
                  <tr>
                    <td colSpan="8" style={{ padding: "40px", textAlign: "center", color: "#94a3b8" }}>
                      No donation transactions match your filters.
                    </td>
                  </tr>
                )}
                {paginatedDonations.map((item, idx) => {
                  const isSuccess = item.TransactionStatus?.toLowerCase() === "success";
                  const isPending = item.TransactionStatus?.toLowerCase() === "pending";

                  return (
                    <tr
                      key={idx}
                      style={{
                        borderBottom: "1px solid #f1f5f9",
                        transition: "background-color 0.15s",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#fafafa")}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                    >
                      <td style={{ padding: "12px 16px", fontWeight: "700", color: DONIFY_NAVY }}>
                        #{item.OrderNo}
                      </td>
                      <td style={{ padding: "12px 16px", maxWidth: "260px" }}>
                        <div
                          style={{
                            fontWeight: "600",
                            color: "#1E293B",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                          title={item.CustomerDonateFor}
                        >
                          {item.CustomerDonateFor || "N/A"}
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748B" }}>
                          Txn: {item.TransactionID || "N/A"}
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontWeight: "600", color: "#1E293B" }}>
                          {item.CustomerName || "Anonymous Donor"}
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748B" }}>
                          {item.CustomerEmailID || item.CustomerMobileNo || "No contact info"}
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            backgroundColor: "#FFF3E0",
                            color: DONIFY_ORANGE,
                            padding: "3px 8px",
                            borderRadius: "4px",
                            fontWeight: "600",
                          }}
                        >
                          {item.CustomerDonateType || "Fund"}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "12px 16px",
                          textAlign: "right",
                          fontWeight: "700",
                          color: "#1E293B",
                          fontSize: "14px",
                        }}
                      >
                        ₹{(Number(item.OrderTotalAmount) || 0).toLocaleString()}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            padding: "3px 10px",
                            borderRadius: "12px",
                            fontWeight: "600",
                            backgroundColor: isSuccess ? "#d1fae5" : isPending ? "#fef3c7" : "#fee2e2",
                            color: isSuccess ? "#065f46" : isPending ? "#92400e" : "#991b1b",
                          }}
                        >
                          {item.TransactionStatus || "Success"}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: "12px", color: "#64748B" }}>
                        {item.OrderDate || "N/A"}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        <button
                          onClick={() => {
                            setSelectedItem(item);
                            setIsModalOpen(true);
                          }}
                          style={{
                            border: "none",
                            backgroundColor: DONIFY_NAVY,
                            color: "#ffffff",
                            padding: "5px 12px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: "600",
                            cursor: "pointer",
                          }}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div
            style={{
              padding: "14px 20px",
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div style={{ fontSize: "12px", color: "#64748B" }}>
              Showing {(currentPage - 1) * pageSize + 1} to{" "}
              {Math.min(currentPage * pageSize, filteredDonations.length)} of{" "}
              {filteredDonations.length} records
            </div>

            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                style={{
                  border: "1px solid #cbd5e1",
                  backgroundColor: currentPage === 1 ? "#f8fafc" : "#ffffff",
                  color: currentPage === 1 ? "#94a3b8" : "#334155",
                  padding: "5px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: currentPage === 1 ? "not-allowed" : "pointer",
                }}
              >
                Previous
              </button>
              <span style={{ fontSize: "12px", color: "#475569", fontWeight: "600", margin: "0 6px" }}>
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                style={{
                  border: "1px solid #cbd5e1",
                  backgroundColor: currentPage === totalPages ? "#f8fafc" : "#ffffff",
                  color: currentPage === totalPages ? "#94a3b8" : "#334155",
                  padding: "5px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: currentPage === totalPages ? "not-allowed" : "pointer",
                }}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Transaction Details Modal */}
      {isModalOpen && selectedItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
            backdropFilter: "blur(4px)",
          }}
          onClick={() => {
            setIsModalOpen(false);
            setSelectedItem(null);
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "16px",
              padding: "24px",
              width: "100%",
              maxWidth: "500px",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              border: "1px solid #e2e8f0",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "12px",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700", color: DONIFY_NAVY }}>
                  Donation Receipt Details
                </h3>
                <span style={{ fontSize: "12px", color: DONIFY_ORANGE, fontWeight: "600" }}>
                  Order #{selectedItem.OrderNo}
                </span>
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setSelectedItem(null);
                }}
                style={{
                  border: "none",
                  backgroundColor: "#f1f5f9",
                  borderRadius: "50%",
                  width: "30px",
                  height: "30px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "#64748b",
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f8fafc", paddingBottom: "6px" }}>
                <span style={{ color: "#64748B" }}>NGO / Cause:</span>
                <span style={{ fontWeight: "600", color: "#1E293B", textAlign: "right", maxWidth: "60%" }}>
                  {selectedItem.CustomerDonateFor}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f8fafc", paddingBottom: "6px" }}>
                <span style={{ color: "#64748B" }}>Donation Type:</span>
                <span style={{ fontWeight: "600", color: DONIFY_ORANGE }}>
                  {selectedItem.CustomerDonateType || "Fund"}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f8fafc", paddingBottom: "6px" }}>
                <span style={{ color: "#64748B" }}>Amount:</span>
                <span style={{ fontWeight: "700", fontSize: "16px", color: DONIFY_NAVY }}>
                  ₹{(Number(selectedItem.OrderTotalAmount) || 0).toLocaleString()}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f8fafc", paddingBottom: "6px" }}>
                <span style={{ color: "#64748B" }}>Donor Name:</span>
                <span style={{ fontWeight: "600", color: "#1E293B" }}>
                  {selectedItem.CustomerName || "Anonymous"}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f8fafc", paddingBottom: "6px" }}>
                <span style={{ color: "#64748B" }}>Email:</span>
                <span style={{ fontWeight: "500", color: "#1E293B" }}>
                  {selectedItem.CustomerEmailID || "N/A"}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f8fafc", paddingBottom: "6px" }}>
                <span style={{ color: "#64748B" }}>Mobile:</span>
                <span style={{ fontWeight: "500", color: "#1E293B" }}>
                  {selectedItem.CustomerMobileNo || "N/A"}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f8fafc", paddingBottom: "6px" }}>
                <span style={{ color: "#64748B" }}>Transaction ID:</span>
                <span style={{ fontWeight: "500", color: "#475569", fontFamily: "monospace" }}>
                  {selectedItem.TransactionID || "N/A"}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f8fafc", paddingBottom: "6px" }}>
                <span style={{ color: "#64748B" }}>Status:</span>
                <span
                  style={{
                    fontWeight: "600",
                    color:
                      selectedItem.TransactionStatus?.toLowerCase() === "success"
                        ? "#10b981"
                        : "#f59e0b",
                  }}
                >
                  {selectedItem.TransactionStatus || "Success"}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f8fafc", paddingBottom: "6px" }}>
                <span style={{ color: "#64748B" }}>Date & Time:</span>
                <span style={{ fontWeight: "500", color: "#1E293B" }}>
                  {selectedItem.OrderDate || "N/A"}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748B" }}>Updated By:</span>
                <span style={{ fontWeight: "500", color: "#1E293B" }}>
                  {selectedItem.UpdatedBy || "Donify Foundation"}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setIsModalOpen(false);
                setSelectedItem(null);
              }}
              style={{
                marginTop: "24px",
                width: "100%",
                padding: "10px",
                backgroundColor: DONIFY_NAVY,
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                fontWeight: "600",
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
