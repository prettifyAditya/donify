"use client";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { useGetAdminDashboardQuery, useGetMonthWiseReportQuery } from "@/store/backendSlice/reportSummaryAPISlice";
import { useLogoutMutation, authAPISlice, useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { useState, useMemo, useEffect } from "react";
import moment from "moment";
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
import { Line } from "react-chartjs-2"; 0
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

const DONIFY_NAVY = "#1c2f63";
const DONIFY_ORANGE = "#f97316";

const Icons = {
  Base: ({ style }) => (
    <svg style={style} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M13 2L3 14H12V22L22 10H13V2Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

const themeStyles = {
  container: { padding: "0", fontFamily: "'Outfit', sans-serif", display: "flex", flexDirection: "column", gap: "12px" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "10px" },
  miniCard: { backgroundColor: "#fff", borderRadius: "10px", padding: "12px 14px", display: "flex", flexDirection: "column", gap: "4px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", border: "1px solid #EDEDED" },
  iconBoxMini: (color, bg) => ({ width: "24px", height: "24px", borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: bg, color: color }),
};

const MiniCard = ({ label, value, color, bg, link = "#" }) => (
  <Link
    href={link}
    style={{ ...themeStyles.miniCard, textDecoration: "none", borderBottom: `3px solid ${color}`, transition: "transform 0.2s ease" }}
    onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)"; }}
    onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.05)"; }}
  >
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={themeStyles.iconBoxMini(color, bg)}><Icons.Base style={{ width: "14px", height: "14px" }} /></div>
    </div>
    <h3 style={{ color: "#1E293B", fontSize: "20px", fontWeight: "600", margin: 0 }}>{typeof value === "number" ? value.toLocaleString() : value || 0}</h3>
    <p style={{ color: "#64748B", fontSize: "10px", fontWeight: "500", margin: 0, textTransform: "uppercase" }}>{label}</p>
  </Link>
);

export default function Dashboard() {
  const router = useRouter();
  const dispatch = useDispatch();

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: 180000, // 3 minutes
    skipPollingIfUnfocused: true,
  },);

  const isAdmin = (checkData?.user?.UserID || checkData?.user?.userID) === 1;

  const { data: dashData, isLoading: dashLoading } = useGetAdminDashboardQuery();
  const { data: chartData, isLoading: chartLoading } = useGetMonthWiseReportQuery();
  const [logout] = useLogoutMutation();

  const [activeTab, setActiveTab] = useState("donates");
  const [selectedItem, setSelectedItem] = useState(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [windowWidth, setWindowWidth] = useState(1920);

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) {
      router.push("/donify-admin/login");
    }
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setWindowWidth(window.innerWidth);
      const h = () => setWindowWidth(window.innerWidth);
      window.addEventListener("resize", h);
      return () => window.removeEventListener("resize", h);
    }
  }, []);

  const incomeTotal = chartData?.currentYearArray?.reduce((a, b) => a + b, 0) || 0;

  const handleLogout = async () => {
    try {
      const result = await logout(undefined).unwrap();
      if (result.success) {
        dispatch(authAPISlice.util.updateQueryData("checkLogin", undefined, (draft) => { draft.loggedIn = false; draft.user = null; }));
        router.push("/donify-admin/login");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const allStats = useMemo(() => [
    { label: "Total Donations", value: dashData?.recentDonates?.length, color: DONIFY_ORANGE, bg: "#FFF3E0", link: "/donify-admin/customer-donate" },
    { label: "Monthly Donors", value: dashData?.recentMonthlyDonate?.length, color: DONIFY_NAVY, bg: "#E8ECF7", link: "/donify-admin/manage-donate-monthly" },
    { label: "Leads", value: dashData?.recentLeads?.length, color: DONIFY_ORANGE, bg: "#FFF3E0", link: "/donify-admin/manage-leads" },
    { label: "Upcoming Donations", value: dashData?.upCommingDonation?.length, color: DONIFY_NAVY, bg: "#E8ECF7", link: "/donify-admin/manage-donate-monthly" },
    { label: "Overdue Donations", value: dashData?.overDueDonation?.length, color: DONIFY_ORANGE, bg: "#FFF3E0", link: "/donify-admin/manage-donate-monthly" },
    { label: "Total Income", value: `₹${incomeTotal.toLocaleString()}`, color: DONIFY_NAVY, bg: "#E8ECF7", link: "/donify-admin/dashboard" },
  ], [dashData, incomeTotal]);

  const salesData = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    datasets: [
      {
        label: "Current Year",
        data: chartData?.currentYearArray || Array(12).fill(0),
        borderColor: DONIFY_ORANGE,
        backgroundColor: "rgba(249, 115, 22, 0.08)",
        tension: 0.4,
        fill: true,
        borderWidth: 2,
        pointRadius: 1,
      },
      {
        label: "Previous Year",
        data: chartData?.previousYearArray || Array(12).fill(0),
        borderColor: DONIFY_NAVY,
        backgroundColor: "rgba(28, 47, 99, 0.05)",
        tension: 0.4,
        fill: true,
        borderWidth: 2,
        pointRadius: 1,
      },
    ],
  };

  const tabDataMap = {
    donates: dashData?.recentDonates,
    monthly: dashData?.recentMonthlyDonate,
    leads: dashData?.recentLeads,
    upcoming: dashData?.upCommingDonation,
    overdue: dashData?.overDueDonation,
  };

  const activeList = tabDataMap[activeTab] || [];

  const getItemName = (item) => item.CustomerName || item.LeadFullName || item.UpdatedBy || item.CreatedBy || "Unknown";

  if (dashLoading || chartLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: "40px", height: "40px", border: "4px solid #f97316", borderRadius: "50%", borderTopColor: "transparent", animation: "spin 1s linear infinite" }} />
      </div>
    );
  }

  const isSmall = windowWidth < 1200;

  return (
    <main>
      <div className="main-wrap">
        <div style={{
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          padding: "20px 40px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "24px",
          width: "100%",
        }}>
          <div style={{ flex: 1, paddingRight: "30px" }}>
            <div className="title">
              <h4 style={{
                margin: 0,
                marginBottom: "12px",
                fontSize: "22px",
                fontWeight: 600,
                color: DONIFY_NAVY,
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}>
                Welcome to the Donify Admin Dashboard
              </h4>
            </div>
            <p style={{ margin: 0, fontSize: "14px", color: "#64748b", lineHeight: "1.6", marginBottom: "20px" }}>
              Donify is not a traditional NGO in the sense of a charity running its own programs.<br /> Donation platform or giving hub designed to connect donors.
            </p>
            <Link
              href="/"
              target="_blank"
              style={{
                padding: "8px 20px",
                backgroundColor: "transparent",
                color: DONIFY_NAVY,
                border: `1.5px solid ${DONIFY_NAVY}`,
                borderRadius: "6px",
                fontSize: "13px",
                fontWeight: 500,
                cursor: "pointer",
                transition: "all 0.3s ease",
              }}
              onMouseEnter={(e) => { e.target.style.backgroundColor = DONIFY_NAVY; e.target.style.color = "#ffffff"; }}
              onMouseLeave={(e) => { e.target.style.backgroundColor = "transparent"; e.target.style.color = DONIFY_NAVY; }}
            >
              View Website
            </Link>
            <button
              onClick={handleLogout}
              style={{
                padding: "8px 20px",
                marginLeft: "12px",
                backgroundColor: DONIFY_ORANGE,
                color: "white",
                border: `1.5px solid ${DONIFY_ORANGE}`,
                borderRadius: "6px",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                transition: "all 0.3s ease",
              }}
            >
              Logout
            </button>
          </div>
          <div style={{ flex: "0 0 auto" }}>
            <img
              src="https://freesvg.org/img/1423366113.png"
              alt="Man with laptop illustration"
              style={{ width: "138px", height: "auto", display: "block" }}
            />
          </div>
        </div>

        {isAdmin && (
          <div style={themeStyles.container}>
            <div style={{ ...themeStyles.grid, gridTemplateColumns: isSmall ? "repeat(auto-fit, minmax(150px, 1fr))" : "repeat(6, 1fr)" }}>
              {allStats.map((s, i) => <MiniCard key={i} {...s} />)}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: isSmall ? "1fr" : "8fr 4fr", gap: "12px" }}>
              <div style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "16px", border: "1px solid #EDEDED", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                  <h4 style={{ margin: 0, fontSize: "14px", color: "#64748B", fontWeight: "500" }}>Annual Donation Statistics</h4>
                  <div style={{ fontSize: "18px", fontWeight: "600", color: DONIFY_ORANGE }}>₹{incomeTotal.toLocaleString()}</div>
                </div>
                <div style={{ height: "300px" }}>
                  <Line
                    data={salesData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      animation: false,
                      plugins: { legend: { display: true, position: "bottom", labels: { boxWidth: 10, font: { size: 11 } } } },
                      scales: { x: { grid: { display: false } }, y: { grid: { borderDash: [5, 5] } } },
                    }}
                  />
                </div>
              </div>

              <div style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "16px", border: "1px solid #EDEDED", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                  <h4 style={{ margin: 0, color: "#1E293B", fontSize: "14px", fontWeight: "500" }}>Recent Interactions</h4>
                </div>
                <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", marginBottom: "14px" }}>
                  {[
                    { key: "donates", label: "Donations" },
                    { key: "monthly", label: "Monthly" },
                    { key: "leads", label: "Leads" },
                    { key: "upcoming", label: "Upcoming" },
                    { key: "overdue", label: "Overdue" },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      style={{
                        border: "none",
                        background: activeTab === tab.key ? DONIFY_ORANGE : "#F1F5F9",
                        color: activeTab === tab.key ? "#fff" : "#64748B",
                        padding: "5px 10px",
                        borderRadius: "6px",
                        fontWeight: "500",
                        fontSize: "10px",
                        cursor: "pointer",
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div style={{ maxHeight: "310px", overflowY: "auto", paddingRight: "4px" }}>
                  {activeList.length === 0 && (
                    <div style={{ textAlign: "center", color: "#9ca3af", fontSize: "12px", padding: "30px 0" }}>No records found</div>
                  )}
                  {activeList.map((item, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #F1F5F9" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div style={{ width: "36px", height: "36px", borderRadius: "50%", backgroundColor: DONIFY_NAVY, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: "600", color: "#fff", flexShrink: 0 }}>
                          {getItemName(item).split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <div style={{ fontSize: "12px", fontWeight: "600", color: "#1E293B" }}>{getItemName(item)}</div>
                            {item.LeadType && <span style={{ fontSize: "9px", background: "#FFF3E0", color: DONIFY_ORANGE, padding: "1px 6px", borderRadius: "4px", whiteSpace: "nowrap" }}>{item.LeadType}</span>}
                            {item.CustomerDonateType && <span style={{ fontSize: "9px", background: "#FFF3E0", color: DONIFY_ORANGE, padding: "1px 6px", borderRadius: "4px", whiteSpace: "nowrap" }}>{item.CustomerDonateType}</span>}
                          </div>
                          {(item.CustomerEmailID || item.LeadEmailID) && <div style={{ fontSize: "10px", color: "#64748B" }}>{item.CustomerEmailID || item.LeadEmailID}</div>}
                          {item.OrderTotalAmount !== undefined && <div style={{ fontSize: "10px", color: DONIFY_NAVY, fontWeight: "600" }}>₹{item.OrderTotalAmount}</div>}
                        </div>
                      </div>
                      <button
                        onClick={() => { setSelectedItem(item); setIsPopupOpen(true); }}
                        style={{ border: "none", background: DONIFY_NAVY, color: "#fff", padding: "5px 12px", borderRadius: "6px", fontWeight: "500", fontSize: "10px", cursor: "pointer" }}
                      >
                        View
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {isPopupOpen && selectedItem && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div style={{ backgroundColor: "#fff", padding: "24px", borderRadius: "16px", width: "90%", maxWidth: "420px", boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}>
            <h3 style={{ margin: "0 0 16px 0", fontSize: "18px", fontWeight: "600", color: DONIFY_NAVY }}>
              {activeTab === "leads" ? "Enquiry" : activeTab === "monthly" ? "Monthly Donor" : activeTab === "upcoming" ? "Upcoming Donation" : activeTab === "overdue" ? "Overdue Donation" : "Donation"} Details
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px" }}>
              <p><strong>Name:</strong> {getItemName(selectedItem)}</p>
              {(selectedItem.CustomerEmailID || selectedItem.LeadEmailID) && <p><strong>Email:</strong> {selectedItem.CustomerEmailID || selectedItem.LeadEmailID}</p>}
              {(selectedItem.CustomerMobileNo || selectedItem.LeadMobileNo) && <p><strong>Phone:</strong> {selectedItem.CustomerMobileNo || selectedItem.LeadMobileNo}</p>}
              {activeTab === "donates" && (
                <>
                  <p><strong>Order No:</strong> {selectedItem.OrderNo}</p>
                  <p><strong>For:</strong> {selectedItem.CustomerDonateFor}</p>
                  <p><strong>Type:</strong> {selectedItem.CustomerDonateType}</p>
                  <p><strong>Amount:</strong> ₹{selectedItem.OrderTotalAmount}</p>
                  <p><strong>Tran ID:</strong> {selectedItem.TransactionID}</p>
                  <p><strong>Status:</strong> <span style={{ color: selectedItem.TransactionStatus === "Success" ? "green" : "red" }}>{selectedItem.TransactionStatus}</span></p>
                  <p><strong>Date:</strong> {selectedItem.OrderDate}</p>
                </>
              )}
              {(activeTab === "monthly" || activeTab === "upcoming" || activeTab === "overdue") && (
                <>
                  <p><strong>Cause:</strong> {selectedItem.MonthlyDonorName}</p>
                  <p><strong>Amount:</strong> ₹{selectedItem.OrderTotalAmount} / month</p>
                  <p><strong>Billing Day:</strong> {selectedItem.CustomerMonthlyDonorDate}</p>
                  <p><strong>Start Date:</strong> {selectedItem.CustomerMonthlyDonorStartDate}</p>
                  <p><strong>End Date:</strong> {selectedItem.CustomerMonthlyDonorEndDate || "Ongoing"}</p>
                  <p><strong>Auto Renew:</strong> <span style={{ color: selectedItem.CustomerMonthlyDonorAutoRenew === 1 ? "green" : "red" }}>{selectedItem.CustomerMonthlyDonorAutoRenew === 1 ? "Yes" : "No"}</span></p>
                  <p><strong>Created By:</strong> {selectedItem.CreatedBy}</p>
                  <p><strong>Created On:</strong> {selectedItem.CreatedOn}</p>
                </>
              )}
              {activeTab === "leads" && (
                <>
                  <p><strong>Type:</strong> <span style={{ background: "#FFF3E0", color: DONIFY_ORANGE, padding: "2px 8px", borderRadius: "4px", fontSize: "11px" }}>{selectedItem.LeadType || "N/A"}</span></p>
                  <p><strong>City:</strong> {selectedItem.LeadFor || "N/A"}</p>
                  <p><strong>Location:</strong> {selectedItem.LeadLocation || "N/A"}</p>
                  <p><strong>Date:</strong> {moment(selectedItem.PostedDate).format("DD MMM YYYY, hh:mm A")}</p>
                  <p><strong>Page URL:</strong> <a href={selectedItem.PageUrl} target="_blank" rel="noopener noreferrer" style={{ color: DONIFY_ORANGE, wordBreak: "break-all" }}>{selectedItem.PageUrl || "N/A"}</a></p>
                  <p><strong>Message:</strong> {selectedItem.LeadMessage || "N/A"}</p>
                </>
              )}
            </div>
            <button
              onClick={() => { setIsPopupOpen(false); setSelectedItem(null); }}
              style={{ marginTop: "20px", width: "100%", padding: "10px", background: DONIFY_NAVY, color: "#fff", border: "none", borderRadius: "10px", fontWeight: "500", cursor: "pointer" }}
            >
              Close
            </button>
          </div>
        </div>
      )}
      <style jsx global>{` @keyframes spin { to { transform: rotate(360deg); } } `}</style>
    </main>
  );
}