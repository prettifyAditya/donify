'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState, useMemo } from "react";
import { useRouter } from 'next/navigation';
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import ExcelJS from 'exceljs';
import {
    useGetAllCustomerMonthlyDonorOrdersQuery,
    useLazyGetAllCustomerMonthlyDonorOrdersQuery,
    useGetAdminFilterQuery as useGetMonthlyDonorAdminFilterQuery,
} from "@/store/backendSlice/customerMonthlyDonorAPISlice";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { useUpdateAutoRenewStatusMutation } from "@/store/backendSlice/customerAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import {
    DonationInvoiceHiddenTemplate,
    downloadDonationInvoicePdf,
} from "@/components/frontendcomponents/molecules/DonationInvoiceModal";
import { useEmailSender } from "@/utils/email";

const PAGE_SIZE_OPTIONS = [10, 20, 30, 40, 50];

const sanitizeCell = (value) => {
    if (!value) return '';
    const stringValue = String(value);
    const dangerousChars = ['=', '+', '-', '@', '\t', '\r', '\n'];
    if (dangerousChars.some(char => stringValue.trim().startsWith(char))) return `'${stringValue}`;
    return stringValue.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, '');
};

const parseDate = (dateValue) => {
    if (!dateValue) return null;
    const value = String(dateValue).trim();
    if (!value || value.toLowerCase() === 'ongoing' || value.toLowerCase() === 'until i stop' || value.toLowerCase() === 'null') {
        return null;
    }

    if (/^\d{1,2}\s[A-Za-z]{3}\s\d{4}$/.test(value)) {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
            date.setHours(0, 0, 0, 0);
            return date;
        }
    }

    if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
        const [day, month, year] = value.split("-");
        const date = new Date(Number(year), Number(month) - 1, Number(day));
        if (!isNaN(date.getTime())) {
            date.setHours(0, 0, 0, 0);
            return date;
        }
    }

    if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
            date.setHours(0, 0, 0, 0);
            return date;
        }
    }

    const date = new Date(value);
    if (isNaN(date.getTime())) return null;
    date.setHours(0, 0, 0, 0);
    return date;
};

const isDateComplete = (startDateStr, endDateStr) => {
    if (!endDateStr) return false;
    const endDate = parseDate(endDateStr);
    if (!endDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today >= endDate;
};

const getStatusInfo = (donor) => {
    const autoRenewVal = Number(donor.CustomerMonthlyDonorAutoRenew);
    if (autoRenewVal === 2) {
        return {
            label: "Cancellation Requested",
            color: "#92400e",
            bg: "#fef3c7",
            isCancellationRequested: true,
        };
    }

    const hasCompleted = isDateComplete(
        donor.CustomerMonthlyDonorStartDate,
        donor.CustomerMonthlyDonorEndDate
    );

    if (hasCompleted) {
        return {
            label: "Completed",
            color: "#0369a1",
            bg: "#e0f2fe",
            isCancellationRequested: false,
        };
    }

    if (autoRenewVal === 0) {
        return {
            label: "Stopped",
            color: "#dc2626",
            bg: "#fee2e2",
            isCancellationRequested: false,
        };
    }

    return {
        label: "Active",
        color: "#16a34a",
        bg: "#dcfce7",
        isCancellationRequested: false,
    };
};

export default function ManageCustomerMonthlyDonors() {
    const router = useRouter();
    const [filterText, setFilterText] = useState("");
    const [selectedCustomer, setSelectedCustomer] = useState("");
    const [selectedDonorFor, setSelectedDonorFor] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [expandedId, setExpandedId] = useState(null);
    const [isExporting, setIsExporting] = useState(false);
    const [selectedInvoiceItem, setSelectedInvoiceItem] = useState(null);
    const [acceptingID, setAcceptingID] = useState(null);

    const [updateAutoRenewStatus] = useUpdateAutoRenewStatusMutation();
    const [fetchAllDonors] = useLazyGetAllCustomerMonthlyDonorOrdersQuery();
    const { sendEmail } = useEmailSender();

    const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
        refetchOnMountOrArgChange: true,
        pollingInterval: 10000
    });

    const pagePermission = usePagePermission(checkData);
    const { data: filterData } = useGetMonthlyDonorAdminFilterQuery();

    const whereCondition = useMemo(() => {
        const conditions = [];
        if (selectedCustomer) conditions.push(`CustomerID=${selectedCustomer}`);
        if (selectedDonorFor) conditions.push(`MonthlyDonorID=${selectedDonorFor}`);
        if (selectedStatus === "Active") {
            conditions.push(`CustomerMonthlyDonorAutoRenew=1`);
        } else if (selectedStatus === "Stopped") {
            conditions.push(`CustomerMonthlyDonorAutoRenew=0`);
        } else if (selectedStatus === "Cancellation Requested") {
            conditions.push(`CustomerMonthlyDonorAutoRenew=2`);
        }
        return conditions.length > 0 ? ` AND ${conditions.join(" AND ")}` : "";
    }, [selectedCustomer, selectedDonorFor, selectedStatus]);

    const { data: listData, isLoading, isFetching, isError } = useGetAllCustomerMonthlyDonorOrdersQuery({
        pageSize: rowsPerPage,
        pageIndex: currentPage,
        whereCondition: whereCondition,
        search: filterText
    }, { refetchOnMountOrArgChange: true });

    useEffect(() => {
        if (isAuthCheckSuccess && !checkData?.loggedIn) {
            router.push("/donify-admin/login");
        }
    }, [isAuthCheckSuccess, checkData, router]);

    const donors = useMemo(() => {
        if (isError || !listData?.success || !listData?.data) return [];
        if (!selectedStatus) return listData.data;
        return listData.data.filter((donor) => getStatusInfo(donor).label === selectedStatus);
    }, [listData, isError, selectedStatus]);

    // Total records matching the server-side filters (used for export)
    const serverTotalRecords = listData?.data?.[0]?.RecordCount || 0;

    const totalRecords = selectedStatus === "Completed"
        ? donors.length
        : (listData?.data?.[0]?.RecordCount || donors.length || 0);
    const totalPages = Math.max(1, Math.ceil(totalRecords / rowsPerPage));

    const toggleExpand = (id) => {
        setExpandedId((prev) => (prev === id ? null : id));
    };

    const handleExportToExcel = async () => {
        if (serverTotalRecords === 0) return toast.error('No data to export');
        setIsExporting(true);
        try {
            // Fetch ALL records matching the current filters + search
            const res = await fetchAllDonors(
                {
                    pageSize: serverTotalRecords,
                    pageIndex: 1,
                    whereCondition: whereCondition,
                    search: filterText,
                },
                false // do not use cached value
            ).unwrap();

            let allDonors = res?.success && Array.isArray(res?.data) ? res.data : [];

            // Same client-side status filter as the list (needed for "Completed" / "Active")
            if (selectedStatus) {
                allDonors = allDonors.filter((d) => getStatusInfo(d).label === selectedStatus);
            }

            if (allDonors.length === 0) {
                toast.error('No data to export');
                setIsExporting(false);
                return;
            }

            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Monthly Donors');
            worksheet.columns = [
                { header: 'S.No.', key: 'sno', width: 8 },
                { header: 'Donor ID', key: 'donorId', width: 12 },
                { header: 'Customer Name', key: 'customer', width: 25 },
                { header: 'Email', key: 'email', width: 28 },
                { header: 'Mobile', key: 'mobile', width: 16 },
                { header: 'Cause', key: 'cause', width: 30 },
                { header: 'Start Date', key: 'startDate', width: 18 },
                { header: 'End Date', key: 'endDate', width: 18 },
                { header: 'Billing Day', key: 'billingDay', width: 12 },
                { header: 'Status', key: 'status', width: 22 },
                { header: 'Amount (₹)', key: 'amount', width: 14 },
            ];
            allDonors.forEach((item, i) => {
                worksheet.addRow({
                    sno: i + 1,
                    donorId: sanitizeCell(item.CustomerMonthlyDonorID),
                    customer: sanitizeCell(item.CustomerName),
                    email: sanitizeCell(item.CustomerEmailID),
                    mobile: sanitizeCell(item.CustomerMobileNo),
                    cause: sanitizeCell(item.MonthlyDonorName),
                    startDate: sanitizeCell(item.CustomerMonthlyDonorStartDate),
                    endDate: sanitizeCell(item.CustomerMonthlyDonorEndDate || 'Ongoing'),
                    billingDay: sanitizeCell(item.CustomerMonthlyDonorDate),
                    status: getStatusInfo(item).label,
                    amount: Number(item.OrderTotalAmount || 0),
                });
            });

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `monthly-donors-${new Date().toISOString().split('T')[0]}.xlsx`;
            a.click();
            window.URL.revokeObjectURL(url);
            toast.success(`Exported ${allDonors.length} records`);
        } catch (e) {
            console.error(e);
            toast.error('Export failed');
        }
        setIsExporting(false);
    };

    const handleDownloadInvoice = async (donor) => {
        setSelectedInvoiceItem({
            OrderNo: donor.CustomerMonthlyDonorID,
            CustomerDonateFor: donor.MonthlyDonorName,
            DonateCategory: 'Monthly Donation',
            CustomerDonateType: 'Monthly',
            OrderTotalAmount: donor.OrderTotalAmount,
            OrderDate: donor.CustomerMonthlyDonorStartDate,
            TransactionID: donor.CustomerMonthlyDonorID,
            TransactionStatus: 'Success',
        });
        setTimeout(async () => {
            await downloadDonationInvoicePdf(
                'hidden-donation-invoice-admin-monthly',
                donor.CustomerMonthlyDonorID
            );
        }, 200);
    };

    const handleAcceptCancellation = async (donor) => {
        if (!donor.CustomerMonthlyDonorID) return;
        try {
            setAcceptingID(donor.CustomerMonthlyDonorID);
            const res = await updateAutoRenewStatus({
                customerMonthlyDonorID: donor.CustomerMonthlyDonorID,
                customerMonthlyDonorAutoRenew: 0,
                updatedBy: checkData?.user?.CustomerName || "Admin",
            }).unwrap();
            toast.success(res?.message || "Cancellation accepted successfully.");

            // Send confirmation email to the donor
            const todayFormatted = new Date().toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            });
            try {
                await sendEmail("monthly_donation_cancellation_accepted", donor.CustomerEmailID, {
                    DonorName: donor.CustomerName || "",
                    CustomerMonthlyDonorID: donor.CustomerMonthlyDonorID,
                    CauseName: donor.MonthlyDonorName || "",
                    MonthlyDonorName: donor.MonthlyDonorName || "",
                    Amount: donor.OrderTotalAmount || 0,
                    StartDate: donor.CustomerMonthlyDonorStartDate || "",
                    EndDate: donor.CustomerMonthlyDonorEndDate || "N/A",
                    AcceptedDate: todayFormatted,
                });
            } catch (emailErr) {
                console.error("Failed to send cancellation accepted email:", emailErr);
            }
        } catch (err) {
            toast.error(err?.data?.message || "Failed to accept cancellation. Please try again.");
        } finally {
            setAcceptingID(null);
        }
    };

    return (
        <main style={{ padding: "24px", background: "#f4f5f7", minHeight: "100vh" }}>
            <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px", marginBottom: "16px" }}>
                <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
                    Manage Customer Monthly Donors
                </h1>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                    <select
                        value={selectedCustomer}
                        onChange={(e) => { setSelectedCustomer(e.target.value); setCurrentPage(1); }}
                        style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px", minWidth: "170px", background: "#fff" }}
                    >
                        <option value="">Select Customer</option>
                        {(filterData?.customer || []).map((c) => (
                            <option key={c.CustomerID} value={c.CustomerID}>{c.CustomerName}</option>
                        ))}
                    </select>
                    <select
                        value={selectedDonorFor}
                        onChange={(e) => { setSelectedDonorFor(e.target.value); setCurrentPage(1); }}
                        style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px", minWidth: "200px", background: "#fff" }}
                    >
                        <option value="">Select Cause</option>
                        {(filterData?.donateFor || []).map((d) => (
                            <option key={d.MonthlyDonorID} value={d.MonthlyDonorID}>{d.MonthlyDonorName}</option>
                        ))}
                    </select>
                    <select
                        value={selectedStatus}
                        onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }}
                        style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px", minWidth: "150px", background: "#fff" }}
                    >
                        <option value="">Select Status</option>
                        <option value="Active">Active</option>
                        <option value="Completed">Completed</option>
                        <option value="Stopped">Stopped</option>
                        <option value="Cancellation Requested">Cancellation Requested</option>
                    </select>
                    <input
                        type="text"
                        placeholder="Search Donors"
                        value={filterText}
                        onChange={(e) => { setFilterText(e.target.value); setCurrentPage(1); }}
                        style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px", minWidth: "200px" }}
                    />
                    <button
                        onClick={handleExportToExcel}
                        disabled={isExporting}
                        style={{ padding: "8px 16px", borderRadius: "6px", border: "none", background: "#16a34a", color: "#fff", fontSize: "13px", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "6px", whiteSpace: "nowrap" }}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                        {isExporting ? 'Exporting...' : 'Export to Excel'}
                    </button>
                </div>
            </div>

            {(isLoading || isFetching) && (
                <div style={{ backgroundColor: "#fff", borderRadius: "8px", padding: "40px", textAlign: "center", color: "#6b7280", fontSize: "13px" }}>
                    Loading monthly donors...
                </div>
            )}

            {!isLoading && !isFetching && donors.length === 0 && (
                <div style={{ backgroundColor: "#fff", borderRadius: "8px", padding: "40px", textAlign: "center", color: "#6b7280", fontSize: "13px" }}>
                    {isError ? "No record found" : (listData?.message || "No record found")}
                </div>
            )}

            {!isLoading && !isFetching && donors.map((donor) => {
                const isOpen = expandedId === donor.CustomerMonthlyDonorID;
                const autoRenewVal = Number(donor.CustomerMonthlyDonorAutoRenew);
                const isAutoRenew = autoRenewVal === 1;
                const statusInfo = getStatusInfo(donor);
                const isCancellationRequested = statusInfo.isCancellationRequested;
                const isAcceptingThis = acceptingID === donor.CustomerMonthlyDonorID;
                return (
                    <div
                        key={donor.CustomerMonthlyDonorID}
                        style={{ backgroundColor: "#fff", borderRadius: "10px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", marginBottom: "14px", overflow: "hidden", border: isCancellationRequested ? "2px solid #f59e0b" : "none" }}
                    >
                        <div
                            onClick={() => toggleExpand(donor.CustomerMonthlyDonorID)}
                            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 22px", cursor: "pointer", background: isOpen ? "#f9fafb" : "#fff" }}
                        >
                            <div>
                                <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>Monthly Donor #{donor.CustomerMonthlyDonorID}</div>
                                <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "3px" }}>Started on {donor.CustomerMonthlyDonorStartDate}</div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
                                <span
                                    style={{
                                        fontSize: "11px",
                                        fontWeight: 600,
                                        padding: "4px 10px",
                                        borderRadius: "20px",
                                        color: statusInfo.color,
                                        background: statusInfo.bg
                                    }}
                                >
                                    {statusInfo.label}
                                </span>
                                <div style={{ textAlign: "right" }}>
                                    <div style={{ fontSize: "11px", color: "#9ca3af" }}>Monthly Amount</div>
                                    <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>₹{donor.OrderTotalAmount}</div>
                                </div>
                                <div
                                    style={{
                                        width: "30px",
                                        height: "30px",
                                        borderRadius: "50%",
                                        background: "#f1f5f9",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                                        transition: "transform 0.2s ease"
                                    }}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="6 9 12 15 18 9" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                        {isOpen && (
                            <div style={{ borderTop: "1px solid #f0f0f0", padding: "22px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "22px" }}>
                                    <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: "#e0e7ff", color: "#4338ca", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "14px", flexShrink: 0 }}>
                                        {donor.CustomerName ? donor.CustomerName.charAt(0).toUpperCase() : "C"}
                                    </div>
                                    <div>
                                        <div style={{ fontSize: "13px", fontWeight: 700, color: "#111827" }}>{donor.CustomerName}</div>
                                        <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "2px" }}>Email: {donor.CustomerEmailID}</div>
                                        <div style={{ fontSize: "12px", color: "#6b7280" }}>Mobile: {donor.CustomerMobileNo}</div>
                                    </div>
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                                    <div>
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth="1.8">
                                                <path d="M12 21s-8-4.5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.5-8 11-8 11z" />
                                            </svg>
                                            <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>Donation Detail</span>
                                        </div>
                                        <div style={{ background: "#f9fafb", border: "1px solid #f0f0f0", borderRadius: "8px", padding: "14px 16px" }}>
                                            <div style={{ fontSize: "13px", color: "#374151", marginBottom: "6px" }}>{donor.MonthlyDonorName}</div>
                                            <div style={{ fontSize: "12px", color: "#6b7280" }}>Cause ID: {donor.MonthlyDonorID}</div>
                                            <div style={{ fontSize: "12px", color: "#6b7280" }}>Billing Day: {donor.CustomerMonthlyDonorDate}</div>
                                            <div style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", marginTop: "8px" }}>₹{donor.OrderTotalAmount}.00 / month</div>
                                        </div>
                                    </div>
                                    <div>
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth="1.8">
                                                <rect x="3" y="4" width="18" height="18" rx="2" />
                                                <path d="M16 2v4M8 2v4M3 10h18" />
                                            </svg>
                                            <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>Subscription Detail</span>
                                        </div>
                                        <div style={{ background: "#f9fafb", border: "1px solid #f0f0f0", borderRadius: "8px", padding: "14px 16px" }}>
                                            <div style={{ fontSize: "12px", color: "#6b7280", marginBottom: "6px" }}>Start Date: <span style={{ color: "#111827", fontWeight: 600 }}>{donor.CustomerMonthlyDonorStartDate}</span></div>
                                            <div style={{ fontSize: "12px", color: "#6b7280", marginBottom: "6px" }}>End Date: <span style={{ color: "#111827", fontWeight: 600 }}>{donor.CustomerMonthlyDonorEndDate || "Ongoing"}</span></div>
                                            <div style={{ fontSize: "12px", color: "#6b7280" }}>Created By: {donor.CreatedBy}</div>
                                            <div style={{ fontSize: "12px", color: "#6b7280" }}>Created On: {donor.CreatedOn}</div>
                                        </div>
                                    </div>
                                </div>

                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "20px", paddingTop: "16px", borderTop: "1px solid #f0f0f0" }}>
                                    <div style={{ display: "flex", gap: "40px", alignItems: "center" }}>
                                        <div>
                                            <div style={{ fontSize: "11px", color: "#9ca3af" }}>Updated By</div>
                                            <div style={{ fontSize: "13px", color: "#111827", fontWeight: 600 }}>{donor.UpdatedBy || "-"}</div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: "11px", color: "#9ca3af" }}>Updated On</div>
                                            <div style={{ fontSize: "13px", color: "#111827", fontWeight: 600 }}>{donor.UpdatedOn || "-"}</div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: "11px", color: "#9ca3af" }}>Status</div>
                                            <div style={{ fontSize: "13px", color: isCancellationRequested ? "#d97706" : isAutoRenew ? "#16a34a" : "#dc2626", fontWeight: 600 }}>{isCancellationRequested ? "Cancellation Requested" : isAutoRenew ? "Active" : "Stopped"}</div>
                                        </div>
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                                        {isCancellationRequested && (
                                            <button
                                                type="button"
                                                onClick={() => handleAcceptCancellation(donor)}
                                                disabled={isAcceptingThis}
                                                style={{
                                                    display: "inline-flex", alignItems: "center", gap: "6px",
                                                    padding: "8px 16px", fontSize: "12px", fontWeight: 600,
                                                    backgroundColor: isAcceptingThis ? "#d1d5db" : "#dc2626",
                                                    color: "#fff", border: "none", borderRadius: "6px",
                                                    cursor: isAcceptingThis ? "not-allowed" : "pointer",
                                                    whiteSpace: "nowrap", transition: "background 0.2s"
                                                }}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                                                {isAcceptingThis ? "Accepting..." : "Accept Cancellation"}
                                            </button>
                                        )}
                                        <div style={{ textAlign: "right" }}>
                                            <div style={{ fontSize: "11px", color: "#9ca3af" }}>Monthly Amount</div>
                                            <div style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>₹{donor.OrderTotalAmount}.00</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}

            {!isLoading && !isFetching && donors.length > 0 && (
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
                        marginBottom: "90px"
                    }}
                >
                    <div style={{ fontSize: "13px", color: "#64748b" }}>
                        Showing <strong style={{ color: "#0f172a", fontWeight: "600" }}>{totalRecords === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1}</strong> to{" "}
                        <strong style={{ color: "#0f172a", fontWeight: "600" }}>{Math.min(currentPage * rowsPerPage, totalRecords)}</strong> of{" "}
                        <strong style={{ color: "#0f172a", fontWeight: "600" }}>{totalRecords}</strong> entries
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                        {/* Rows per page dropdown */}
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <span style={{ fontSize: "13px", color: "#64748b" }}>Rows per page</span>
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
                                    <option key={size} value={size}>{size}</option>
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
                            <span style={{ fontSize: "13px", color: "#475569", fontWeight: "600", padding: "0 4px" }}>
                                Page {currentPage} of {totalPages}
                            </span>
                            <button
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                style={{
                                    padding: "6px 14px",
                                    borderRadius: "6px",
                                    border: "1px solid #d1d5db",
                                    background: currentPage === totalPages ? "#f8fafc" : "#fff",
                                    color: currentPage === totalPages ? "#94a3b8" : "#374151",
                                    fontSize: "13px",
                                    fontWeight: "500",
                                    cursor: currentPage === totalPages ? "not-allowed" : "pointer",
                                    transition: "all 0.15s ease",
                                }}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Hidden printable invoice container */}
            <DonationInvoiceHiddenTemplate
                item={selectedInvoiceItem}
                user={selectedInvoiceItem ? { CustomerName: donors.find(d => d.CustomerMonthlyDonorID === selectedInvoiceItem?.OrderNo)?.CustomerName, CustomerEmailID: donors.find(d => d.CustomerMonthlyDonorID === selectedInvoiceItem?.OrderNo)?.CustomerEmailID, CustomerMobileNo: donors.find(d => d.CustomerMonthlyDonorID === selectedInvoiceItem?.OrderNo)?.CustomerMobileNo } : null}
                elementId="hidden-donation-invoice-admin-monthly"
            />
        </main>
    );
}