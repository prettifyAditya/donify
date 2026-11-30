"use client";
import React, { useState, useMemo, useRef, useEffect } from "react";
import Image from "next/image";
import SupportTicketTable from "./DonationTable";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import Loader from "@/components/frontendcomponents/atoms/Loader";
import { useEmailSender, ADMIN_EMAIL } from "@/utils/email";
import { useSaveNewCustomerPushNotificationMutation } from "@/store/backendSlice/customerAPISlice";
import { useGetNGOByIDQuery } from "@/store/backendSlice/ngoAPISlice";
import {
  useGetAllSupportTicketByCustomerIDQuery,
  useAddSupportTicketNoMutation,
  useAddSupportTicketMutation,
  useGetAllSupportBySupportTicketNoQuery,
} from "@/store/backendSlice/supportTicketAPISlice";
import {
  useAddSupportTicketHistoryMutation,
  useUpdateSupportTicketHistoryMutation,
  useUpdateSupportTicketHistoryAdminMutation,
} from "@/store/backendSlice/supportTicketHistoryAPISlice";
import CustomDatePicker from "@/components/frontendcomponents/atoms/CustomDatePicker";

const parseDMY = (str) => {
  if (!str) return null;
  if (str instanceof Date) return isNaN(str.getTime()) ? null : str;
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) return parsed;

  const parts = String(str).split(/[-/\s]/);
  if (parts.length >= 3) {
    const d = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const y = parseInt(parts[2], 10);
    if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
      const date = new Date(y, m, d);
      if (!isNaN(date.getTime())) return date;
    }
  }
  return null;
};

const CATEGORY_OPTIONS = [
  "Donation Issue",
  "Payment & Billing",
  "Account & Login",
  "NGO Inquiry",
  "Technical Support",
  "Core Infrastructure",
  "Fundraising & Campaigns",
  "Other",
];

const todayLabel = () =>
  new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

// ─── Shared notifier: admin email + customer push notification ────────────────
// Every step is wrapped in try/catch so a failed notification never blocks the ticket.
function useTicketNotifier(user) {
  const { sendEmail } = useEmailSender();
  const [saveCustomerPush] = useSaveNewCustomerPushNotificationMutation();
  const ngoID = user?.NGOName || null;
  const { data: ngoResponse, refetch: refetchNGO } = useGetNGOByIDQuery(ngoID, {
    skip: !ngoID,
    refetchOnMountOrArgChange: true,
  });

  // Admin mail address (comes from @/utils/email)
  const adminMail = ADMIN_EMAIL;

  const getUserInfo = () => ({
    name: user?.CustomerName || user?.customerName || "Donor",
    ngoName:
      user?.NgoName ||
      user?.ngoName ||
      user?.CustomerNGOName ||
      "",
    email: user?.CustomerEmailID || user?.customerEmailID || "",
    phone: user?.CustomerMobileNo || user?.customerMobileNo || "",
    customerID: Number(user?.CustomerID || user?.customerID || 0),
  });

  // Email to the admin team (sent to ADMIN_EMAIL, ticket ID included)
  const notifyAdminByEmail = async (type, data) => {
    try {
      if (!adminMail) {
        console.error("Admin support email skipped: ADMIN_EMAIL is not set");
        return;
      }

      const { name, email, phone } = getUserInfo();
      let ngoName = ngoResponse?.data?.NGOName || getUserInfo().ngoName;
      if (!ngoName && ngoID) {
        const refreshedNGO = await refetchNGO();
        ngoName = refreshedNGO?.data?.data?.NGOName || "";
      }
      const ticketId = String(data?.TicketID ?? "");

      const result = await sendEmail(type, adminMail, {
        DonorName: name,
        DonorEmail: email,
        DonorPhone: phone,
        RequestDate: todayLabel(),
        ...data,
        NGOName: ngoName,
        TicketID: ticketId,
        TicketNo: ticketId,
        SupportTicketNo: ticketId,
      });

      if (!result?.success) {
        console.error("Admin support email failed:", result?.error);
      }
    } catch (err) {
      console.error("Admin support email failed:", err);
    }
  };

  // Push notification saved for the customer
  const sendPush = async (title, message) => {
    try {
      const { customerID } = getUserInfo();
      if (!customerID) return;
      await saveCustomerPush({
        customerID,
        customerPushNotificationTitle: title,
        customerPushNotificationMessage: message,
        customerPushNotificationPage:
          "https://www.donify.in/my-support-tickets",
      }).unwrap();
    } catch (err) {
      console.error("Support push notification failed:", err);
    }
  };

  return { sendEmail, adminMail, getUserInfo, notifyAdminByEmail, sendPush };
}

// ─── Add Support Ticket Modal ───────────────────────────────────────────────────
function AddTicketModal({
  isOpen,
  onClose,
  user,
  ngoFundList = [],
  onTicketCreated,
}) {
  const [category, setCategory] = useState("");
  const [subject, setSubject] = useState("");
  const [ngoFundID, setNgoFundID] = useState(""); // optional
  const [errors, setErrors] = useState({});
  // Covers the WHOLE submit flow: ticket no + save + emails + push, until the success toast
  const [isProcessing, setIsProcessing] = useState(false);

  const { getUserInfo, notifyAdminByEmail, sendPush } = useTicketNotifier(user);

  const [addSupportTicketNo, { isLoading: isGeneratingNo }] =
    useAddSupportTicketNoMutation();
  const [addSupportTicket, { isLoading: isSubmittingTicket }] =
    useAddSupportTicketMutation();

  const isSubmitting = isGeneratingNo || isSubmittingTicket || isProcessing;

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape" && !isProcessing) onClose();
    };
    if (isOpen) document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose, isProcessing]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!category.trim()) errs.category = "Please select a category";
    if (!subject.trim()) errs.subject = "Please enter a subject";

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setIsProcessing(true);
    try {
      const userIdentifier = String(user?.CustomerID || "1");

      // Step 1: Generate Ticket Number FIRST
      const ticketNoRes = await addSupportTicketNo(userIdentifier).unwrap();
      let generatedNo = "";
      if (
        ticketNoRes?.supportTicketNo !== undefined &&
        ticketNoRes?.supportTicketNo !== null
      ) {
        generatedNo = String(ticketNoRes.supportTicketNo);
      } else if (
        ticketNoRes?.SupportTicketNo !== undefined &&
        ticketNoRes?.SupportTicketNo !== null
      ) {
        generatedNo = String(ticketNoRes.SupportTicketNo);
      } else if (
        typeof ticketNoRes === "string" ||
        typeof ticketNoRes === "number"
      ) {
        generatedNo = String(ticketNoRes);
      } else if (ticketNoRes?.data) {
        if (typeof ticketNoRes.data === "object") {
          generatedNo = String(
            ticketNoRes.data.supportTicketNo ||
            ticketNoRes.data.SupportTicketNo ||
            ticketNoRes.data,
          );
        } else {
          generatedNo = String(ticketNoRes.data);
        }
      }

      if (!generatedNo) {
        generatedNo = "ST" + Math.floor(100000 + Math.random() * 900000);
      }

      // Step 2: Submit Support Ticket with generated Ticket Number
      const payload = {
        CustomerID: user?.CustomerID || 1,
        SupportTicketNo: generatedNo,
        SupportTicketCategory: category,
        SupportTicketSubject: subject,
        SupportTicketStatus: 0,
        CreatedBy: userIdentifier,
        UpdatedBy: userIdentifier,
        ...(ngoFundID ? { NGOFundID: Number(ngoFundID) } : {}),
      };

      await addSupportTicket(payload).unwrap();

      const relatedFund = ngoFundList.find(
        (f) => String(f.NGOFundID) === String(ngoFundID),
      );

      // Step 3: Mail the admin (ADMIN_EMAIL) with the ticket ID
      await notifyAdminByEmail("admin_support_ticket_created", {
        TicketID: generatedNo,
        Category: category,
        FundName: relatedFund?.NGOFundName || "",
        SupportMessage: subject,
      });

      // Step 4: Push notification to the customer
      await sendPush(
        "Support Ticket Created",
        `Your support ticket #${generatedNo} (${category}) has been received. Our team will get back to you soon.`,
      );

      toast.success("Support ticket created successfully!");
      setCategory("");
      setSubject("");
      setNgoFundID("");
      setErrors({});
      onClose();
      if (onTicketCreated) onTicketCreated();
    } catch (err) {
      console.error("Failed to create ticket:", err);
      toast.error(
        err?.data?.message ||
        err?.message ||
        "Failed to create support ticket.",
      );
    } finally {
      // Loader hides only after everything above (including the success toast) is done
      setIsProcessing(false);
    }
  };

  return (
    <>
      {/* Full-screen loader: stays on until the success / error toast */}
      <Loader show={isProcessing} />

      {/* Backdrop */}
      <div
        onClick={isProcessing ? undefined : onClose}
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(0,0,0,0.5)",
          zIndex: 1000,
          backdropFilter: "blur(2px)",
        }}
      />

      {/* Modal Box */}
      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          backgroundColor: "#fff",
          borderRadius: "14px",
          width: "90%",
          maxWidth: "540px",
          boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
          zIndex: 1001,
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "18px 24px",
            borderBottom: "1px solid #f0f0f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            backgroundColor: "#fff",
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: "18px",
              fontWeight: 700,
              color: "#1e293b",
            }}
          >
            Raise Support Ticket
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            style={{
              background: "none",
              border: "none",
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              cursor: isProcessing ? "not-allowed" : "pointer",
              color: "#64748b",
              fontSize: "18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: "24px" }}>
          <div style={{ marginBottom: "18px" }}>
            <label
              style={{
                display: "block",
                fontSize: "13px",
                fontWeight: 600,
                color: "#334155",
                marginBottom: "6px",
              }}
            >
              Category <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                if (errors.category) setErrors({ ...errors, category: null });
              }}
              className="form-control"
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: "8px",
                border: `1px solid ${errors.category ? "#ef4444" : "#cbd5e1"}`,
                fontSize: "14px",
                color: "#1e293b",
                outline: "none",
                backgroundColor: "#f8fafc",
              }}
            >
              <option value="">Select Category</option>
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <span
                style={{
                  fontSize: "12px",
                  color: "#ef4444",
                  marginTop: "4px",
                  display: "block",
                }}
              >
                {errors.category}
              </span>
            )}
          </div>

          {/* NGO Fund (optional) */}
          <div style={{ marginBottom: "18px" }}>
            <label
              style={{
                display: "block",
                fontSize: "13px",
                fontWeight: 600,
                color: "#334155",
                marginBottom: "6px",
              }}
            >
              Related NGO Fund{" "}
              <span style={{ color: "#94a3b8", fontWeight: 400 }}>
                (optional)
              </span>
            </label>
            <select
              value={ngoFundID}
              onChange={(e) => setNgoFundID(e.target.value)}
              className="form-control"
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
                color: "#1e293b",
                outline: "none",
                backgroundColor: "#f8fafc",
              }}
            >
              <option value="">None</option>
              {ngoFundList.map((fund) => (
                <option key={fund.NGOFundID} value={fund.NGOFundID}>
                  {fund.NGOFundName}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: "24px" }}>
            <label
              style={{
                display: "block",
                fontSize: "13px",
                fontWeight: 600,
                color: "#334155",
                marginBottom: "6px",
              }}
            >
              Subject / Issue Details{" "}
              <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <textarea
              rows={4}
              placeholder="Describe your issue or query in detail..."
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (errors.subject) setErrors({ ...errors, subject: null });
              }}
              className="form-control"
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: "8px",
                border: `1px solid ${errors.subject ? "#ef4444" : "#cbd5e1"}`,
                fontSize: "14px",
                color: "#1e293b",
                outline: "none",
                backgroundColor: "#f8fafc",
                resize: "vertical",
              }}
            />
            {errors.subject && (
              <span
                style={{
                  fontSize: "12px",
                  color: "#ef4444",
                  marginTop: "4px",
                  display: "block",
                }}
              >
                {errors.subject}
              </span>
            )}
          </div>

          {/* Footer */}
          <div
            style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              style={{
                padding: "10px 20px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                backgroundColor: "#fff",
                color: "#475569",
                fontWeight: 600,
                cursor: isProcessing ? "not-allowed" : "pointer",
                fontSize: "14px",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                padding: "10px 24px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: "#f97316",
                color: "#fff",
                fontWeight: 600,
                cursor: isSubmitting ? "not-allowed" : "pointer",
                opacity: isSubmitting ? 0.7 : 1,
                fontSize: "14px",
              }}
            >
              {isSubmitting ? "Submitting..." : "Submit Ticket"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

// ─── Ticket Conversation / Reply Modal ──────────────────────────────────────────
function CustomerReplyModal({ ticket, customerUser, onClose }) {
  const [saveCustomerPush] = useSaveNewCustomerPushNotificationMutation();
  const historyEndRef = useRef(null);
  const [message, setMessage] = useState("");
  const { notifyAdminByEmail } = useTicketNotifier(customerUser);

  const {
    data: detailData,
    isLoading: histLoading,
    refetch,
  } = useGetAllSupportBySupportTicketNoQuery(ticket?.SupportTicketNo, {
    skip: !ticket?.SupportTicketNo,
  });

  const [saveReply, { isLoading: isAdding }] = useUpdateSupportTicketHistoryMutation();

  const historyList = useMemo(() => {
    const d = detailData?.data ?? detailData?.result;
    if (!d) return [];
    if (Array.isArray(d)) return d;
    return d.History || d.SupportTicketHistoryList || d.HistoryList || [];
  }, [detailData]);
  const originalSubject =
    ticket?.SupportTicketSubject ||
    historyList.find((item) => item?.SupportTicketSubject)?.SupportTicketSubject ||
    "";

  useEffect(() => {
    if (!histLoading) {
      setTimeout(
        () => historyEndRef.current?.scrollIntoView({ behavior: "smooth" }),
        100,
      );
    }
  }, [historyList.length, histLoading]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handleSend = async () => {
    if (!message.trim()) return toast.error("Please enter a message");

    try {
      const userName =
        customerUser?.CustomerName ||
        customerUser?.Name ||
        customerUser?.CustomerEmailID ||
        customerUser?.Email ||
        "Customer";

      const sentMessage = message;

      const res = await saveReply({
        supportTicketID: ticket?.SupportTicketID || 0,
        supportTicketNo: ticket?.SupportTicketNo || 0,
        customerID: customerUser?.CustomerID || ticket?.CustomerID || 0,
        userID: 0,
        supportTicketUserName: userName,
        supportTicketMessage: sentMessage,
        supportTicketAttachedFile: "",
        updatedBy: userName,
      }).unwrap();

      if (res.success) {
        toast.success("Reply sent!");
        setMessage("");
        refetch();

        // Step 4: Push notification to the customer
      await saveCustomerPush({
        customerID: customerUser?.CustomerID || ticket?.CustomerID || 0,
        customerPushNotificationTitle: "Support Ticket Reply",
        customerPushNotificationMessage: `Customer replied to support ticket #${ticket?.SupportTicketNo}.`,
        customerPushNotificationPage: "/donify-admin/support-ticket",
      }).unwrap();

        // Mail the admin (ADMIN_EMAIL) about the customer's reply, with ticket ID
        await notifyAdminByEmail("admin_support_ticket_reply", {
          TicketID: ticket?.SupportTicketNo,
          Category: ticket?.SupportTicketCategory,
          FundName: ticket?.NGOFundName || "",
          SupportMessage: sentMessage,
        });
      } else {
        toast.error(res.message || "Failed to send reply");
      }
    } catch (err) {
      console.error("Reply error:", err);
      toast.error("Error sending reply");
    }
  };

  const statusStr =
    ticket.ActiveStatus === 1 || ticket.SupportTicketStatus === 1
      ? "Closed"
      : "Open";

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(0,0,0,0.45)",
          zIndex: 1000,
        }}
      />

      {/* Modal */}
      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          backgroundColor: "#fff",
          borderRadius: "12px",
          width: "100%",
          maxWidth: "680px",
          maxHeight: "88vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 60px rgba(0,0,0,0.18)",
          zIndex: 1001,
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #f0f0f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexShrink: 0,
            backgroundColor: "#fff",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "15px",
                fontWeight: 700,
                color: "#0f172a",
                marginBottom: "3px",
              }}
            >
              Ticket Replies
            </div>
            <div style={{ fontSize: "12px", color: "#9ca3af" }}>
              Ticket No :{" "}
              <span style={{ color: "#f97316", fontWeight: 600 }}>
                #{ticket.SupportTicketNo}
              </span>
              &nbsp;·&nbsp;Category : {ticket.SupportTicketCategory}
              &nbsp;·&nbsp;Status :{" "}
              <span
                style={{
                  color: statusStr === "Closed" ? "#16a34a" : "#f97316",
                  fontWeight: 600,
                }}
              >
                {statusStr}
              </span>
            </div>
            <div style={{ fontSize: "12px", color: "#9ca3af" }}>
              {" "}
              {ticket.NGOFundName && (
                <>
                  Fund :{" "}
                  <span style={{ color: "#0f172a", fontWeight: 600 }}>
                    {ticket.NGOFundName}
                  </span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              cursor: "pointer",
              color: "#9ca3af",
              fontSize: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {/* Conversation / Messages */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "16px 20px",
            backgroundColor: "#f0f2f5",
          }}
        >
          {originalSubject && (
            <div
              style={{
                marginBottom: "12px",
                padding: "10px 13px",
                borderRadius: "8px",
                backgroundColor: "#fff7ed",
                border: "1px solid #fed7aa",
              }}
            >
              <div
                style={{
                  marginBottom: "4px",
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#c2410c",
                }}
              >
                Original issue
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: "13px",
                  color: "#111827",
                  lineHeight: 1.5,
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                }}
              >
                {originalSubject}
              </p>
            </div>
          )}
          {histLoading ? (
            <div
              style={{
                textAlign: "center",
                padding: "40px 20px",
                color: "#9ca3af",
                fontSize: "13px",
              }}
            >
              Loading replies...
            </div>
          ) : historyList.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                color: "#9ca3af",
                padding: "40px 20px",
                fontSize: "13px",
              }}
            >
              <div style={{ fontSize: "32px", marginBottom: "8px" }}>💬</div>
              No replies yet. Be the first to reply!
            </div>
          ) : (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "10px" }}
            >
              {historyList.map((h, idx) => {
                const userIdNum = Number(h.UserID ?? h.userID ?? 0);
                const isAdmin =
                  userIdNum > 0 ||
                  (h.SupportTicketUserName || "")
                    .toLowerCase()
                    .includes("admin") ||
                  (h.SupportTicketUserName || "")
                    .toLowerCase()
                    .includes("support");

                const messageText =
                  h.SupportTicketMessage ||
                  (idx === 0 ? ticket.SupportTicketSubject : "");

                const postedDate =
                  h.PostedDate ||
                  h.HistoryPostedDate ||
                  h.CreatedOn ||
                  h.UpdatedOn ||
                  "";

                return (
                  <div
                    key={h.SupportTicketHistoryID || idx}
                    style={{
                      display: "flex",
                      justifyContent: isAdmin ? "flex-start" : "flex-end",
                    }}
                  >
                    <div
                      style={{
                        maxWidth: "75%",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: isAdmin ? "flex-start" : "flex-end",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          marginBottom: "3px",
                          flexDirection: isAdmin ? "row" : "row-reverse",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            color: isAdmin ? "#f97316" : "#374151",
                          }}
                        >
                          {isAdmin
                            ? "Donify Foundation Trust"
                            : customerUser?.CustomerName}
                        </span>
                        <span style={{ fontSize: "10px", color: "#9ca3af" }}>
                          {postedDate}
                        </span>
                      </div>
                      <div
                        style={{
                          padding: "9px 13px",
                          borderRadius: isAdmin
                            ? "12px 12px 12px 2px"
                            : "12px 12px 2px 12px",
                          backgroundColor: isAdmin ? "#ffffff" : "#dcf8c6",
                          border: isAdmin
                            ? "1px solid #e5e7eb"
                            : "1px solid #cdeeb3",
                          boxShadow: "0 1px 1px rgba(0,0,0,0.06)",
                        }}
                      >
                        <p
                          style={{
                            margin: 0,
                            fontSize: "13px",
                            color: "#111827",
                            lineHeight: 1.5,
                            wordBreak: "break-word",
                          }}
                        >
                          {messageText}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={historyEndRef} />
            </div>
          )}
        </div>

        {/* Reply Box */}
        {statusStr === "Closed" ? (
          <div
            style={{
              padding: "14px 20px",
              borderTop: "1px solid #f0f0f0",
              backgroundColor: "#fafafa",
              flexShrink: 0,
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: "13px", color: "#64748b" }}>
              🔒 This ticket is <strong>Closed</strong>. No further replies can
              be added.
            </span>
          </div>
        ) : (
          <div
            style={{
              padding: "14px 20px",
              borderTop: "1px solid #f0f0f0",
              backgroundColor: "#fafafa",
              flexShrink: 0,
            }}
          >
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your reply here..."
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSend();
              }}
              style={{
                width: "100%",
                minHeight: "76px",
                padding: "10px 12px",
                border: "1px solid #d1d5db",
                borderRadius: "7px",
                fontSize: "13px",
                resize: "vertical",
                boxSizing: "border-box",
                marginBottom: "10px",
                outline: "none",
                fontFamily: "inherit",
                lineHeight: 1.5,
                backgroundColor: "#fff",
              }}
            />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <p style={{ fontSize: "14px", color: "#666666" }}>
                Open, tracked, and actively being resolved
              </p>
              <button
                onClick={handleSend}
                disabled={isAdding}
                style={{
                  padding: "8px 22px",
                  backgroundColor: "#f97316",
                  color: "#fff",
                  border: "none",
                  borderRadius: "7px",
                  fontWeight: 600,
                  fontSize: "13px",
                  cursor: isAdding ? "not-allowed" : "pointer",
                  opacity: isAdding ? 0.7 : 1,
                  whiteSpace: "nowrap",
                }}
              >
                {isAdding ? "Sending..." : "Send Reply"}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────
const DashboardSupportTicket = () => {
  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const [searchText, setSearchText] = useState("");
  const [dateFilter, setDateFilter] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [viewTicket, setViewTicket] = useState(null);
  const {
    data: ticketData,
    isLoading,
    refetch,
  } = useGetAllSupportTicketByCustomerIDQuery(user?.CustomerID, {
    skip: !isLoggedIn || !user?.CustomerID,
  });

  // API returns { success, result, ngoFund } — not { data }
  const ngoFundList = useMemo(() => ticketData?.ngoFund || [], [ticketData]);

  const recentTickets = useMemo(() => {
    const raw = ticketData?.result || [];
    if (!Array.isArray(raw)) return [];
    const map = new Map();
    raw.forEach((item) => {
      const key = item.SupportTicketNo
        ? String(item.SupportTicketNo)
        : item.SupportTicketID
          ? String(item.SupportTicketID)
          : null;
      if (!key) {
        map.set(Symbol(), item);
        return;
      }
      if (!map.has(key)) {
        map.set(key, item);
      } else {
        const existing = map.get(key);
        const existingTime = new Date(
          existing.CreatedOn || existing.SupportTicketDate || 0,
        ).getTime();
        const currentTime = new Date(
          item.CreatedOn || item.SupportTicketDate || 0,
        ).getTime();
        if (currentTime >= existingTime) {
          map.set(key, { ...existing, ...item });
        }
      }
    });
    return Array.from(map.values());
  }, [ticketData]);

  const FilteredTickets = useMemo(() => {
    return recentTickets.filter((item) => {
      if (searchText.trim()) {
        const query = searchText.trim().toLowerCase();
        const matchesSubject = String(item.SupportTicketSubject || "")
          .toLowerCase()
          .includes(query);
        const matchesCategory = String(item.SupportTicketCategory || "")
          .toLowerCase()
          .includes(query);
        const matchesNo = String(item.SupportTicketNo || "")
          .toLowerCase()
          .includes(query);
        if (!matchesSubject && !matchesCategory && !matchesNo) return false;
      }

      if (dateFilter) {
        const itemDate = parseDMY(
          item.CreatedOn || item.SupportTicketDate || item.HistoryPostedDate,
        );
        if (!itemDate) return false;
        const selected = new Date(dateFilter);
        const sameDay =
          itemDate.getFullYear() === selected.getFullYear() &&
          itemDate.getMonth() === selected.getMonth() &&
          itemDate.getDate() === selected.getDate();
        if (!sameDay) return false;
      }

      return true;
    });
  }, [recentTickets, searchText, dateFilter]);

  const handleResetFilters = () => {
    setSearchText("");
    setDateFilter(null);
  };

  return (
    <>
      <div className="donations">
        <div className="upper-sec">
          <h2>My Support Tickets</h2>
          <div className="filter-row">
            <div className="custom-search">
              <input
                type="text"
                placeholder="Search by ticket no, subject, category..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="search-input-field"
              />
            </div>

            {/* <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="form-control"
              style={{ width: "auto" }}
            /> */}

            {/*  */}
            <div className="custom-datepicker-wrapper">
              <CustomDatePicker
                value={dateFilter}
                onChange={(date) => setDateFilter(date)}
                maxDate={new Date()}
                dateFormat="dd-MMM-yyyy"
                placeholder="Select Date"
              />
            </div>

            <button
              type="button"
              className="btn dt-btn"
              onClick={handleResetFilters}
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="btn support-btn"
            >
              + Add Support Ticket
            </button>
          </div>
        </div>
        {isLoading ? (
          <div className="loader-wrap">
            <p>Loading support tickets...</p>
          </div>
        ) : FilteredTickets.length > 0 ? (
          <SupportTicketTable
            tickets={FilteredTickets}
            onViewReplies={(ticket) => setViewTicket(ticket)}
          />
        ) : (
          <div className="not-found">
            <figure>
              <Image
                src="/assets/images/not-found.gif"
                width="120"
                height="120"
                alt="not found"
              />
            </figure>
            <p className="no-data">No support tickets available</p>
          </div>
        )}
      </div>
      {/* Raise Support Ticket Modal */}
      <AddTicketModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        user={user}
        ngoFundList={ngoFundList}
        onTicketCreated={refetch}
      />
      {/* Ticket Conversation Modal */}
      {viewTicket && (
        <CustomerReplyModal
          ticket={viewTicket}
          customerUser={user}
          onClose={() => setViewTicket(null)}
        />
      )}
    </>
  );
};

export default DashboardSupportTicket;

