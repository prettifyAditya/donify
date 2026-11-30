"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  useGetTodayPushNotificationForCustomerQuery,
  useMarkNotificationAsReadMutation,
} from "@/store/backendSlice/customerAPISlice";

export default function Header() {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [userRole, setUserRole] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [markNotificationAsRead] = useMarkNotificationAsReadMutation();
  const [roleId, setRoleId] = useState<number | null>(null);

  // Fetch today's push notifications (customerID = 0 for admin view)
  const {
    data: todayNotificationsData,
    isLoading: isNotificationsLoading,
    refetch,
  } = useGetTodayPushNotificationForCustomerQuery(0, {
    pollingInterval: 30000,
    refetchOnMountOrArgChange: true,
  });

  const notifications =
    todayNotificationsData?.notification ||
    todayNotificationsData?.data?.notification ||
    (Array.isArray(todayNotificationsData?.data)
      ? todayNotificationsData.data
      : []) ||
    [];
  const isNotificationUnread = (item: any) => {
    const read = item?.IsRead ?? item?.isRead ?? item?.ISRead;
    return Number(read) !== 1;
  };
  const unreadCount = notifications.filter(isNotificationUnread).length;

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;
    if (user) {
      setUserName(user.UserFullName || "");
      setUserRole(user.RoleID === 1 ? "Super Admin" : "Admin");
      setProfileImage(user.ProfileImage || "");
      setRoleId(Number(user.RoleID));
    }
  }, []);

  const getInitials = (name: any) => {
    if (!name) return "U";
    const words = name.trim().split(" ");
    if (words.length === 1) return words[0][0].toUpperCase();
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  };

  const handleMarkNotificationAsRead = async (item: any) => {
    const notificationID =
      item.CustomerPushNotificationID ?? item.customerPushNotificationID;

    if (!notificationID) {
      toast.error("Unable to mark notification as read.");
      return;
    }
    if (!isNotificationUnread(item)) return;
    try {
      await markNotificationAsRead({
        customerPushNotificationID: notificationID,
        updatedBy: userName || "Admin",
      }).unwrap();
    } catch (error: any) {
      toast.error(
        error?.data?.message ||
          error?.data?.title ||
          error?.error ||
          error?.message ||
          "Failed to mark notification as read.",
      );
    }
  };

  const handleNotificationClick = async (item: any) => {
    setIsDrawerOpen(false);
    await handleMarkNotificationAsRead(item);
    const pageUrl = item.CustomerPushNotificationPage;
    if (!pageUrl) return;
    if (pageUrl.startsWith("http://") || pageUrl.startsWith("https://")) {
      window.location.href = pageUrl;
    } else {
      router.push(pageUrl);
    }
  };

  return (
    <>
      <link rel="stylesheet" href="/admin-assets/fonts/font.css" />
      <header>
        <div className="header-wrapper">
          <div className="colA">
            <a href="/donify-admin/dashboard" className="logo">
              <img
                src="/admin-assets/img/logo.svg"
                alt="donify"
                style={{ width: "77%" }}
              />
            </a>
          </div>
          <div className="colB">
            <ul>
              {roleId === 1 && (
                <li>
                  <div
                    className="notification-div"
                    onClick={() => {
                      refetch();
                      setIsDrawerOpen(true);
                    }}
                    style={{
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      position: "relative",
                      width: "44px",
                      height: "44px",
                      borderRadius: "50%",
                      backgroundColor: "#f1f5f9",
                      border: "1px solid #cbd5e1",
                    }}
                    title="View Notifications"
                    aria-label={`View notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
                  >
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ color: "#0f172a" }}
                    >
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path>
                      <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                    </svg>
                    {unreadCount > 0 && (
                      <span
                        style={{
                          position: "absolute",
                          top: "-3px",
                          right: "-3px",
                          minWidth: "21px",
                          height: "21px",
                          padding: "0 5px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: "9999px",
                          backgroundColor: "#dc2626",
                          color: "#ffffff",
                          border: "2px solid #ffffff",
                          boxShadow: "0 1px 4px rgba(15, 23, 42, 0.35)",
                          fontSize: "11px",
                          fontWeight: 700,
                          lineHeight: 1,
                        }}
                      >
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </div>
                </li>
              )}
              <li>
                {/* <div className="dropdown-wrap inline-flex align-center">
                                    <div className="user-ico">
                                        {profileImage ? (
                                            <img src={`/OnlineImages/AuthImages/${profileImage}`} alt={userName || "User"} className="user-image" />
                                        ) : (
                                            <div className="user-ico"><span>{getInitials(userName)}</span></div>
                                        )}
                                    </div>
                                    <div data-dropdown className="admin_de">
                                        <span className="title">{userName || "Guest"}</span>
                                        <span className="design-ekgrgb">{userRole || "Role"}</span>
                                    </div>
                                </div> */}
              </li>
              {/* <li><a href="https://www.prettifycreative.com" data-dialog="byokkl" className="logo" target="_blank"><img src="/admin-assets/img/realtydigi-logo.png" alt="" /></a></li> */}
            </ul>
          </div>
        </div>
      </header>

      {/* Backdrop Overlay */}
      {isDrawerOpen && (
        <div
          onClick={() => setIsDrawerOpen(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0, 0, 0, 0.45)",
            backdropFilter: "blur(2px)",
            zIndex: 99998,
          }}
        />
      )}

      {/* Side Drawer Modal (matches Image 1 with inline CSS) */}
      <div
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          width: "480px",
          maxWidth: "92vw",
          height: "100vh",
          backgroundColor: "#ffffff",
          boxShadow: "-4px 0 24px rgba(0, 0, 0, 0.15)",
          zIndex: 99999,
          display: "flex",
          flexDirection: "column",
          transform: isDrawerOpen ? "translateX(0)" : "translateX(100%)",
          transition: "transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
          fontFamily: "inherit",
        }}
      >
        {/* Drawer Header */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #f1f5f9",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#ffffff",
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: "18px",
              fontWeight: 700,
              color: "#0f172a",
            }}
          >
            Notifications
          </h3>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <Link
              href="/donify-admin/notifications"
              onClick={() => setIsDrawerOpen(false)}
              style={{
                backgroundColor: "#4338ca",
                color: "#ffffff",
                padding: "6px 14px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 600,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              View All
            </Link>
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "4px",
                borderRadius: "4px",
                color: "#64748b",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
              title="Close"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>

        {/* Subheader / Tabs */}
        <div
          style={{
            padding: "10px 20px 0 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            gap: "24px",
            backgroundColor: "#ffffff",
          }}
        >
          <div
            style={{
              paddingBottom: "8px",
              fontSize: "13px",
              fontWeight: 600,
              color: "#ea580c",
              borderBottom: "2px solid #ea580c",
              cursor: "default",
            }}
          >
            Notification
          </div>
        </div>

        {/* Notifications List */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "8px 0",
          }}
        >
          {isNotificationsLoading ? (
            <div
              style={{
                padding: "40px 20px",
                textAlign: "center",
                color: "#94a3b8",
                fontSize: "14px",
              }}
            >
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <div
              style={{
                padding: "60px 20px",
                textAlign: "center",
                color: "#94a3b8",
              }}
            >
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "50%",
                  backgroundColor: "#f1f5f9",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 12px auto",
                  color: "#cbd5e1",
                }}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "#64748b",
                }}
              >
                No notifications today
              </p>
              <p
                style={{
                  margin: "4px 0 0 0",
                  fontSize: "12px",
                  color: "#94a3b8",
                }}
              >
                Check back later or click View All to see past history.
              </p>
            </div>
          ) : (
            notifications.map((item: any, idx: number) => {
              const ngoName = item.NGOName || item.CustomerName || "";
              const phone = item.CustomerMobileNo || item.CustomerEmailID || "";
              const isUnread = isNotificationUnread(item);
              const rowBg = isUnread ? "#fff7ed" : "#ffffff";

              return (
                <div
                  key={item.CustomerPushNotificationID || idx}
                  onClick={() => handleNotificationClick(item)}
                  style={{
                    padding: "14px 20px",
                    borderBottom: "1px solid #f1f5f9",
                    display: "flex",
                    gap: "14px",
                    cursor: "pointer",
                    backgroundColor: rowBg,
                    transition: "background-color 0.15s ease",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.backgroundColor = isUnread
                      ? "#ffedd5"
                      : "#f8fafc")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.backgroundColor = rowBg)
                  }
                >
                  {/* Icon Column */}
                  <button
                    type="button"
                    aria-label={
                      isUnread
                        ? "Mark notification as read"
                        : "Notification already read"
                    }
                    title={isUnread ? "Mark as read" : "Read"}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      void handleMarkNotificationAsRead(item);
                    }}
                    style={{
                      flexShrink: 0,
                      width: "36px",
                      height: "36px",
                      borderRadius: "50%",
                      backgroundColor: isUnread ? "#ffedd5" : "#f1f5f9",
                      border: isUnread
                        ? "1px solid #fdba74"
                        : "1px solid #e2e8f0",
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
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M3 6.75A2.75 2.75 0 0 1 5.75 4h12.5A2.75 2.75 0 0 1 21 6.75v10.5A2.75 2.75 0 0 1 18.25 20H5.75A2.75 2.75 0 0 1 3 17.25V6.75Zm2.35.5 6.15 4.1a.75.75 0 0 0 .84 0l6.15-4.1a.75.75 0 0 0-.84-1.24L12 10.02 6.19 6.01a.75.75 0 1 0-.84 1.24Z" />
                      </svg>
                    ) : (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 9.5V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.5"></path>
                        <path d="m3 9.5 9 6 9-6"></path>
                        <path d="M3 9.5V17a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9.5"></path>
                      </svg>
                    )}
                  </button>

                  {/* Content Column */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: "8px",
                        marginBottom: "4px",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "13.5px",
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
                            fontSize: "12px",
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
                        fontSize: "12.5px",
                        color: "#475569",
                        lineHeight: "1.45",
                        marginBottom: "8px",
                        wordBreak: "break-word",
                      }}
                    >
                      {item.CustomerPushNotificationMessage}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        fontSize: "11px",
                        color: "#94a3b8",
                        gap: "6px",
                        flexWrap: "wrap",
                      }}
                    >
                      <span>
                        Sent :{" "}
                        <strong style={{ color: "#64748b", fontWeight: 500 }}>
                          {item.time_ago_description || "Just now"}
                        </strong>
                      </span>
                      {item.PostedDate && (
                        <>
                          <span style={{ color: "#cbd5e1" }}>|</span>
                          <span>
                            Delivered :{" "}
                            <strong
                              style={{ color: "#64748b", fontWeight: 500 }}
                            >
                              {item.PostedDate}
                            </strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}
