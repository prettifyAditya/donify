'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from 'next/navigation';
import { useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import toast from "react-hot-toast";
import ExcelJS from 'exceljs';
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { useGetAllLeadListQuery, useUpdateLeadMutation } from "@/store/backendSlice/leadAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import ServiceSkeleton from "@/components/backendcomponents/listskeleton";

const customStyles = {
  header: { style: { minHeight: '56px' } },
  headRow: { style: { borderTopStyle: 'solid', borderTopWidth: '1px', borderTopColor: '#f1f1f1' } },
  rows: { style: { minHeight: '45px', paddingTop: '9px', paddingBottom: '9px' } },
  noData: { style: { padding: '28px', textAlign: 'center' } },
  contextMenu: { style: { display: 'none' } },
};

const ADMIN_COLOR = '#173254';
const ADMIN_COLOR_SOFT = 'rgba(1, 111, 108, 0.15)';

const STATUS_CONFIG = {
  New: '#4338ca',
  Open: '#f97316',
  Close: '#16a34a',
  Fake: '#dc2626',
};

const STATUS_OPTIONS = ['New', 'Open', 'Close', 'Fake'];

const sanitizeCell = (value) => {
  if (!value) return '';
  const stringValue = String(value);
  const dangerousChars = ['=', '+', '-', '@', '\t', '\r', '\n'];
  if (dangerousChars.some(char => stringValue.trim().startsWith(char))) return `'${stringValue}`;
  return stringValue.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, '');
};

const parsePartnerNGOMessage = (message) => {
  const match = String(message || "").match(
    /^NGO Name:\s*(.*?)\r?\nContact Person Name:\s*(.*?)\r?\n\r?\nMessage:\r?\n?([\s\S]*)$/,
  );
  if (!match) return null;
  return {
    ngoName: match[1],
    contactPersonName: match[2],
    message: match[3],
  };
};

export default function ManageLeads() {
  const router = useRouter();
  const [filterText, setFilterText] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [viewModal, setViewModal] = useState(null);
  const [editStatus, setEditStatus] = useState("New");
  const [editFeedback, setEditFeedback] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const adminUserName = useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: 180000, // 3 minutes
    skipPollingIfUnfocused: true,
  },);

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const whereCondition = useMemo(() => {
    const conditions = [];
    if (selectedType) conditions.push(`LeadType='${selectedType}'`);
    if (selectedStatus) conditions.push(`LeadStatus='${selectedStatus}'`);
    if (selectedDate) conditions.push(`CAST(PostedDate AS DATE)='${selectedDate}'`);
    if (filterText) conditions.push(`(LeadFullName LIKE '%${filterText}%' OR LeadEmailID LIKE '%${filterText}%' OR LeadMobileNo LIKE '%${filterText}%' OR LeadFor LIKE '%${filterText}%' OR LeadLocation LIKE '%${filterText}%')`);
    return conditions.length > 0 ? ` AND ${conditions.join(" AND ")}` : "";
  }, [selectedType, selectedStatus, selectedDate, filterText]);

  const { data: leadResponse, isLoading, isFetching, isError, refetch } = useGetAllLeadListQuery({
    pageSize: rowsPerPage,
    pageIndex: currentPage,
    whereCondition: whereCondition,
    updatedBy: ""
  }, { refetchOnMountOrArgChange: true });

  const { data: typesResponse } = useGetAllLeadListQuery({
    pageSize: 1000,
    pageIndex: 1,
    whereCondition: "",
    updatedBy: ""
  }, { refetchOnMountOrArgChange: false });

  const leadTypes = useMemo(() => {
    return Array.from(new Set((typesResponse?.data || []).map(i => i.LeadType)))
      .filter(Boolean)
      .sort();
  }, [typesResponse]);

  const statusCounts = useMemo(() => {
    const rows = typesResponse?.data || [];
    const counts = { total: rows.length, New: 0, Open: 0, Close: 0, Fake: 0 };
    rows.forEach((r) => {
      if (counts[r.LeadStatus] !== undefined) counts[r.LeadStatus] += 1;
    });
    return counts;
  }, [typesResponse]);

  const [updateLead, { isLoading: isUpdating }] = useUpdateLeadMutation();

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading && pagePermission.CanRead !== 1) {
      toast.error("You do not have permission to view this page");
      router.push("/donify-admin/dashboard");
    }
  }, [isPermissionsReady, pagePermission, router]);

  const handleApiAction = useCallback(async (actionPromise, successMsg, cb) => {
    try {
      const res = await actionPromise;
      if (res.success) {
        toast.success(res.message || successMsg);
        cb?.();
        await refetch();
      } else {
        toast.error(res.message || "Operation failed.");
      }
    } catch (error) {
      console.error("Action error:", error);
      toast.error("An unexpected error occurred.");
    }
  }, [refetch]);

  const openViewModal = useCallback((row) => {
    setViewModal(row);
    setEditStatus(row.LeadStatus || "New");
    setEditFeedback("");
  }, []);

  const closeViewModal = useCallback(() => {
    setViewModal(null);
    setEditFeedback("");
  }, []);

  const handleUpdateLead = useCallback(async () => {
    if (!viewModal) return;
    if (!editFeedback.trim()) {
      toast.error("Feedback is required.");
      return;
    }
    await handleApiAction(
      updateLead({
        leadID: viewModal.LeadID,
        leadFeedback: editFeedback,
        leadStatus: editStatus,
        updatedBy: adminUserName,
      }).unwrap(),
      "Lead updated successfully.",
      () => closeViewModal()
    );
  }, [viewModal, editFeedback, editStatus, updateLead, handleApiAction, adminUserName, closeViewModal]);

  const handleExportToExcel = async () => {
    if (tableData.length === 0) return toast.error("No data to export");
    setIsExporting(true);
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Leads');
      worksheet.columns = [
        { header: 'S.No.', key: 'sno', width: 10 },
        { header: 'Name', key: 'name', width: 25 },
        { header: 'Phone', key: 'phone', width: 15 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Type', key: 'type', width: 15 },
        { header: 'Status', key: 'status', width: 12 },
        { header: 'City', key: 'for', width: 20 },
        { header: 'Location', key: 'location', width: 20 },
        { header: 'Date', key: 'date', width: 20 },
      ];
      tableData.forEach((item, i) => {
        worksheet.addRow({
          sno: item.RowNumber || i + 1,
          name: sanitizeCell(item.LeadFullName),
          phone: sanitizeCell(item.LeadMobileNo),
          email: sanitizeCell(item.LeadEmailID),
          type: sanitizeCell(item.LeadType),
          status: sanitizeCell(item.LeadStatus),
          for: sanitizeCell(item.LeadFor),
          location: sanitizeCell(item.LeadLocation),
          date: item.PostedDate,
        });
      });
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leads-${new Date().toISOString().split('T')[0]}.xlsx`;
      a.click();
    } catch (e) { toast.error("Export failed"); }
    setIsExporting(false);
  };

  const columns = useMemo(() => [
    {
      name: "Lead Details",
      selector: (row) => row.LeadFullName,
      sortable: true,
      cell: (row) => (
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div className="user-image-none">{row.RowNumber || row.SerialNo}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontWeight: "600" }}>{row.LeadFullName}</span>
            <small style={{ color: selectedStatus ? "#fff" : "#000" }}>{row.LeadType} - {row.PostedDate}</small>
          </div>
        </div>
      ),
      width: "57%",
    },
    { name: "Phone", selector: (row) => row.LeadMobileNo, width: "130px" },
    { name: "Enquiry Type", selector: (row) => row.LeadType, width: "170px" },
    { name: "Enquiry For", selector: (row) => row.LeadFor || "-", width: "150px" },
    {
      name: "Status",
      cell: (row) => (
        <span style={{
          background: STATUS_CONFIG[row.LeadStatus] || '#6b7280',
          color: '#fff',
          padding: '3px 10px',
          borderRadius: '999px',
          fontSize: '11px',
          fontWeight: 600,
        }}>
          {row.LeadStatus || 'N/A'}
        </span>
      ),
      width: "110px",
    },
    {
      name: "View",
      cell: (row) => (
        <button
          className="submit-btn"
          style={{ background: ADMIN_COLOR, padding: "4px 10px", fontSize: "11px", marginTop: "0" }}
          onClick={() => openViewModal(row)}
        >
          View
        </button>
      ),
      width: "90px"
    },
  ], [openViewModal, selectedStatus, pagePermission]);

  const conditionalRowStyles = useMemo(() => (
    selectedStatus
      ? [{
        when: (row) => row.LeadStatus === selectedStatus,
        style: { backgroundColor: STATUS_CONFIG[selectedStatus], color: '#fff' },
      }]
      : []
  ), [selectedStatus]);

  const subHeaderComponent = useMemo(() => (
    <div className="subheader-container">
      <div className="colA">
        <select
          value={selectedType}
          onChange={(e) => { setSelectedType(e.target.value); setCurrentPage(1); }}
          className="dropdown modal-field"
        >
          <option value="">Select Type</option>
          {leadTypes.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => { setSelectedDate(e.target.value); setCurrentPage(1); }}
          className="searchinput modal-field"
          style={{ width: '150px' }}
          title="Filter by Date"
        />
        <input
          type="text"
          placeholder="Search Leads"
          value={filterText}
          onChange={(e) => { setFilterText(e.target.value); setCurrentPage(1); }}
          className="searchinput modal-field"
        />
      </div>
      <div className="colB">
        <button className="update-display" onClick={handleExportToExcel} disabled={isExporting} style={{ background: '#16a34a' }}>
          {isExporting ? 'Exporting...' : 'Export to Excel'}
        </button>
      </div>
    </div>
  ), [selectedType, selectedDate, filterText, leadTypes, isExporting]);

  const tableData = useMemo(() => {
    if (isError || !leadResponse?.success || !leadResponse?.data) return [];
    return leadResponse.data;
  }, [leadResponse, isError]);

  const statusChips = [
    { label: 'Total Enquiry', value: '', color: '#4c1d95', count: statusCounts.total },
    { label: 'New', value: 'New', color: STATUS_CONFIG.New, count: statusCounts.New },
    { label: 'Open', value: 'Open', color: STATUS_CONFIG.Open, count: statusCounts.Open },
    { label: 'Close', value: 'Close', color: STATUS_CONFIG.Close, count: statusCounts.Close },
    { label: 'Fake', value: 'Fake', color: STATUS_CONFIG.Fake, count: statusCounts.Fake },
  ];

  return (
    <main style={{ padding: "24px" }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px" }}>
        <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
          Manage Leads
        </h1>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
          {statusChips.map((chip) => {
            const isActive = selectedStatus === chip.value;
            return (
              <button
                key={chip.label}
                onClick={() => { setSelectedStatus(chip.value); setCurrentPage(1); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: chip.color,
                  color: '#fff',
                  border: isActive ? '2px solid #0f172a' : '2px solid transparent',
                  borderRadius: '8px',
                  padding: '8px 14px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  opacity: isActive || !selectedStatus ? 1 : 0.65,
                }}
              >
                {chip.label}
                <span style={{
                  background: 'rgba(255,255,255,0.25)',
                  borderRadius: '999px',
                  padding: '2px 8px',
                  fontSize: '12px',
                }}>
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        <DataTable
          columns={columns}
          data={tableData}
          striped
          pagination
          paginationServer
          paginationTotalRows={leadResponse?.data?.[0]?.totalAllData || leadResponse?.data?.[0]?.RecordCount || 0}
          highlightOnHover
          subHeader
          subHeaderComponent={subHeaderComponent}
          paginationRowsPerPageOptions={[10, 25, 50, 100, 500, 1000, 5000, 7000, 10000, 15000, 20000]}
          paginationPerPage={rowsPerPage}
          onChangeRowsPerPage={(n) => { setRowsPerPage(n); setCurrentPage(1); }}
          onChangePage={(p) => setCurrentPage(p)}
          progressPending={isLoading || isFetching}
          progressComponent={<div>{[...Array(5)].map((_, i) => <ServiceSkeleton key={i} />)}</div>}
          customStyles={customStyles}
          conditionalRowStyles={conditionalRowStyles}
          noDataComponent={
            <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
              {!isLoading && !isFetching && (isError ? "No record found" : (leadResponse?.message || "No record found"))}
            </div>
          }
        />

        {viewModal && (
          <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
            {(() => {
              const statusColor = STATUS_CONFIG[viewModal.LeadStatus] || '#6b7280';
              const ngoDetails = viewModal.LeadType === "Partner NGO Support"
                ? parsePartnerNGOMessage(viewModal.LeadMessage)
                : null;
              return (
                <div style={{ backgroundColor: "#fff", borderRadius: "16px", width: "90%", maxWidth: "500px", boxShadow: "0 20px 40px rgba(0,0,0,0.15)", maxHeight: "90vh", overflowY: "auto", padding: "24px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                    <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "600", color: ADMIN_COLOR }}>Enquiry Details</h3>
                    <span style={{ background: statusColor, color: "#fff", padding: "3px 12px", borderRadius: "999px", fontSize: "11px", fontWeight: 600 }}>
                      {viewModal.LeadStatus || "N/A"}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px" }}>
                    {ngoDetails && (
                      <>
                        <p style={{ margin: 0 }}><strong>NGO Name:</strong> {ngoDetails.ngoName || "N/A"}</p>
                        <p style={{ margin: 0 }}><strong>Contact Person Name:</strong> {ngoDetails.contactPersonName || viewModal.LeadFullName || "N/A"}</p>
                      </>
                    )}
                    {!ngoDetails && <p style={{ margin: 0 }}><strong>Name:</strong> {viewModal.LeadFullName}</p>}
                    <p style={{ margin: 0 }}><strong>Email:</strong> {viewModal.LeadEmailID}</p>
                    <p style={{ margin: 0 }}><strong>Phone:</strong> {viewModal.LeadMobileNo}</p>
                    <p style={{ margin: 0 }}><strong>Type:</strong> <span style={{ background: "#E0F2F2", color: ADMIN_COLOR, padding: "2px 8px", borderRadius: "4px", fontSize: "11px" }}>{viewModal.LeadType || "N/A"}</span></p>
                    <p style={{ margin: 0 }}><strong>City:</strong> {viewModal.LeadFor || "N/A"}</p>
                    <p style={{ margin: 0 }}><strong>Location:</strong> {viewModal.LeadLocation || "N/A"}</p>
                    <p style={{ margin: 0 }}><strong>Date:</strong> {viewModal.PostedDate ? new Date(viewModal.PostedDate).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "N/A"}</p>
                    <p style={{ margin: 0 }}><strong>Page URL:</strong> <a href={viewModal.PageUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#F48120", wordBreak: "break-all" }}>{viewModal.PageUrl || "N/A"}</a></p>
                  </div>

                  <div style={{ marginTop: "16px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px" }}>
                    <div style={{ fontWeight: 600, fontSize: "12px", color: "#475569", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.03em" }}>Message</div>
                    <div style={{ fontSize: "13px", color: "#1e293b", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{ngoDetails?.message || viewModal.LeadMessage || "N/A"}</div>
                  </div>

                  {viewModal.LeadFeedback && (
                    <div style={{ marginTop: "12px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px", width: "100%", boxSizing: "border-box" }}>
                      <div style={{ fontWeight: 600, fontSize: "12px", color: "#475569", marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.03em" }}>History</div>
                      <div
                        className="lead-history-content"
                        style={{ fontSize: "13px", color: "#475569", lineHeight: 1.6, width: "100%" }}
                        dangerouslySetInnerHTML={{ __html: viewModal.LeadFeedback }}
                      />
                    </div>
                  )}

                  <div style={{ marginTop: "16px", borderTop: "1px solid #e2e8f0", paddingTop: "16px" }}>
                    <label style={{ display: "block", fontWeight: 600, fontSize: "12px", marginBottom: "6px", color: "#334155" }}>Status</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="modal-field"
                      style={{ width: "100%", padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13px", background: "#fff" }}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>

                    <label style={{ display: "block", fontWeight: 600, fontSize: "12px", margin: "14px 0 6px", color: "#334155" }}>
                      Feedback <span style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <textarea
                      value={editFeedback}
                      onChange={(e) => setEditFeedback(e.target.value)}
                      rows={3}
                      required
                      placeholder="Add a note about this update..."
                      className="modal-field"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: editFeedback.trim() ? "1px solid #cbd5e1" : "1px solid #fca5a5",
                        fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
                        fontSize: "13px",
                        resize: "vertical",
                      }}
                    />
                  </div>

                  <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
                    <button
                      onClick={handleUpdateLead}
                      disabled={isUpdating || !editFeedback.trim()}
                      style={{ flex: 1, padding: "10px", background: ADMIN_COLOR, color: "#fff", border: "none", borderRadius: "10px", fontWeight: "500", cursor: "pointer", opacity: (isUpdating || !editFeedback.trim()) ? 0.5 : 1 }}
                    >
                      {isUpdating ? "Saving..." : "Save"}
                    </button>
                    <button
                      onClick={closeViewModal}
                      style={{ flex: 1, padding: "10px", background: "#e2e8f0", color: "#334155", border: "none", borderRadius: "10px", fontWeight: "500", cursor: "pointer" }}
                    >
                      Close
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        <style jsx global>{`
          .modal-field:focus {
            outline: none;
            border-color: ${ADMIN_COLOR} !important;
            box-shadow: 0 0 0 3px ${ADMIN_COLOR_SOFT};
          }
          .lead-history-content {
            display: flex;
            flex-direction: column;
            gap: 10px;
          }
          .lead-history-content p,
          .lead-history-content div {
            width: 100%;
            box-sizing: border-box;
            border-bottom: 1px dashed #e2e8f0;
            padding-bottom: 8px;
            margin: 0;
          }
        `}</style>
      </div>
    </main>
  );
}