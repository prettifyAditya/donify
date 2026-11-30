'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from 'next/navigation';
import { useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import Link from "next/link";
import toast from "react-hot-toast";
import {
    useGetAllCustomerNGOPaymentQuery,
    useGetAdminFilterQuery,
    useUpdateNGOPaymentStatusMutation,
} from "@/store/backendSlice/customerNGOPaymentAPISlice";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import ServiceSkeleton from "@/components/backendcomponents/listskeleton";

const customStyles = {
    header: { style: { minHeight: '56px' } },
    headRow: { style: { borderTopStyle: 'solid', borderTopWidth: '1px', borderTopColor: '#f1f1f1' } },
    rows: { style: { minHeight: '56px', paddingTop: '9px', paddingBottom: '9px' } },
    noData: { style: { padding: '28px', textAlign: 'center' } },
    contextMenu: { style: { display: 'none' } },
};

export default function ManageCustomerNGOPayment() {
    const router = useRouter();
    const [filterText, setFilterText] = useState("");
    const [selectedNGO, setSelectedNGO] = useState("");
    const [selectedNGOFund, setSelectedNGOFund] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedRows, setSelectedRows] = useState([]);
    const [toggleCleared, setToggleCleared] = useState(false);
    const [rowsPerPage, setRowsPerPage] = useState(25);
    const [messageModal, setMessageModal] = useState({ isOpen: false, text: "", title: "" });

    const adminUserName = useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

    const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
        refetchOnMountOrArgChange: true,
        pollingInterval: 180000,
        skipPollingIfUnfocused: true,
    },);

    const pagePermission = usePagePermission(checkData);
    const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

    const { data: filterData } = useGetAdminFilterQuery(undefined, {
        refetchOnMountOrArgChange: true,
    });


    const filteredNGOFunds = useMemo(() => {
        if (!filterData?.ngoFund) return [];
        if (!selectedNGO) return filterData.ngoFund;
        return filterData.ngoFund.filter(
            (f) => String(f.NGOID) === String(selectedNGO)
        );
    }, [filterData, selectedNGO]);

    const whereCondition = useMemo(() => {
        const conditions = [];
        if (selectedStatus) conditions.push(`ActiveStatus=${selectedStatus}`);
        if (selectedNGO) conditions.push(`NGOID=${selectedNGO}`);
        if (selectedNGOFund) conditions.push(`NGOFundID=${selectedNGOFund}`);
        return conditions.length > 0 ? ` AND ${conditions.join(" AND ")}` : "";
    }, [selectedStatus, selectedNGO, selectedNGOFund]);

    const { data: paymentData, refetch, isLoading, isFetching, isError } = useGetAllCustomerNGOPaymentQuery({
        pageSize: rowsPerPage,
        pageIndex: currentPage,
        whereCondition,
        search: filterText,
    }, { refetchOnMountOrArgChange: true });

    const [updatePaymentStatus] = useUpdateNGOPaymentStatusMutation();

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
            let isSuccess = false;
            let msg = successMsg;
            if (Array.isArray(res)) {
                isSuccess = res.every(r => (typeof r === 'object' ? r.success !== false : true));
            } else {
                isSuccess = typeof res === 'object' ? res.success !== false : true;
                msg = typeof res === 'object' ? res.message : successMsg;
            }
            if (isSuccess) {
                toast.success(msg || successMsg);
                cb?.();
                await refetch();
            } else {
                toast.error(msg || "Operation failed.");
            }
        } catch (error) {
            console.error("Action error:", error);
            toast.error("An unexpected error occurred.");
        }
    }, [refetch]);

    const handleStatusToggle = useCallback(async (row) => {
        if (!confirm("Are you sure you want to update the payment status?")) return;
        await handleApiAction(
            updatePaymentStatus({
                customerNGOPaymentID: row.CustomerNGOPaymentID,
                updatedBy: adminUserName,
            }).unwrap(),
            "Payment status updated successfully.",
        );
    }, [updatePaymentStatus, handleApiAction, adminUserName]);

    const handleBulkStatusUpdate = useCallback(async (rows) => {
        if (!rows?.length) return toast.error("No items selected");
        if (!confirm("Are you sure you want to update status for selected payments?")) return;
        const actionPromise = Promise.all(
            rows.map(row =>
                updatePaymentStatus({
                    customerNGOPaymentID: row.CustomerNGOPaymentID,
                    updatedBy: adminUserName,
                }).unwrap()
            )
        );
        await handleApiAction(actionPromise, "Payment statuses updated successfully.", () => {
            setSelectedRows([]);
            setToggleCleared(p => !p);
        });
    }, [updatePaymentStatus, handleApiAction, adminUserName]);

    // Generate initials from name
    const getInitials = (name = "") =>
        name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();

    // Distinct avatar colors by index
    const avatarColors = ["#4f46e5", "#0891b2", "#16a34a", "#d97706", "#dc2626", "#7c3aed"];
    const getAvatarColor = (id) => avatarColors[id % avatarColors.length];

    const columns = useMemo(() => [
        {
            name: "CAUSE INFORMATION",
            selector: (row) => row.NGOName || row.CustomerName,
            sortable: true,
            cell: (row) => (
                <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0" }}>
                    <div className="user-image" style={{ width: "40px", height: "40px", flexShrink: 0 }}>
                        {row.NGOLogo ? (
                            <img
                                src={`/onlineImages/NGOImages/${row.NGOLogo}`}
                                alt="NGO"
                                style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }}
                                onError={(e) => { e.target.src = ""; }}
                            />
                        ) : (
                            <div
                                style={{
                                    width: "100%", height: "100%", borderRadius: "50%",
                                    background: getAvatarColor(row.RowNumber || 0),
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    fontSize: "13px", fontWeight: 700, color: "#fff", letterSpacing: "0.5px",
                                }}
                            >
                                {row.NameKeyword || getInitials(row.NGOName || row.CustomerName)}
                            </div>
                        )}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        <span style={{ fontWeight: 600, fontSize: "13px", color: "#111827" }}>
                            {row.NGOFundName || row.CustomerName}
                        </span>
                        {row.NGOName && (
                            <small style={{ color: "#6b7280", fontSize: "11px" }}>
                                Ngo Name: {row.NGOName}
                            </small>
                        )}
                        {row.CustomerEmailID && (
                            <small style={{ color: "#6b7280", fontSize: "11px" }}>
                                Email ID: {row.CustomerEmailID}
                            </small>
                        )}

                        {row.CustomerMobileNo && (
                            <small style={{ color: "#6b7280", fontSize: "11px" }}>
                                Phone No: {row.CustomerMobileNo}
                            </small>
                        )}
                    </div>
                </div>
            ),
            width: "35%",
        },

        {
            name: "PAYMENT ID",
            selector: (row) => row.PaymentNo,
            sortable: true,
            cell: (row) => (
                <span style={{ fontWeight: 600, fontSize: "13px", color: "#374151", fontFamily: "monospace" }}>
                    {row.PaymentNo}
                </span>
            ),
            width: "140px",
        },
        {
            name: "PAYMENT MODE",
            selector: (row) => row.PaymentMode,
            sortable: true,
            cell: (row) => (
                <span style={{ fontSize: "13px", fontWeight: 600, color: "#374151" }}>
                    {row.PaymentMode || "—"}
                </span>
            ),
            width: "150px",
        },
        {
            name: "DESCRIPTION",
            cell: (row) => (
                row.PaymentMOdeOtherDescription ? (
                    <button
                        type="button"
                        onClick={() => setMessageModal({
                            isOpen: true,
                            text: row.PaymentMOdeOtherDescription,
                            title: `Payment Description (${row.PaymentNo || ""})`,
                        })}
                        style={{
                            fontSize: "11px",
                            padding: "4px 10px",
                            backgroundColor: "#4f46e5",
                            color: "#fff",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontWeight: 500,
                            whiteSpace: "nowrap",
                        }}
                    >
                        Show Message
                    </button>
                ) : (
                    <span style={{ color: "#9ca3af", fontSize: "13px" }}>—</span>
                )
            ),
            width: "140px",
        },
        {
            name: "GROSS AMOUNT",
            selector: (row) => row.GrossAmount,
            sortable: true,
            cell: (row) => (
                <span style={{ fontWeight: 600, fontSize: "14px", color: "#111827" }}>
                    ₹ {Number(row.GrossAmount || 0).toLocaleString("en-IN")}
                </span>
            ),
            width: "130px",
        },
        {
            name: "PLATFORM FEE",
            selector: (row) => row.PlatformFee,
            sortable: true,
            cell: (row) => (
                <span style={{ fontWeight: 600, fontSize: "14px", color: "#dc2626" }}>
                    ₹ {Number(row.PlatformFee || 0).toLocaleString("en-IN")}
                </span>
            ),
            width: "130px",
        },
        {
            name: "AMOUNT",
            selector: (row) => row.TotalPayments,
            sortable: true,
            cell: (row) => (
                <span style={{ fontWeight: 600, fontSize: "14px", color: "#111827" }}>
                    ₹ {Number(row.TotalPayments || 0).toLocaleString("en-IN")}
                </span>
            ),
            width: "130px",
        },

        {
            name: "POSTED",
            selector: (row) => row.CreatedOn,
            sortable: true,
            cell: (row) => (
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <span style={{ fontSize: "13px", color: "#374151" }}>{row.CreatedOn || "—"}</span>
                    {row.CreatedBy && (
                        <small style={{ color: "#9ca3af", fontSize: "11px" }}>By {row.CreatedBy}</small>
                    )}
                </div>
            ),
            width: "180px",
        },
        // {
        //     name: "UPDATED BY",
        //     selector: (row) => row.UpdatedBy,
        //     sortable: true,
        //     cell: (row) => (
        //         <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
        //             <span style={{ fontSize: "13px", color: "#374151" }}>{row.UpdatedOn || "—"}</span>
        //             {row.UpdatedBy && (
        //                 <small style={{ color: "#9ca3af", fontSize: "11px" }}>By {row.UpdatedBy}</small>
        //             )}
        //         </div>
        //     ),
        //     width: "150px",
        // },
    ], [handleStatusToggle, pagePermission]);

    const ngoOptions = filterData?.ngo || [];

    const subHeaderComponent = useMemo(() => (
        <div className="subheader-container">
            <div className="colA">
                <select
                    value={selectedNGO}
                    onChange={(e) => {
                        setSelectedNGO(e.target.value);
                        setSelectedNGOFund("");
                        setCurrentPage(1);
                    }}
                    className="dropdown"
                >
                    <option value="">Select NGO</option>
                    {ngoOptions.map(n => (
                        <option key={n.NGOID} value={n.NGOID}>{n.NGOName}</option>
                    ))}
                </select>
                <select
                    value={selectedNGOFund}
                    onChange={(e) => { setSelectedNGOFund(e.target.value); setCurrentPage(1); }}
                    className="dropdown"
                >
                    <option value="">Select Cause</option>
                    {filteredNGOFunds.map(f => (
                        <option key={f.NGOFundID} value={f.NGOFundID}>{f.NGOFundName}</option>
                    ))}
                </select>
                <select
                    value={selectedStatus}
                    onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }}
                    className="dropdown"
                >
                    <option value="">Select Status</option>
                    <option value="1">Confirmed</option>
                    <option value="0">Pending</option>
                </select>
                <input
                    type="text"
                    placeholder="Search payments..."
                    value={filterText}
                    onChange={(e) => { setFilterText(e.target.value); setCurrentPage(1); }}
                    className="searchinput"
                />
            </div>
            <div className="colB">
                {pagePermission?.CanAdd === 1 && (
                    <Link href="/donify-admin/add-customer-ngo-payment" className="addnew-btn" style={{ width: "120px" }}>
                        <span>+</span> Add New
                    </Link>
                )}
            </div>
        </div>
    ), [selectedNGO, selectedNGOFund, selectedStatus, filterText, pagePermission, ngoOptions, filteredNGOFunds]);

    const tableData = useMemo(() => {
        if (isError || !paymentData?.success || !paymentData?.data) return [];
        return paymentData.data;
    }, [paymentData, isError]);

    return (
        <main style={{ padding: "24px", position: 'relative', paddingBottom: selectedRows.length > 0 ? '94px' : '24px' }}>
            <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px" }}>
                <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
                    Manage NGO Payments
                </h1>
                <DataTable
                    title=""
                    columns={columns}
                    data={tableData}
                    striped
                    pagination
                    paginationServer
                    paginationTotalRows={paymentData?.data?.[0]?.totalAllData || paymentData?.data?.[0]?.RecordCount || 0}
                    highlightOnHover
                    onSelectedRowsChange={({ selectedRows: sRows }) => setSelectedRows(sRows)}
                    clearSelectedRows={toggleCleared}
                    subHeader
                    subHeaderComponent={subHeaderComponent}
                    paginationRowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
                    paginationPerPage={rowsPerPage}
                    onChangeRowsPerPage={(n) => { setRowsPerPage(n); setCurrentPage(1); }}
                    onChangePage={(p) => setCurrentPage(p)}
                    progressPending={isLoading || isFetching}
                    progressComponent={<div>{[...Array(5)].map((_, i) => <ServiceSkeleton key={i} />)}</div>}
                    customStyles={customStyles}
                    noDataComponent={
                        <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
                            {!isLoading && !isFetching && (isError ? "No record found" : (paymentData?.message || "No record found"))}
                        </div>
                    }
                />

            </div>

            {messageModal.isOpen && (
                <div style={{
                    position: "fixed",
                    inset: 0,
                    backgroundColor: "rgba(0, 0, 0, 0.5)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 9999,
                    padding: "16px",
                }}>
                    <div style={{
                        backgroundColor: "#fff",
                        borderRadius: "8px",
                        maxWidth: "500px",
                        width: "100%",
                        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
                        overflow: "hidden",
                    }}>
                        <div style={{
                            padding: "16px 20px",
                            borderBottom: "1px solid #e5e7eb",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                        }}>
                            <h3 style={{ fontSize: "16px", fontWeight: 600, color: "#111827", margin: 0 }}>
                                {messageModal.title || "Payment Description"}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setMessageModal({ isOpen: false, text: "", title: "" })}
                                style={{
                                    background: "none",
                                    border: "none",
                                    fontSize: "20px",
                                    color: "#9ca3af",
                                    cursor: "pointer",
                                    lineHeight: 1,
                                }}
                            >
                                &times;
                            </button>
                        </div>
                        <div style={{
                            padding: "20px",
                            fontSize: "14px",
                            color: "#374151",
                            lineHeight: 1.6,
                            maxHeight: "60vh",
                            overflowY: "auto",
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-word",
                        }}>
                            {messageModal.text || "No description provided."}
                        </div>
                        <div style={{
                            padding: "12px 20px",
                            borderTop: "1px solid #e5e7eb",
                            display: "flex",
                            justifyContent: "flex-end",
                            backgroundColor: "#f9fafb",
                        }}>
                            <button
                                type="button"
                                onClick={() => setMessageModal({ isOpen: false, text: "", title: "" })}
                                style={{
                                    padding: "6px 16px",
                                    fontSize: "13px",
                                    fontWeight: 500,
                                    backgroundColor: "#4f46e5",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                }}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
