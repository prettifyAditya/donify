'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from 'next/navigation';
import { useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import toast from "react-hot-toast";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import {
    useGetAllSupportTicketListQuery,
    useGetAllSupportTicketFilterQuery,
    useDeleteSupportTicketMutation,
    useUpdateSupportTicketStatusMutation,
    useGetAllSupportBySupportTicketNoQuery,
} from "@/store/backendSlice/supportTicketAPISlice";
import { useEmailSender } from "@/utils/email";
import { useUpdateSupportTicketHistoryAdminMutation } from "@/store/backendSlice/supportTicketHistoryAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import ServiceSkeleton from "@/components/backendcomponents/listskeleton";
import { useSaveNewCustomerPushNotificationMutation } from "@/store/backendSlice/customerAPISlice";
const PAGINATION_PREFIX = 'pagination_';

const getStorageKey = (pathname) => {
    const [path] = pathname.split('?');
    const match = path.match(/\/donify-admin\/(manage-[^\/]+|add-[^\/]+)/);
    if (match) {
        const pageIdentifier = match[1];
        const normalizedKey = pageIdentifier.replace('add-', 'manage-');
        return `${PAGINATION_PREFIX}${normalizedKey}`;
    }
    return null;
};

const customStyles = {
    header: { style: { minHeight: '56px' } },
    headRow: { style: { borderTopStyle: 'solid', borderTopWidth: '1px', borderTopColor: '#f1f1f1' } },
    rows: { style: { minHeight: '45px', paddingTop: '9px', paddingBottom: '9px' } },
    noData: { style: { padding: '28px', textAlign: 'center' } },
    contextMenu: { style: { display: 'none' } },
};

const STATUS_LABEL = { 0: 'Open', 1: 'Close' };
const STATUS_TEXT_COLOR = { 0: '#f97316', 1: '#16a34a' };

// Donify brand colors
const BRAND_ORANGE = '#f97316';
const BRAND_NAVY = '#0f172a';

const todayLabel = () =>
    new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

// NGO contact on a ticket row. NGOEmail is what the list API returns.
const getTicketEmail = (t) =>
    String(t?.NGOEmail || t?.CustomerEmailID || t?.CustomerEmail || t?.EmailID || "").trim();
const getTicketNGOName = (t) =>
    t?.NGOName || t?.CustomerName || "NGO Partner";

// ── Reply Modal ─────────────────────────────────────────────
function ReplyModal({ ticket, adminUserName, adminUserID, onClose, canWrite }) {    
    const [saveCustomerPush] = useSaveNewCustomerPushNotificationMutation();
    const [message, setMessage] = useState('');
    // Covers the reply save AND the email, so the button stays "Sending..." until both are done
    const [isSending, setIsSending] = useState(false);
    const { sendEmail } = useEmailSender();
    const { data: detailData, isLoading: detailLoading, refetch } = useGetAllSupportBySupportTicketNoQuery(ticket.SupportTicketNo);
    const [saveReply] = useUpdateSupportTicketHistoryAdminMutation();

    const historyList = useMemo(() => {
        const d = detailData?.data ?? detailData?.result;
        if (!d) return [];
        if (Array.isArray(d)) return d;
        return d.History || d.SupportTicketHistoryList || d.HistoryList || (d.SupportTicketMessage ? [d] : []);
    }, [detailData]);
    const originalSubject =
        ticket?.SupportTicketSubject ||
        historyList.find((item) => item?.SupportTicketSubject)?.SupportTicketSubject ||
        '';

    useEffect(() => {
        const handleKey = (e) => { if (e.key === 'Escape' && !isSending) onClose(); };
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, [onClose, isSending]);

    const handleAdd = async () => {
        // Trim once; this same trimmed text is saved, shown and emailed
        const replyText = message.trim();
        if (!replyText) return toast.error('Please enter a message');
        if (isSending) return;

        setIsSending(true);
        try {
            const res = await saveReply({
                supportTicketID: ticket.SupportTicketID || 0,
                supportTicketNo: ticket.SupportTicketNo,
                customerID: ticket.CustomerID || 0,
                userID: adminUserID,
                supportTicketUserName: adminUserName,
                supportTicketMessage: replyText,
                supportTicketAttachedFile: "",
                updatedBy: adminUserName,
            }).unwrap();

            if (res.success) {
                toast.success('Reply sent!');
                setMessage('');   // clear the box so a new reply can be typed
                refetch();

                // Step 4: Push notification to the customer
                await saveCustomerPush({
                    customerID: ticket.CustomerID || 0,
                    customerPushNotificationTitle: "Admin Support Ticket Reply",
                    customerPushNotificationMessage: `Customer replied to support ticket #${ticket?.SupportTicketNo}.`,
                    customerPushNotificationPage: "/donify-admin/support-ticket",
                }).unwrap();



                // Email the NGO
                const ngoEmail = getTicketEmail(ticket);
                if (!ngoEmail) {
                    toast('Reply saved, but no email found for this NGO. Email not sent.', { icon: '⚠️' });
                } else {
                    const emailResult = await sendEmail("support_ticket_updated", ngoEmail, {
                        NGOName: getTicketNGOName(ticket),
                        DonorName: getTicketNGOName(ticket),
                        TicketID: ticket.SupportTicketNo,
                        SupportSubject: ticket.SupportTicketCategory || "Support Request",
                        UpdatedOn: todayLabel(),
                        TicketStatus: ticket.SupportTicketStatus === 1 ? "Closed" : "Open",
                        SupportUpdate: replyText,
                    });
                    if (!emailResult.success) {
                        console.error("Support update email failed:", emailResult.error);
                        toast.error('Reply saved, but the email could not be sent.');
                    }
                }
            } else {
                toast.error(res.message || 'Failed to send reply');
            }
        } catch (err) {
            console.error("Reply error:", err);
            toast.error('Error adding reply');
        } finally {
            setIsSending(false);
        }
    };

    return (
        <>
            <div onClick={isSending ? undefined : onClose} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', zIndex: 1000 }} />
            <div style={{
                position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                backgroundColor: '#fff', borderRadius: '12px', width: '100%', maxWidth: '680px',
                maxHeight: '88vh', display: 'flex', flexDirection: 'column',
                boxShadow: '0 20px 60px rgba(0,0,0,0.18)', zIndex: 1001, overflow: 'hidden'
            }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0 }}>
                    <div>
                        <div style={{ fontSize: '15px', fontWeight: 700, color: BRAND_NAVY, marginBottom: '3px' }}>Ticket Replies</div>
                        <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                            Ticket No : <span style={{ color: BRAND_ORANGE, fontWeight: 600 }}>#{ticket.SupportTicketNo}</span>
                            &nbsp;·&nbsp;Category : {ticket.SupportTicketCategory}
                        </div>
                        <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                            NGO : <span style={{ color: BRAND_NAVY, fontWeight: 600 }}>{getTicketNGOName(ticket)}</span>
                            {ticket.NGOFundName && (
                                <>
                                    &nbsp;·&nbsp;NGO Fund : <span style={{ color: BRAND_NAVY, fontWeight: 600 }}>{ticket.NGOFundName}</span>
                                </>
                            )}
                        </div>
                    </div>
                    <button onClick={onClose} disabled={isSending} style={{ background: 'none', border: 'none', width: '28px', height: '28px', borderRadius: '50%', cursor: isSending ? 'not-allowed' : 'pointer', color: '#9ca3af', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>✕</button>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', backgroundColor: '#f0f2f5' }}>
                    {originalSubject && (
                        <div style={{ marginBottom: '12px', padding: '10px 13px', borderRadius: '8px', backgroundColor: '#fff7ed', border: '1px solid #fed7aa' }}>
                            <div style={{ marginBottom: '4px', fontSize: '11px', fontWeight: 700, color: '#c2410c' }}>
                                Original issue
                            </div>
                            <p style={{ margin: 0, fontSize: '13px', color: '#111827', lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                {originalSubject}
                            </p>
                        </div>
                    )}
                    {detailLoading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {[...Array(3)].map((_, i) => <Skeleton key={i} height={60} borderRadius={8} />)}
                        </div>
                    ) : historyList.length === 0 ? (
                        <div style={{ textAlign: 'center', color: '#9ca3af', padding: '40px 20px', fontSize: '13px' }}>
                            <div style={{ fontSize: '32px', marginBottom: '8px' }}>💬</div>
                            No replies yet. Be the first to reply!
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {historyList.map((h, idx) => {
                                // Any reply with a UserID is from the admin side; customer replies have UserID 0
                                const isAdmin = Number(h.UserID ?? h.userID ?? 0) > 0;
                                const messageText = h.SupportTicketMessage || (idx === 0 ? ticket.SupportTicketSubject : '');
                                return (
                                    <div
                                        key={h.SupportTicketHistoryID || idx}
                                        style={{
                                            display: 'flex',
                                            justifyContent: isAdmin ? 'flex-end' : 'flex-start',
                                        }}
                                    >
                                        <div
                                            style={{
                                                maxWidth: '75%',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: isAdmin ? 'flex-end' : 'flex-start',
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px', flexDirection: isAdmin ? 'row-reverse' : 'row' }}>
                                                <span style={{ fontSize: '11px', fontWeight: 700, color: isAdmin ? BRAND_ORANGE : '#374151' }}>
                                                    {isAdmin ? 'Admin' : (h.SupportTicketUserName || getTicketNGOName(ticket))}
                                                </span>
                                                <span style={{ fontSize: '10px', color: '#9ca3af' }}>{h.PostedDate || h.UpdatedOn || ''}</span>
                                            </div>
                                            <div
                                                style={{
                                                    padding: '9px 13px',
                                                    borderRadius: isAdmin ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                                                    backgroundColor: isAdmin ? '#dcf8c6' : '#ffffff',
                                                    border: isAdmin ? '1px solid #cdeeb3' : '1px solid #e5e7eb',
                                                    boxShadow: '0 1px 1px rgba(0,0,0,0.06)',
                                                }}
                                            >
                                                <p style={{ margin: 0, fontSize: '13px', color: '#111827', lineHeight: 1.5, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                                                    {messageText}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {canWrite && (
                    <div style={{ padding: '14px 20px', borderTop: '1px solid #f0f0f0', backgroundColor: '#fafafa', flexShrink: 0 }}>
                        <textarea
                            value={message}
                            onChange={e => setMessage(e.target.value)}
                            placeholder="Type your reply here..."
                            disabled={isSending}
                            onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleAdd(); }}
                            style={{ width: '100%', minHeight: '76px', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '7px', fontSize: '13px', resize: 'vertical', boxSizing: 'border-box', marginBottom: '10px', outline: 'none', fontFamily: 'inherit', lineHeight: 1.5, backgroundColor: '#fff' }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button onClick={handleAdd} disabled={isSending} style={{ padding: '8px 22px', backgroundColor: BRAND_ORANGE, color: '#fff', border: 'none', borderRadius: '7px', fontWeight: 600, fontSize: '13px', cursor: isSending ? 'not-allowed' : 'pointer', opacity: isSending ? 0.7 : 1, whiteSpace: 'nowrap' }}>
                                {isSending ? 'Sending...' : 'Send Reply'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

export default function ManageSupportTickets() {
    const router = useRouter();
    const [filterText, setFilterText] = useState("");
    const [selectedCustomer, setSelectedCustomer] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("");
    const [selectedNgoFund, setSelectedNgoFund] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedRows, setSelectedRows] = useState([]);
    const [toggleCleared, setToggleCleared] = useState(false);
    const [replyTicket, setReplyTicket] = useState(null);
    const { sendEmail } = useEmailSender();

    const adminUserName = useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

    const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, { refetchOnMountOrArgChange: true, pollingInterval: 10000 });
    const pagePermission = usePagePermission(checkData);
    const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

    const adminUserID = checkData?.user?.UserID ?? 0;

    const [rowsPerPage, setRowsPerPage] = useState(() => {
        if (typeof window !== 'undefined') {
            const storageKey = getStorageKey(window.location.pathname);
            if (storageKey) {
                const stored = localStorage.getItem(storageKey);
                return stored ? parseInt(stored, 10) : 10;
            }
        }
        return 10;
    });

    const whereCondition = useMemo(() => {
        const conditions = [];
        const safeText = filterText.replace(/'/g, "''");
        if (selectedCustomer) conditions.push(`CustomerID=${selectedCustomer}`);
        if (selectedStatus !== "") conditions.push(`SupportTicketStatus=${selectedStatus}`);
        if (selectedCategory) conditions.push(`SupportTicketCategory='${selectedCategory.replace(/'/g, "''")}'`);
        if (selectedNgoFund) conditions.push(`MSTD.NGOFundID=${selectedNgoFund}`);
        if (filterText) conditions.push(`(SupportTicketSubject LIKE '%${safeText}%' OR SupportTicketCategory LIKE '%${safeText}%' OR CAST(SupportTicketNo AS VARCHAR) LIKE '%${safeText}%')`);
        return conditions.length > 0 ? ` AND ${conditions.join(" AND ")}` : "";
    }, [selectedCustomer, selectedStatus, selectedCategory, selectedNgoFund, filterText]);

    const { data: ticketResponse, refetch, isLoading, isFetching, isError } = useGetAllSupportTicketListQuery({
        pageSize: rowsPerPage,
        pageIndex: currentPage,
        whereCondition: whereCondition,
        updatedBy: ""
    }, { refetchOnMountOrArgChange: true });
    const { data: allResponse } = useGetAllSupportTicketListQuery({
        pageSize: 1000,
        pageIndex: 1,
        whereCondition: "",
        updatedBy: ""
    }, { refetchOnMountOrArgChange: false });
    const { data: filterResponse } = useGetAllSupportTicketFilterQuery();

    // useGetAllSupportTicketFilterQuery returns { success, result, ngoFund } — not { data }
    const customerOptions = useMemo(() => (filterResponse?.result || []).filter((c) => c.CustomerName), [filterResponse]);
    const ngoFundOptions = useMemo(() => filterResponse?.ngoFund || [], [filterResponse]);

    const categoryOptions = useMemo(() => {
        const cats = (allResponse?.data || []).map(t => t.SupportTicketCategory).filter(Boolean);
        return [...new Set(cats)].sort();
    }, [allResponse]);

    const [deleteSupportTicket] = useDeleteSupportTicketMutation();
    const [updateSupportTicketStatus] = useUpdateSupportTicketStatusMutation();

    useEffect(() => {
        if (isAuthCheckSuccess && !checkData?.loggedIn) router.push("/donify-admin/login");
    }, [isAuthCheckSuccess, checkData, router]);

    useEffect(() => {
        if (isPermissionsReady && !pagePermission.isLoading && pagePermission.CanRead !== 1) {
            toast.error("You do not have permission to view this page");
            router.push("/donify-admin/dashboard");
        }
    }, [isPermissionsReady, pagePermission, router]);

    const handleApiAction = async (actionPromise, successMsg, onSuccessCallback) => {
        try {
            const res = await actionPromise;
            const isSuccess = typeof res === 'object' ? res.success !== false : true;
            const msg = typeof res === 'object' ? res.message : successMsg;
            if (isSuccess) {
                toast.success(msg || successMsg);
                await onSuccessCallback?.();
                await refetch();
            } else {
                toast.error(msg || "Operation failed.");
            }
        } catch (error) {
            console.error("Action error:", error);
            toast.error("An unexpected error occurred.");
        }
    };

    const handleStatusUpdate = async (rows, targetStatus) => {
        if (pagePermission?.CanWrite !== 1) {
            toast.error("You do not have permission to update status");
            return;
        }
        const needsUpdate = rows.filter(row => row.SupportTicketStatus !== targetStatus);
        if (needsUpdate.length === 0) return toast.error(`Item Already ${STATUS_LABEL[targetStatus]}`);
        const isSingle = rows.length === 1;
        if (!confirm(`Are you sure you want to mark ${isSingle ? "this ticket" : `${needsUpdate.length} tickets`} as "${STATUS_LABEL[targetStatus]}"?`)) return;
        const actionPromise = updateSupportTicketStatus({
            whereIDData: `SupportTicketID IN (${needsUpdate.map(row => row.SupportTicketID).join(',')})`,
            whereActiveStatus: `SupportTicketStatus=${targetStatus}`,
            updatedBy: adminUserName,
        }).unwrap();
        await handleApiAction(actionPromise, "Status updated successfully.", async () => {
            if (targetStatus === 1) {
                const resolutionDate = todayLabel();
                const results = await Promise.all(
                    needsUpdate.map(async (row) => {
                        const ngoEmail = getTicketEmail(row);
                        if (!ngoEmail) return { row, skipped: true };
                        const res = await sendEmail("support_ticket_resolved", ngoEmail, {
                            NGOName: getTicketNGOName(row),
                            DonorName: getTicketNGOName(row),
                            TicketID: row.SupportTicketNo,
                            SupportSubject: row.SupportTicketCategory || "Support Request",
                            ResolutionDate: resolutionDate,
                            ResolutionDetails: "Your support request has been reviewed and marked as resolved by our support team.",
                        });
                        return { row, ...res };
                    }),
                );
                const noEmail = results.filter(r => r.skipped);
                const failed = results.filter(r => r.success === false);
                if (noEmail.length) {
                    toast.error(`No email found for: ${noEmail.map(r => getTicketNGOName(r.row)).join(", ")}`);
                }
                if (failed.length) {
                    failed.forEach(f => console.error("Resolved email failed for ticket", f.row.SupportTicketNo, f.error));
                    toast.error(`Email failed for ${failed.length} ticket(s).`);
                }
            }
            if (!isSingle) {
                setSelectedRows([]);
                setToggleCleared(prev => !prev);
            }
        });
    };

    const handleDelete = async (rows) => {
        if (pagePermission?.CanDelete !== 1) {
            toast.error("You do not have permission to delete");
            return;
        }
        if (!rows || rows.length === 0) return toast.error("No items selected");
        if (!confirm(`Are you sure you want to delete ${rows.length > 1 ? "these support tickets" : "this support ticket"}?`)) return;
        const validIds = rows.map(r => r.SupportTicketID).join(',');
        const actionPromise = deleteSupportTicket({
            whereIDData: `SupportTicketID IN (${validIds})`,
            updatedBy: adminUserName,
        }).unwrap();
        await handleApiAction(actionPromise, "Support ticket deleted successfully.", () => {
            setSelectedRows([]);
            setToggleCleared(prev => !prev);
        });
    };

    const columns = useMemo(() => [
        {
            name: "Ticket Details",
            selector: (row) => row.SupportTicketSubject,
            sortable: true,
            cell: (row) => (
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div className="user-image-none">{row.RowNumber}</div>
                    <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ fontWeight: 600 }}>{row.SupportTicketSubject}</span>
                        <span style={{ fontSize: '11px', color: '#666' }}>
                            #{row.SupportTicketNo} · {row.SupportTicketCategory || '-'}
                            {row.NGOName ? ` · ${row.NGOName}` : ''}
                            {row.NGOFundName ? ` · ${row.NGOFundName}` : ''}
                        </span>
                    </div>
                </div>
            ),
            width: "70%",
        },
        { name: "Date", selector: (row) => row.SupportTicketDate || "-", width: "130px" },
        ...(pagePermission?.CanWrite === 1 ? [
            {
                name: "Status",
                cell: (row) => (
                    <div style={{ display: "flex", alignItems: "center" }}>
                        <span style={{ color: STATUS_TEXT_COLOR[row.SupportTicketStatus] || '#6b7280' }}>
                            {STATUS_LABEL[row.SupportTicketStatus] || 'N/A'}
                        </span>
                        <button
                            className="approve-btn"
                            style={{ color: row.SupportTicketStatus === 0 ? "#16a34a" : "#f97316" }}
                            title={row.SupportTicketStatus === 0 ? "Mark as Close" : "Mark as Open"}
                            onClick={() => handleStatusUpdate([row], row.SupportTicketStatus === 0 ? 1 : 0)}
                        >
                            {row.SupportTicketStatus === 0 ? (
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M21 7L9 19l-5.5-5.5l1.41-1.41L9 16.17L19.59 5.59z" />
                                </svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                                    <path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15l-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152l2.758 3.15a1.2 1.2 0 0 1 0 1.698" />
                                </svg>
                            )}
                        </button>
                    </div>
                ),
                width: "120px",
            },
        ] : [
            {
                name: "Status",
                cell: (row) => <span style={{ color: STATUS_TEXT_COLOR[row.SupportTicketStatus] || '#6b7280' }}>{STATUS_LABEL[row.SupportTicketStatus] || 'N/A'}</span>,
                width: "120px",
            },
        ]),
        {
            name: "Reply",
            cell: (row) => (
                <button className="edit-icon" onClick={() => setReplyTicket(row)} title="View / Add Replies">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z" />
                    </svg>
                </button>
            ),
            width: "90px",
        },
    ], [pagePermission]);

    const subHeaderComponent = useMemo(() => (
        <div className="subheader-container">
            <div className="colA">
                <select value={selectedCustomer} onChange={(e) => { setSelectedCustomer(e.target.value); setCurrentPage(1); }} className="dropdown">
                    <option value="">Select Customer</option>
                    {customerOptions.map(c => <option key={c.CustomerID} value={c.CustomerID}>{c.CustomerName}</option>)}
                </select>
                <select value={selectedCategory} onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }} className="dropdown">
                    <option value="">Select Category</option>
                    {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={selectedNgoFund} onChange={(e) => { setSelectedNgoFund(e.target.value); setCurrentPage(1); }} className="dropdown">
                    <option value="">Select NGO Fund</option>
                    {ngoFundOptions.map(f => <option key={f.NGOFundID} value={f.NGOFundID}>{f.NGOFundName}</option>)}
                </select>
                <select value={selectedStatus} onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }} className="dropdown">
                    <option value="">Select Status</option>
                    <option value="0">Open</option>
                    <option value="1">Close</option>
                </select>
                <input
                    type="text"
                    placeholder="Search Tickets"
                    value={filterText}
                    onChange={(e) => { setFilterText(e.target.value); setCurrentPage(1); }}
                    className="searchinput"
                />
            </div>
        </div>
    ), [selectedCustomer, selectedCategory, selectedNgoFund, selectedStatus, filterText, customerOptions, categoryOptions, ngoFundOptions]);

    const tableData = useMemo(() => {
        if (isError || !ticketResponse?.success || !ticketResponse?.data) return [];
        return ticketResponse.data;
    }, [ticketResponse, isError]);

    const SkeletonLoader = useCallback(() => (
        <div>
            {[...Array(10)].map((_, i) => <ServiceSkeleton key={i} />)}
        </div>
    ), []);

    return (
        <main style={{ padding: "24px", position: 'relative', paddingBottom: selectedRows.length > 0 ? '94px' : '24px' }}>
            <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: "24px" }}>
                <h1 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
                    Manage Support Tickets
                </h1>
                <DataTable
                    title=""
                    columns={columns}
                    data={tableData}
                    striped
                    pagination
                    paginationServer
                    paginationTotalRows={ticketResponse?.totalRecords || ticketResponse?.data?.[0]?.RecordCount || 0}
                    highlightOnHover
                    selectableRows={pagePermission?.CanWrite === 1 || pagePermission?.CanDelete === 1}
                    onSelectedRowsChange={({ selectedRows: sRows }) => setSelectedRows(sRows)}
                    clearSelectedRows={toggleCleared}
                    selectableRowsHighlight
                    subHeader
                    subHeaderComponent={subHeaderComponent}
                    paginationRowsPerPageOptions={[10, 25, 50, 100, 500, 1000, 5000, 7000, 10000, 15000, 20000]}
                    paginationPerPage={rowsPerPage}
                    onChangeRowsPerPage={(newPerPage) => {
                        setRowsPerPage(newPerPage);
                        setCurrentPage(1);
                        const storageKey = getStorageKey(window.location.pathname);
                        if (storageKey) localStorage.setItem(storageKey, newPerPage.toString());
                    }}
                    onChangePage={(page) => setCurrentPage(page)}
                    subHeaderWrap
                    progressPending={isLoading || isFetching}
                    progressComponent={<SkeletonLoader />}
                    responsive
                    noDataComponent={
                        <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
                            {!isLoading && !isFetching && (isError ? "No record found" : (ticketResponse?.message || "No record found"))}
                        </div>
                    }
                    customStyles={customStyles}
                />

                {selectedRows.length > 0 && (pagePermission?.CanWrite === 1 || pagePermission?.CanDelete === 1) && (
                    <div style={{
                        zIndex: 1000,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: '10px',
                        padding: '10px 32px',
                        animation: 'slideUp 0.2s ease',
                    }}>
                        <span style={{ fontWeight: 600, color: '#555', fontSize: '13px', marginRight: '6px' }}>
                            {selectedRows.length} item{selectedRows.length > 1 ? 's' : ''} selected:
                        </span>
                        {pagePermission?.CanWrite === 1 && (
                            <>
                                <button
                                    onClick={() => handleStatusUpdate(selectedRows, 0)}
                                    style={{ padding: '7px 18px', background: '#f97316', color: 'white', border: 'none', borderRadius: '5px', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}
                                >
                                    Open
                                </button>
                                <button
                                    onClick={() => handleStatusUpdate(selectedRows, 1)}
                                    style={{ padding: '7px 18px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '5px', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}
                                >
                                    Close
                                </button>
                            </>
                        )}
                        {pagePermission?.CanDelete === 1 && (
                            <button
                                onClick={() => handleDelete(selectedRows)}
                                style={{ padding: '7px 18px', background: '#dc2626', color: 'white', border: 'none', borderRadius: '5px', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}
                            >
                                Delete
                            </button>
                        )}
                    </div>
                )}

                {replyTicket && (
                    <ReplyModal
                        ticket={replyTicket}
                        adminUserName={adminUserName}
                        adminUserID={adminUserID}
                        onClose={() => setReplyTicket(null)}
                        canWrite={pagePermission?.CanWrite === 1}
                    />
                )}

                <style jsx global>{`
          @keyframes slideUp {
            from { transform: translateY(100%); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
        `}</style>
            </div>
        </main>
    );
}