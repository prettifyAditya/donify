'use client';
export const dynamic = 'force-dynamic';
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
    useGetAllPushNotificationForCustomerQuery,
    useMarkNotificationAsReadMutation,
} from "@/store/backendSlice/customerAPISlice";

const isNotificationUnread = (item) => {
    const read = item?.IsRead ?? item?.isRead ?? item?.ISRead;
    return Number(read) !== 1;
};

export default function AllNotificationsPage() {
    const router = useRouter();
    const [searchKeyword, setSearchKeyword] = useState("");
    const [selectedNgo, setSelectedNgo] = useState("");
    const [selectedUser, setSelectedUser] = useState("");
    const [markNotificationAsRead] = useMarkNotificationAsReadMutation();

    const { data: allNotificationsData, isLoading, isError, refetch } = useGetAllPushNotificationForCustomerQuery(0, {
        refetchOnMountOrArgChange: true,
        pollingInterval: 30000,
    });

    const notifications =
        allNotificationsData?.notification ||
        allNotificationsData?.data?.notification ||
        (Array.isArray(allNotificationsData?.data) ? allNotificationsData.data : []) ||
        [];
    const ngoList = allNotificationsData?.ngo || allNotificationsData?.data?.ngo || [];

    const userOptions = useMemo(() => {
        const map = new Map();
        notifications.forEach((n) => {
            const identifier = n.CustomerMobileNo || n.CustomerEmailID;
            if (identifier && !map.has(identifier)) {
                const displayName = n.NGOName || n.CustomerName || '';
                map.set(identifier, {
                    value: identifier,
                    label: n.CustomerMobileNo ? `${n.CustomerMobileNo} (${n.CustomerEmailID || displayName || 'User'})` : (displayName ? `${n.CustomerEmailID} (${displayName})` : n.CustomerEmailID),
                });
            }
        });
        return Array.from(map.values());
    }, [notifications]);

    const ngoOptions = useMemo(() => {
        const map = new Map();
        ngoList.forEach((ngo) => {
            if (ngo.NGOName && !map.has(ngo.NGOName)) {
                map.set(ngo.NGOName, ngo.NGOName);
            }
        });
        notifications.forEach((n) => {
            if (n.NGOName && !map.has(n.NGOName)) {
                map.set(n.NGOName, n.NGOName);
            }
        });
        return Array.from(map.values());
    }, [ngoList, notifications]);

    const filteredNotifications = useMemo(() => {
        return notifications.filter((item) => {
            if (searchKeyword.trim()) {
                const q = searchKeyword.toLowerCase().trim();
                const titleMatch = (item.CustomerPushNotificationTitle || "").toLowerCase().includes(q);
                const msgMatch = (item.CustomerPushNotificationMessage || "").toLowerCase().includes(q);
                const ngoMatch = (item.NGOName || item.CustomerName || "").toLowerCase().includes(q);
                const mobileMatch = (item.CustomerMobileNo || "").toLowerCase().includes(q);
                const emailMatch = (item.CustomerEmailID || "").toLowerCase().includes(q);
                if (!titleMatch && !msgMatch && !ngoMatch && !mobileMatch && !emailMatch) {
                    return false;
                }
            }

            if (selectedNgo) {
                if ((item.NGOName || "").toLowerCase() !== selectedNgo.toLowerCase()) {
                    return false;
                }
            }

            if (selectedUser) {
                const matchMobile = String(item.CustomerMobileNo || "") === selectedUser;
                const matchEmail = String(item.CustomerEmailID || "").toLowerCase() === selectedUser.toLowerCase();
                if (!matchMobile && !matchEmail) {
                    return false;
                }
            }

            return true;
        });
    }, [notifications, searchKeyword, selectedNgo, selectedUser]);

    const handleMarkNotificationAsRead = async (item) => {
        const notificationID =
            item.CustomerPushNotificationID ?? item.customerPushNotificationID;
        if (!notificationID || !isNotificationUnread(item)) return;
        try {
            await markNotificationAsRead({
                customerPushNotificationID: notificationID,
                updatedBy: "Admin",
            }).unwrap();
            refetch();
        } catch (error) {
            toast.error(
                error?.data?.message ||
                error?.data?.title ||
                error?.error ||
                error?.message ||
                "Failed to mark notification as read."
            );
        }
    };

    const handleItemClick = async (item) => {
        await handleMarkNotificationAsRead(item);
        const pageUrl = item.CustomerPushNotificationPage;
        if (!pageUrl) return;
        if (pageUrl.startsWith("http://") || pageUrl.startsWith("https://")) {
            window.location.href = pageUrl;
        } else {
            router.push(pageUrl);
        }
    };

    const hasActiveFilters = Boolean(searchKeyword || selectedNgo || selectedUser);

    const clearFilters = () => {
        setSearchKeyword("");
        setSelectedNgo("");
        setSelectedUser("");
    };

    return (
        <div style={{ flex: 1, padding: "24px 32px", minHeight: "100vh", backgroundColor: "#f8fafc", boxSizing: "border-box", marginTop: "68px" }}>
            <div
                style={{
                    backgroundColor: "#ffffff",
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                    padding: "24px 28px",
                    margin: "0 auto",
                    overflow: "auto",
                    height: "82vh"
                }}
            >
                {/* Header & Filter Bar */}
                <div
                    style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "16px",
                        paddingBottom: "20px",
                        borderBottom: "1px solid #f1f5f9",
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, color: "#0f172a" }}>
                            Notifications
                        </h1>
                        <span
                            style={{
                                backgroundColor: "#f1f5f9",
                                color: "#475569",
                                fontSize: "12px",
                                fontWeight: 600,
                                padding: "3px 10px",
                                borderRadius: "12px",
                            }}
                        >
                            {filteredNotifications.length} Total
                        </span>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px" }}>
                        <div style={{ position: "relative", minWidth: "220px" }}>
                            <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#94a3b8"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }}
                            >
                                <circle cx="11" cy="11" r="8"></circle>
                                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                            </svg>
                            <input
                                type="text"
                                placeholder="Search Keyword"
                                value={searchKeyword}
                                onChange={(e) => setSearchKeyword(e.target.value)}
                                style={{
                                    width: "100%",
                                    padding: "8px 12px 8px 36px",
                                    fontSize: "13px",
                                    border: "1px solid #e2e8f0",
                                    borderRadius: "6px",
                                    outline: "none",
                                    boxSizing: "border-box",
                                    color: "#1e293b",
                                    backgroundColor: "#ffffff",
                                }}
                            />
                        </div>

                        <select
                            value={selectedNgo}
                            onChange={(e) => setSelectedNgo(e.target.value)}
                            style={{
                                padding: "8px 12px",
                                fontSize: "13px",
                                border: "1px solid #e2e8f0",
                                borderRadius: "6px",
                                outline: "none",
                                color: selectedNgo ? "#0f172a" : "#64748b",
                                backgroundColor: "#ffffff",
                                minWidth: "160px",
                                cursor: "pointer",
                            }}
                        >
                            <option value="">Select NGO</option>
                            {ngoOptions.map((ngo) => (
                                <option key={ngo} value={ngo}>
                                    {ngo}
                                </option>
                            ))}
                        </select>

                        <select
                            value={selectedUser}
                            onChange={(e) => setSelectedUser(e.target.value)}
                            style={{
                                padding: "8px 12px",
                                fontSize: "13px",
                                border: "1px solid #e2e8f0",
                                borderRadius: "6px",
                                outline: "none",
                                color: selectedUser ? "#0f172a" : "#64748b",
                                backgroundColor: "#ffffff",
                                minWidth: "160px",
                                cursor: "pointer",
                            }}
                        >
                            <option value="">Select User</option>
                            {userOptions.map((u) => (
                                <option key={u.value} value={u.value}>
                                    {u.label}
                                </option>
                            ))}
                        </select>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                style={{
                                    padding: "8px 12px",
                                    fontSize: "12.5px",
                                    fontWeight: 600,
                                    color: "#ef4444",
                                    backgroundColor: "#fee2e2",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                }}
                            >
                                Reset Filters
                            </button>
                        )}
                    </div>
                </div>

                {/* Timeline Content */}
                <div style={{ marginTop: "24px" }}>
                    {isLoading ? (
                        <div style={{ padding: "60px 0", textAlign: "center", color: "#94a3b8", fontSize: "14px" }}>
                            Loading all notifications...
                        </div>
                    ) : isError ? (
                        <div style={{ padding: "40px 0", textAlign: "center", color: "#ef4444" }}>
                            Failed to load notifications. Please try again.
                            <div style={{ marginTop: "12px" }}>
                                <button
                                    type="button"
                                    onClick={() => refetch()}
                                    style={{
                                        padding: "6px 14px",
                                        background: "#ea580c",
                                        color: "#fff",
                                        border: "none",
                                        borderRadius: "4px",
                                        cursor: "pointer",
                                    }}
                                >
                                    Retry
                                </button>
                            </div>
                        </div>
                    ) : filteredNotifications.length === 0 ? (
                        <div style={{ padding: "80px 20px", textAlign: "center", color: "#94a3b8" }}>
                            <div
                                style={{
                                    width: "56px",
                                    height: "56px",
                                    borderRadius: "50%",
                                    backgroundColor: "#f1f5f9",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    margin: "0 auto 16px auto",
                                    color: "#cbd5e1",
                                }}
                            >
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                                </svg>
                            </div>
                            <p style={{ margin: 0, fontSize: "16px", fontWeight: 600, color: "#475569" }}>
                                No notifications found
                            </p>
                            <p style={{ margin: "6px 0 0 0", fontSize: "13px", color: "#94a3b8" }}>
                                {hasActiveFilters ? "Try adjusting your filters or search keyword." : "There are currently no notifications recorded."}
                            </p>
                        </div>
                    ) : (
                        <div style={{ position: "relative", paddingLeft: "28px" }}>
                            {/* Vertical timeline line */}
                            <div
                                style={{
                                    position: "absolute",
                                    top: "14px",
                                    bottom: "14px",
                                    left: "6px",
                                    width: "2px",
                                    backgroundColor: "#fed7aa",
                                }}
                            />

                            {filteredNotifications.map((item, idx) => {
                                const ngoName = item.NGOName || item.CustomerName || "";
                                const phone = item.CustomerMobileNo || item.CustomerEmailID || "";
                                const pageUrl = item.CustomerPushNotificationPage;
                                const isUnread = isNotificationUnread(item);
                                const rowBg = isUnread ? "#fff7ed" : "#ffffff";
                                return (
                                    <div
                                        key={item.CustomerPushNotificationID || idx}
                                        style={{
                                            position: "relative",
                                            paddingBottom: idx === filteredNotifications.length - 1 ? "0px" : "28px",
                                        }}
                                    >
                                        {/* Timeline Dot */}
                                        <div
                                            style={{
                                                position: "absolute",
                                                top: "12px",
                                                left: "-28px",
                                                width: "14px",
                                                height: "14px",
                                                borderRadius: "50%",
                                                backgroundColor: isUnread ? "#ea580c" : "#cbd5e1",
                                                border: "2.5px solid #ffffff",
                                                boxShadow: `0 0 0 2px ${isUnread ? "#ea580c" : "#cbd5e1"}`,
                                                zIndex: 2,
                                            }}
                                        />

                                        {/* Timeline Entry Card */}
                                        <div
                                            onClick={() => handleItemClick(item)}
                                            style={{
                                                display: "flex",
                                                gap: "16px",
                                                padding: "16px 20px",
                                                borderRadius: "8px",
                                                border: isUnread ? "1px solid #fed7aa" : "1px solid #f1f5f9",
                                                backgroundColor: rowBg,
                                                transition: "all 0.2s ease",
                                                cursor: "pointer",
                                                boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.backgroundColor = isUnread ? "#ffedd5" : "#f8fafc";
                                                e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.05)";
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.backgroundColor = rowBg;
                                                e.currentTarget.style.boxShadow = "0 1px 2px rgba(0,0,0,0.02)";
                                            }}
                                        >
                                            {/* Read status icon (clickable mark-as-read) */}
                                            <button
                                                type="button"
                                                aria-label={isUnread ? "Mark notification as read" : "Notification already read"}
                                                title={isUnread ? "Mark as read" : "Read"}
                                                onClick={(event) => {
                                                    event.preventDefault();
                                                    event.stopPropagation();
                                                    handleMarkNotificationAsRead(item);
                                                }}
                                                style={{
                                                    flexShrink: 0,
                                                    width: "36px",
                                                    height: "36px",
                                                    borderRadius: "50%",
                                                    backgroundColor: isUnread ? "#ffedd5" : "#f1f5f9",
                                                    border: isUnread ? "1px solid #fdba74" : "1px solid #e2e8f0",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    color: isUnread ? "#ea580c" : "#94a3b8",
                                                    marginTop: "2px",
                                                    padding: 0,
                                                    cursor: isUnread ? "pointer" : "default",
                                                }}
                                            >
                                                {isUnread ? (
                                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                                        <path d="M3 6.75A2.75 2.75 0 0 1 5.75 4h12.5A2.75 2.75 0 0 1 21 6.75v10.5A2.75 2.75 0 0 1 18.25 20H5.75A2.75 2.75 0 0 1 3 17.25V6.75Zm2.35.5 6.15 4.1a.75.75 0 0 0 .84 0l6.15-4.1a.75.75 0 0 0-.84-1.24L12 10.02 6.19 6.01a.75.75 0 1 0-.84 1.24Z" />
                                                    </svg>
                                                ) : (
                                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M3 9.5V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.5"></path>
                                                        <path d="m3 9.5 9 6 9-6"></path>
                                                        <path d="M3 9.5V17a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9.5"></path>
                                                    </svg>
                                                )}
                                            </button>

                                            {/* Content Area */}
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        alignItems: "flex-start",
                                                        justifyContent: "space-between",
                                                        gap: "12px",
                                                        marginBottom: "6px",
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            fontSize: "14px",
                                                            fontWeight: isUnread ? 700 : 500,
                                                            color: isUnread ? "#0f172a" : "#64748b",
                                                            lineHeight: "1.3",
                                                        }}
                                                    >
                                                        {item.CustomerPushNotificationTitle || "Notification"}
                                                    </div>

                                                    {(ngoName || phone) && (
                                                        <div
                                                            style={{
                                                                fontSize: "12.5px",
                                                                fontWeight: 600,
                                                                color: "#2563eb",
                                                                whiteSpace: "nowrap",
                                                                textAlign: "right",
                                                                flexShrink: 0,
                                                            }}
                                                        >
                                                            {ngoName}
                                                            {ngoName && phone ? " | " : ""}
                                                            {phone}
                                                        </div>
                                                    )}
                                                </div>

                                                <div
                                                    style={{
                                                        fontSize: "13px",
                                                        color: "#475569",
                                                        lineHeight: "1.5",
                                                        marginBottom: "10px",
                                                        wordBreak: "break-word",
                                                    }}
                                                >
                                                    {item.CustomerPushNotificationMessage}
                                                </div>

                                                <div
                                                    style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        fontSize: "11.5px",
                                                        color: "#94a3b8",
                                                        gap: "8px",
                                                        flexWrap: "wrap",
                                                    }}
                                                >
                                                    <span>
                                                        Sent : <strong style={{ color: "#64748b", fontWeight: 500 }}>{item.time_ago_description || "Just now"}</strong>
                                                    </span>
                                                    {item.PostedDate && (
                                                        <>
                                                            <span style={{ color: "#cbd5e1" }}>|</span>
                                                            <span>
                                                                Delivered : <strong style={{ color: "#64748b", fontWeight: 500 }}>{item.PostedDate}</strong>
                                                            </span>
                                                        </>
                                                    )}
                                                    {pageUrl && (
                                                        <>
                                                            <span style={{ color: "#cbd5e1" }}>|</span>
                                                            <span style={{ color: "#ea580c", fontWeight: 600 }}>
                                                                View details &rarr;
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}