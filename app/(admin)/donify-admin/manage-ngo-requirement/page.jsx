'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from 'next/navigation';
import { useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import toast from "react-hot-toast";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import {
    useGetAllRequirementListQuery,
    useGetAllRequirementFilterQuery,
    useUpdateRequirementStatusMutation,
    useUpdateRequirementMutation,
} from "@/store/backendSlice/requirementAPISlice";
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

// ActiveStatus: 0 = Open, 1 = Close
const STATUS_CONFIG = {
    0: { label: 'Open', color: '#f97316' },
    1: { label: 'Close', color: '#16a34a' },
};

export default function ManageRequirement() {
    const router = useRouter();
    const [filterText, setFilterText] = useState("");
    const [selectedCustomer, setSelectedCustomer] = useState("");
    const [selectedDate, setSelectedDate] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(25);
    const [viewModal, setViewModal] = useState(null);
    const [replyModal, setReplyModal] = useState(null);
    const [editFeedback, setEditFeedback] = useState("");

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
        if (selectedCustomer) conditions.push(`CustomerID=${selectedCustomer}`);
        if (selectedStatus !== "") conditions.push(`ActiveStatus=${selectedStatus}`);
        if (selectedDate) conditions.push(`CAST(PostedDate AS DATE)='${selectedDate}'`);
        if (filterText) conditions.push(`(RequirementName LIKE '%${filterText}%' OR RequirementMessage LIKE '%${filterText}%' OR CustomerName LIKE '%${filterText}%')`);
        return conditions.length > 0 ? ` AND ${conditions.join(" AND ")}` : "";
    }, [selectedCustomer, selectedStatus, selectedDate, filterText]);

    const { data: requirementResponse, isLoading, isFetching, isError, refetch } = useGetAllRequirementListQuery({
        pageSize: rowsPerPage,
        pageIndex: currentPage,
        whereCondition: whereCondition,
        updatedBy: ""
    }, { refetchOnMountOrArgChange: true });

    const { data: allResponse } = useGetAllRequirementListQuery({
        pageSize: 1000,
        pageIndex: 1,
        whereCondition: "",
        updatedBy: ""
    }, { refetchOnMountOrArgChange: false });

    const { data: filterResponse } = useGetAllRequirementFilterQuery();

    const customerOptions = useMemo(() => {
        return (filterResponse?.data || []).filter((c) => c.CustomerName);
    }, [filterResponse]);

    const statusCounts = useMemo(() => {
        const rows = allResponse?.data || [];
        const counts = { total: rows.length, 0: 0, 1: 0 };
        rows.forEach((r) => {
            if (counts[r.ActiveStatus] !== undefined) counts[r.ActiveStatus] += 1;
        });
        return counts;
    }, [allResponse]);

    const [updateRequirementStatus, { isLoading: isStatusUpdating }] = useUpdateRequirementStatusMutation();
    const [updateRequirement, { isLoading: isUpdating }] = useUpdateRequirementMutation();

    useEffect(() => {
        if (isAuthCheckSuccess && !checkData?.loggedIn) router.push("/indlay-admin/login");
    }, [isAuthCheckSuccess, checkData, router]);

    useEffect(() => {
        if (isPermissionsReady && !pagePermission.isLoading && pagePermission.CanRead !== 1) {
            toast.error("You do not have permission to view this page");
            router.push("/indlay-admin/dashboard");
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
    }, []);

    const closeViewModal = useCallback(() => {
        setViewModal(null);
    }, []);

    const openReplyModal = useCallback((row) => {
        setReplyModal(row);
        setEditFeedback("");
    }, []);

    const closeReplyModal = useCallback(() => {
        setReplyModal(null);
        setEditFeedback("");
    }, []);

    // Reply modal now only ever sends feedback text.
    const handleUpdateRequirement = useCallback(async () => {
        if (!replyModal) return;
        if (!editFeedback.trim()) {
            toast.error("Feedback is required.");
            return;
        }
        // if (pagePermission?.CanEdit !== 1) {
        //     toast.error("You do not have permission to update requirement");
        //     return;
        // }
        await handleApiAction(
            updateRequirement({
                requirementID: replyModal.RequirementID,
                requirementFeedBack: editFeedback,
                updatedBy: adminUserName,
            }).unwrap(),
            "Requirement updated successfully.",
            () => closeReplyModal()
        );
    }, [replyModal, editFeedback, updateRequirement, handleApiAction, adminUserName]);

    // Clicking the Status badge toggles it directly via a confirm prompt + PATCH call.
    const handleToggleStatus = useCallback(async (row) => {
        // if (pagePermission?.CanEdit !== 1) {
        //     toast.error("You do not have permission to update status");
        //     return;
        // }
        const newStatus = row.ActiveStatus === 0 ? 1 : 0;
        const confirmed = confirm(
            `Are you sure you want to mark this requirement as "${STATUS_CONFIG[newStatus].label}"?`
        );
        if (!confirmed) return;

        try {
            const res = await updateRequirementStatus({
                whereIDData: `RequirementID in (${row.RequirementID})`,
                whereActiveStatus: `ActiveStatus=${newStatus}, UpdatedBy='${adminUserName}'`,
                updatedBy: adminUserName,
            }).unwrap();

            if (res.success) {
                toast.success(res.message || "Status updated successfully.");
                await refetch();
            } else {
                toast.error(res.message || "Failed to update status.");
            }
        } catch (error) {
            console.error("Status update error:", error);
            toast.error("An unexpected error occurred.");
        }
    }, [updateRequirementStatus, adminUserName, refetch]);

    const columns = useMemo(() => [
        {
            name: "Requirement Details",
            selector: (row) => row.RequirementName,
            sortable: true,
            cell: (row) => (
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div className="user-image-none">{row.RowNumber}</div>
                    <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ fontWeight: "600" }}>{row.RequirementName}</span>
                        <small style={{ color: selectedStatus !== "" ? "#fff" : "#000" }}>{row.CustomerName || "-"}</small>
                    </div>
                </div>
            ),
            width: "47%",
        },
        { name: "Request By", selector: (row) => row.CustomerName || "-", width: "150px" },
        {
            name: "Status",
            cell: (row) => (
                <button
                    onClick={() => handleToggleStatus(row)}
                    disabled={isStatusUpdating}
                    title="Click to change status"
                    style={{
                        background: STATUS_CONFIG[row.ActiveStatus]?.color || '#6b7280',
                        color: '#fff',
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 600,
                        border: 'none',
                        cursor: isStatusUpdating ? 'not-allowed' : 'pointer',
                        opacity: isStatusUpdating ? 0.6 : 1,
                    }}
                >
                    {STATUS_CONFIG[row.ActiveStatus]?.label || 'N/A'}
                </button>
            ),
            width: "100px",
        },
        { name: "Posted Date", selector: (row) => row.PostedDate || "-", width: "190px" },
        { name: "Updated On", selector: (row) => row.UpdatedOn || "-", width: "190px" },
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
        {
            name: "Reply",
            cell: (row) => (
                <button
                    className="submit-btn"
                    style={{
                        background: "#fff",
                        color: STATUS_CONFIG[row.ActiveStatus]?.color || '#6b7280',
                        border: `1px solid ${STATUS_CONFIG[row.ActiveStatus]?.color || '#6b7280'}`,
                        padding: "4px 10px",
                        fontSize: "11px",
                        marginTop: "0",
                    }}
                    onClick={() => openReplyModal(row)}
                >
                    Reply
                </button>
            ),
            width: "90px"
        },
    ], [openViewModal, openReplyModal, handleToggleStatus, isStatusUpdating, selectedStatus]);

    const conditionalRowStyles = useMemo(() => (
        selectedStatus !== ""
            ? [{
                when: (row) => String(row.ActiveStatus) === String(selectedStatus),
                style: { backgroundColor: STATUS_CONFIG[selectedStatus]?.color, color: '#fff' },
            }]
            : []
    ), [selectedStatus]);

    const subHeaderComponent = useMemo(() => (
        <div className="subheader-container">
            <div className="colA">
                <select
                    value={selectedCustomer}
                    onChange={(e) => { setSelectedCustomer(e.target.value); setCurrentPage(1); }}
                    className="dropdown modal-field"
                >
                    <option value="">Select Customer</option>
                    {customerOptions.map(c => (
                        <option key={c.CustomerID} value={c.CustomerID}>{c.CustomerName}</option>
                    ))}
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
                    placeholder="Search Requirements"
                    value={filterText}
                    onChange={(e) => { setFilterText(e.target.value); setCurrentPage(1); }}
                    className="searchinput modal-field"
                />
            </div>
        </div>
    ), [selectedCustomer, selectedDate, filterText, customerOptions]);

    const tableData = useMemo(() => {
        if (isError || !requirementResponse?.success || !requirementResponse?.data) return [];
        return requirementResponse.data;
    }, [requirementResponse, isError]);

    const statusChips = [
        { label: 'Total Requirement', value: '', color: '#4c1d95', count: statusCounts.total },
        { label: 'Open', value: 0, color: STATUS_CONFIG[0].color, count: statusCounts[0] },
        { label: 'Close', value: 1, color: STATUS_CONFIG[1].color, count: statusCounts[1] },
    ];

    return (
        <main style={{ padding: "24px" }}>
            <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px" }}>
                <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
                    Manage Requirements
                </h1>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
                    {statusChips.map((chip) => {
                        const isActive = String(selectedStatus) === String(chip.value) && chip.value !== "";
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
                                    opacity: isActive || selectedStatus === "" ? 1 : 0.65,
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
                    paginationTotalRows={requirementResponse?.totalRecords || requirementResponse?.data?.[0]?.RecordCount || 0}
                    highlightOnHover
                    subHeader
                    subHeaderComponent={subHeaderComponent}
                    paginationRowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
                    paginationPerPage={rowsPerPage}
                    onChangeRowsPerPage={(n) => { setRowsPerPage(n); setCurrentPage(1); }}
                    onChangePage={(p) => setCurrentPage(p)}
                    progressPending={isLoading || isFetching}
                    progressComponent={<div>{[...Array(5)].map((_, i) => <ServiceSkeleton key={i} />)}</div>}
                    customStyles={customStyles}
                    conditionalRowStyles={conditionalRowStyles}
                    noDataComponent={
                        <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
                            {!isLoading && !isFetching && (isError ? "No record found" : (requirementResponse?.message || "No record found"))}
                        </div>
                    }
                />

                {viewModal && (
                    <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
                        {(() => {
                            const statusColor = STATUS_CONFIG[viewModal.ActiveStatus]?.color || '#6b7280';
                            return (
                                <div style={{ backgroundColor: "#fff", borderRadius: "16px", width: "90%", maxWidth: "500px", boxShadow: "0 20px 40px rgba(0,0,0,0.15)", maxHeight: "90vh", overflowY: "auto", padding: "24px" }}>
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                                        <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "600", color: ADMIN_COLOR }}>Requirement Details</h3>
                                        <span style={{ background: statusColor, color: "#fff", padding: "3px 12px", borderRadius: "999px", fontSize: "11px", fontWeight: 600 }}>
                                            {STATUS_CONFIG[viewModal.ActiveStatus]?.label || "N/A"}
                                        </span>
                                    </div>
                                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px" }}>
                                        <p style={{ margin: 0 }}><strong>Requirement:</strong> {viewModal.RequirementName}</p>
                                        <p style={{ margin: 0 }}><strong>Customer:</strong> {viewModal.CustomerName || "-"}</p>
                                        <p style={{ margin: 0 }}><strong>Mobile No:</strong> {viewModal.CustomerMobileNo || "-"}</p>
                                        <p style={{ margin: 0 }}><strong>Email:</strong> {viewModal.CustomerEmailID || "-"}</p>
                                        <p style={{ margin: 0 }}><strong>Posted Date:</strong> {viewModal.PostedDate || "N/A"}</p>
                                        <p style={{ margin: 0 }}><strong>Updated By:</strong> {viewModal.UpdatedBy || "-"}</p>
                                        <p style={{ margin: 0 }}><strong>Updated On:</strong> {viewModal.UpdatedOn || "-"}</p>
                                    </div>

                                    <div style={{ marginTop: "16px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px" }}>
                                        <div style={{ fontWeight: 600, fontSize: "12px", color: "#475569", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.03em" }}>Message</div>
                                        <div style={{ fontSize: "13px", color: "#1e293b", lineHeight: 1.5 }}>{viewModal.RequirementMessage || "N/A"}</div>
                                    </div>

                                    {viewModal.RequirementFeedBack && (
                                        <div style={{ marginTop: "12px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px", width: "100%", boxSizing: "border-box" }}>
                                            <div style={{ fontWeight: 600, fontSize: "12px", color: "#475569", marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.03em" }}>History</div>
                                            <div
                                                className="requirement-history-content"
                                                style={{ fontSize: "13px", color: "#475569", lineHeight: 1.6, width: "100%" }}
                                                dangerouslySetInnerHTML={{ __html: viewModal.RequirementFeedBack }}
                                            />
                                        </div>
                                    )}

                                    <button
                                        onClick={closeViewModal}
                                        style={{ width: "100%", marginTop: "20px", padding: "10px", background: "#e2e8f0", color: "#334155", border: "none", borderRadius: "10px", fontWeight: "500", cursor: "pointer" }}
                                    >
                                        Close
                                    </button>
                                </div>
                            );
                        })()}
                    </div>
                )}
                {replyModal && (
                    <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
                        {(() => {
                            const statusColor = STATUS_CONFIG[replyModal.ActiveStatus]?.color || '#6b7280';
                            return (
                                <div style={{ backgroundColor: "#fff", borderRadius: "16px", width: "90%", maxWidth: "420px", boxShadow: "0 20px 40px rgba(0,0,0,0.15)", maxHeight: "90vh", overflowY: "auto", padding: "24px" }}>
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
                                        <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "600", color: ADMIN_COLOR }}>Add Feedback</h3>
                                        <span style={{ background: statusColor, color: "#fff", padding: "3px 12px", borderRadius: "999px", fontSize: "11px", fontWeight: 600 }}>
                                            {STATUS_CONFIG[replyModal.ActiveStatus]?.label || "N/A"}
                                        </span>
                                    </div>
                                    <p style={{ margin: "0 0 16px 0", fontSize: "12px", color: "#64748b" }}>{replyModal.RequirementName}</p>
                                    <label style={{ display: "block", fontWeight: 600, fontSize: "12px", marginBottom: "6px", color: "#334155" }}>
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

                                    <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
                                        <button
                                            onClick={handleUpdateRequirement}
                                            disabled={isUpdating || !editFeedback.trim()}
                                            style={{ flex: 1, padding: "10px", background: ADMIN_COLOR, color: "#fff", border: "none", borderRadius: "10px", fontWeight: "500", cursor: "pointer", opacity: (isUpdating || !editFeedback.trim()) ? 0.5 : 1 }}
                                        >
                                            {isUpdating ? "Saving..." : "Save"}
                                        </button>
                                        <button
                                            onClick={closeReplyModal}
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
          .requirement-history-content {
            display: flex;
            flex-direction: column;
            gap: 10px;
          }
          .requirement-history-content p,
          .requirement-history-content div {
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