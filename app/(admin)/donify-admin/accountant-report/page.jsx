'use client';

export const dynamic = 'force-dynamic';

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import moment from "moment";
import ExcelJS from "exceljs";

import { useGetNGOWiseReportQuery } from "@/store/backendSlice/reportSummaryAPISlice";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";

const DONIFY_NAVY = "#1c2f63";
const DONIFY_ORANGE = "#f97316";

const sanitizeCell = (value) => {
  if (!value && value !== 0) return "";
  const stringValue = String(value);
  const dangerousChars = ["=", "+", "-", "@", "\t", "\r", "\n"];
  if (dangerousChars.some((char) => stringValue.trim().startsWith(char))) {
    return `'${stringValue}`;
  }
  return stringValue.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, "");
};

export default function AccountantReport() {
  const router = useRouter();

  const [selectedFinancialYear, setSelectedFinancialYear] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: 180000,
    skipPollingIfUnfocused: true,
  });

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

  const ngoFundTransactions = useMemo(() => reportData?.ngoFundTransactions || [], [reportData]);
  const financialYearList = useMemo(() => reportData?.financialYear || [], [reportData]);

  const financialYearOptions = useMemo(() => {
    const set = new Set();
    financialYearList.forEach((fy) => { if (fy.DonarFinancialYear) set.add(fy.DonarFinancialYear); });
    ngoFundTransactions.forEach((tx) => { if (tx.DonarFinancialYear) set.add(tx.DonarFinancialYear); });
    return Array.from(set).sort().reverse();
  }, [financialYearList, ngoFundTransactions]);

  // Auto-select most recent FY
  useEffect(() => {
    if (financialYearOptions.length > 0 && (selectedFinancialYear === "" || selectedFinancialYear === "all")) {
      setSelectedFinancialYear(financialYearOptions[0]);
    }
  }, [financialYearOptions]);

  const filteredTransactions = useMemo(() => {
    if (selectedFinancialYear === "all" || !selectedFinancialYear) return ngoFundTransactions;
    return ngoFundTransactions.filter((tx) => tx.DonarFinancialYear === selectedFinancialYear);
  }, [ngoFundTransactions, selectedFinancialYear]);

  const totalRaised = useMemo(() =>
    filteredTransactions.reduce((sum, tx) => sum + (Number(tx.OrderTotalAmount) || 0), 0),
    [filteredTransactions]
  );

  const successCount = useMemo(() =>
    filteredTransactions.filter((tx) => tx.TransactionStatus === "Success").length,
    [filteredTransactions]
  );

  const avgTicket = useMemo(() =>
    filteredTransactions.length > 0 ? Math.round(totalRaised / filteredTransactions.length) : 0,
    [totalRaised, filteredTransactions]
  );

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, currentPage, pageSize]);

  const handleRefresh = () => { refetchReport(); toast.success("Data refreshed!"); };

  const handleExportToExcel = async () => {
    if (filteredTransactions.length === 0) return toast.error("No data to export.");
    setIsExporting(true);
    const toastId = toast.loading("Generating Excel...");
    try {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "Donify Admin";
      workbook.created = new Date();
      const sheet = workbook.addWorksheet("Transactions");
      sheet.columns = [
        { header: "S.No", key: "sno", width: 8 },
        { header: "Order No", key: "orderNo", width: 22 },
        { header: "Order Date", key: "orderDate", width: 26 },
        { header: "Amount (INR)", key: "amount", width: 18 },
        { header: "Transaction ID", key: "txnId", width: 30 },
        { header: "Status", key: "status", width: 14 },
      ];
      sheet.getRow(1).eachCell((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1C2F63" } };
        cell.font = { color: { argb: "FFFFFFFF" }, bold: true };
        cell.alignment = { vertical: "middle", horizontal: "center" };
      });
      sheet.getRow(1).height = 26;
      filteredTransactions.forEach((tx, idx) => {
        sheet.addRow({
          sno: idx + 1,
          orderNo: sanitizeCell(tx.OrderInvoiceNo),
          orderDate: sanitizeCell(tx.OrderDate),
          amount: Number(tx.OrderTotalAmount) || 0,
          txnId: sanitizeCell(tx.TransactionID),
          status: sanitizeCell(tx.TransactionStatus),
        });
      });
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Donify_Accountant_Report_${selectedFinancialYear || "All"}_${moment().format("YYYY-MM-DD")}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success("Excel exported!", { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error("Export failed.", { id: toastId });
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading || isFetching) {
    return (
      <main style={{ padding: "30px", background: "#f8fafc", minHeight: "100vh" }}>
        <div style={{ backgroundColor: "#fff", borderRadius: "10px", padding: "60px 20px", textAlign: "center", color: "#64748b" }}>
          <div style={{ width: "42px", height: "42px", border: `4px solid ${DONIFY_ORANGE}`, borderTopColor: "transparent", borderRadius: "50%", margin: "0 auto 16px", animation: "spin 0.8s linear infinite" }} />
          <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          <div style={{ fontSize: "15px", fontWeight: 600, color: "#1e293b" }}>Loading Accountant Report...</div>
          <div style={{ fontSize: "13px", marginTop: "4px" }}>Fetching transaction records</div>
        </div>
      </main>
    );
  }

  return (
    <main style={{ padding: "20px 24px", fontFamily: "'Outfit', sans-serif", backgroundColor: "#f8fafc", minHeight: "100vh" }}>

      {/* 1. Header */}
      <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", padding: "20px 24px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px", marginBottom: "16px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, color: DONIFY_NAVY }}>Accountant Report</h1>
          <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>Financial year-wise transaction records — Order No, Date, Amount & Transaction ID.</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <button type="button" onClick={handleRefresh} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 16px", backgroundColor: "#f1f5f9", color: "#334155", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" /></svg>
            Refresh
          </button>
          <button type="button" onClick={handleExportToExcel} disabled={isExporting} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 18px", backgroundColor: "#16a34a", color: "#ffffff", border: "none", borderRadius: "6px", fontSize: "13px", fontWeight: 600, cursor: isExporting ? "not-allowed" : "pointer" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
            {isExporting ? "Exporting..." : "Export Excel"}
          </button>
        </div>
      </div>

      {/* 2. Financial Year Filter */}
      <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", padding: "14px 20px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #e2e8f0", display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap", marginBottom: "20px" }}>
        <label style={{ fontSize: "13px", fontWeight: 600, color: "#475569" }}>Financial Year:</label>
        <select
          value={selectedFinancialYear}
          onChange={(e) => { setSelectedFinancialYear(e.target.value); setCurrentPage(1); }}
          style={{ padding: "8px 14px", borderRadius: "6px", border: selectedFinancialYear && selectedFinancialYear !== "all" ? `1.5px solid ${DONIFY_ORANGE}` : "1px solid #d1d5db", fontSize: "13px", minWidth: "180px", background: "#fff", color: "#1e293b", fontWeight: selectedFinancialYear && selectedFinancialYear !== "all" ? 600 : 400 }}
        >
          <option value="all">All Financial Years</option>
          {financialYearOptions.map((fy) => (<option key={fy} value={fy}>{fy}</option>))}
        </select>
        <div style={{ marginLeft: "auto", fontSize: "13px", color: "#64748b" }}>
          Showing <strong style={{ color: DONIFY_NAVY }}>{filteredTransactions.length}</strong> transaction(s)
          {selectedFinancialYear && selectedFinancialYear !== "all" && (
            <span style={{ marginLeft: "6px", color: DONIFY_ORANGE, fontWeight: 600 }}>— FY {selectedFinancialYear}</span>
          )}
        </div>
      </div>

      {/* 3. KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "20px" }}>
        <div style={{ backgroundColor: "#fff", borderRadius: "12px", padding: "18px 20px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #e2e8f0", borderLeft: `4px solid ${DONIFY_ORANGE}` }}>
          <div style={{ fontSize: "11px", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>Total Raised</div>
          <div style={{ fontSize: "22px", fontWeight: 700, color: DONIFY_NAVY, marginTop: "6px" }}>&#8377;{totalRaised.toLocaleString("en-IN")}.00</div>
          <div style={{ fontSize: "12px", color: "#16a34a", marginTop: "4px" }}>{filteredTransactions.length} transaction(s)</div>
        </div>
        <div style={{ backgroundColor: "#fff", borderRadius: "12px", padding: "18px 20px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #e2e8f0", borderLeft: "4px solid #10b981" }}>
          <div style={{ fontSize: "11px", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>Successful</div>
          <div style={{ fontSize: "22px", fontWeight: 700, color: DONIFY_NAVY, marginTop: "6px" }}>{successCount}</div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>{filteredTransactions.length > 0 ? ((successCount / filteredTransactions.length) * 100).toFixed(1) : "0"}% success rate</div>
        </div>
        <div style={{ backgroundColor: "#fff", borderRadius: "12px", padding: "18px 20px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #e2e8f0", borderLeft: "4px solid #0ea5e9" }}>
          <div style={{ fontSize: "11px", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>Avg. Ticket Size</div>
          <div style={{ fontSize: "22px", fontWeight: 700, color: DONIFY_NAVY, marginTop: "6px" }}>&#8377;{avgTicket.toLocaleString("en-IN")}</div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>Per transaction avg.</div>
        </div>
        <div style={{ backgroundColor: "#fff", borderRadius: "12px", padding: "18px 20px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #e2e8f0", borderLeft: "4px solid #8b5cf6" }}>
          <div style={{ fontSize: "11px", fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>Financial Year</div>
          <div style={{ fontSize: "20px", fontWeight: 700, color: DONIFY_NAVY, marginTop: "6px" }}>{selectedFinancialYear && selectedFinancialYear !== "all" ? selectedFinancialYear : "All Years"}</div>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>Selected period</div>
        </div>
      </div>

      {/* 4. Transactions Table */}
      <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #e2e8f0", overflow: "hidden", marginBottom: "4rem" }}>
        {/* Table Header */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "#f8fafc" }}>
          <div>
            <span style={{ fontSize: "14px", fontWeight: 700, color: DONIFY_NAVY }}>Donation Transactions</span>
            <span style={{ marginLeft: "10px", backgroundColor: DONIFY_ORANGE, color: "#fff", borderRadius: "12px", padding: "2px 10px", fontSize: "12px", fontWeight: 700 }}>
              {filteredTransactions.length}
            </span>
          </div>
          {filteredTransactions.length > pageSize && (
            <div style={{ fontSize: "12px", color: "#64748b" }}>Page {currentPage} of {totalPages}</div>
          )}
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          {filteredTransactions.length === 0 ? (
            <div style={{ padding: "60px 20px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
              <div style={{ fontSize: "32px", marginBottom: "12px" }}>📋</div>
              No transactions found{selectedFinancialYear && selectedFinancialYear !== "all" && <span> for FY {selectedFinancialYear}</span>}
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
              <thead>
                <tr style={{ backgroundColor: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569" }}>
                  <th style={{ padding: "12px 16px", width: "52px", textAlign: "center", fontWeight: 600 }}>#</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>Order No</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>Order Date</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>Amount (&#8377;)</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>Transaction ID</th>
                  <th style={{ padding: "12px 16px", textAlign: "center", fontWeight: 600 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {paginatedTransactions.map((tx, idx) => {
                  const globalIdx = (currentPage - 1) * pageSize + idx + 1;
                  const isSuccess = tx.TransactionStatus === "Success";
                  return (
                    <tr
                      key={`${tx.TransactionID || tx.OrderInvoiceNo}-${idx}`}
                      style={{ borderBottom: "1px solid #f1f5f9", transition: "background 0.15s" }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#fafafa")}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                    >
                      <td style={{ padding: "13px 16px", textAlign: "center", color: "#94a3b8", fontSize: "12px" }}>{globalIdx}</td>
                      <td style={{ padding: "13px 16px", fontWeight: 700, color: DONIFY_NAVY }}>{tx.OrderInvoiceNo || "-"}</td>
                      <td style={{ padding: "13px 16px", color: "#475569" }}>{tx.OrderDate || "-"}</td>
                      <td style={{ padding: "13px 16px", fontWeight: 700, color: "#16a34a", fontSize: "14px" }}>&#8377;{Number(tx.OrderTotalAmount || 0).toLocaleString("en-IN")}.00</td>
                      <td style={{ padding: "13px 16px", fontFamily: "monospace", fontSize: "12px", color: "#64748b" }}>{tx.TransactionID || "-"}</td>
                      <td style={{ padding: "13px 16px", textAlign: "center" }}>
                        <span style={{ padding: "3px 12px", borderRadius: "12px", fontSize: "12px", fontWeight: 600, backgroundColor: isSuccess ? "#dcfce7" : "#fee2e2", color: isSuccess ? "#15803d" : "#b91c1c" }}>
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

        {/* Pagination */}
        {filteredTransactions.length > pageSize && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderTop: "1px solid #e2e8f0", backgroundColor: "#f8fafc", fontSize: "13px", color: "#64748b" }}>
            <div>Showing {(currentPage - 1) * pageSize + 1}&#8211;{Math.min(currentPage * pageSize, filteredTransactions.length)} of {filteredTransactions.length}</div>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button type="button" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} style={{ padding: "6px 14px", borderRadius: "6px", border: "1px solid #d1d5db", background: "#fff", cursor: currentPage === 1 ? "not-allowed" : "pointer", opacity: currentPage === 1 ? 0.5 : 1, fontWeight: 600, fontSize: "13px" }}>
                &#8592; Prev
              </button>
              <span style={{ fontWeight: 600, color: DONIFY_NAVY }}>{currentPage} / {totalPages}</span>
              <button type="button" onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} style={{ padding: "6px 14px", borderRadius: "6px", border: "1px solid #d1d5db", background: "#fff", cursor: currentPage === totalPages ? "not-allowed" : "pointer", opacity: currentPage === totalPages ? 0.5 : 1, fontWeight: 600, fontSize: "13px" }}>
                Next &#8594;
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
