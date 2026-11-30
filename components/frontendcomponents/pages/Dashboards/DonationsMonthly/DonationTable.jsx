"use client";

import { useState } from "react";
import Image from "next/image";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { useUpdateAutoRenewStatusMutation, useSaveNewCustomerPushNotificationMutation } from "@/store/backendSlice/customerAPISlice";
import { DonationInvoiceHiddenTemplate } from "@/components/frontendcomponents/molecules/DonationInvoiceModal";
import { ADMIN_EMAIL, useEmailSender } from "@/utils/email";

const categoryClass = {
  NGO: "dt-badge--ngo",
  Monthly: "dt-badge--monthly",
  Fundraiser: "dt-badge--fundraiser",
};

const statusClass = {
  Success: "dt-badge--ngo",
  Pending: "dt-badge--monthly",
};

const parseDate = (dateValue) => {
  if (!dateValue) return null;

  const value = String(dateValue).trim();

  if (/^\d{2}\s[A-Za-z]{3}\s\d{4}$/.test(value)) {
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

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-");

    const date = new Date(Number(year), Number(month) - 1, Number(day));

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

const canStopDonation = (monthStartDate) => {
  if (!monthStartDate) return false;

  const startDate = parseDate(monthStartDate);

  if (!startDate) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nextPaymentDate = new Date(startDate);

  nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);

  nextPaymentDate.setHours(0, 0, 0, 0);

  const requestStopLastDate = new Date(nextPaymentDate);

  requestStopLastDate.setDate(requestStopLastDate.getDate() - 5);

  requestStopLastDate.setDate(requestStopLastDate.getDate());
  requestStopLastDate.setHours(0, 0, 0, 0);

  return today <= requestStopLastDate;
};

const DonationTable = ({
  donations,
  user,
  onStopSuccess,
  isRefetching = false,
}) => {
  const [updateAutoRenewStatus] = useUpdateAutoRenewStatusMutation();
  const [saveNewCustomerPushNotification] = useSaveNewCustomerPushNotificationMutation();
  const { sendEmail } = useEmailSender();

  const [stoppingID, setStoppingID] = useState(null);

  const [selectedInvoiceItem, setSelectedInvoiceItem] = useState(null);

  const authUser = useSelector((state) => state.auth.user);

  const effectiveUser = user || authUser;

  const handleStop = async (item) => {
    if (!item.customerMonthlyDonorID) return;

    if (!canStopDonation(item.monthStartDate)) {
      toast.error(
        "Request Stop must be made at least 5 days before the next payment deduction.",
      );

      return;
    }

    try {
      setStoppingID(item.customerMonthlyDonorID);

      const res = await updateAutoRenewStatus({
        customerMonthlyDonorID: item.customerMonthlyDonorID,
        customerMonthlyDonorAutoRenew: 2,
        updatedBy: effectiveUser?.CustomerName,
      }).unwrap();

      toast.success(res?.message || "Request Stop submitted successfully.");

      const todayFormatted = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      try {
        await saveNewCustomerPushNotification({
          customerID: effectiveUser?.CustomerID || 0,
          customerPushNotificationTitle: "Monthly Donation Stop Request",
          customerPushNotificationMessage: `Donor ${effectiveUser?.CustomerName || "User"} requested to stop monthly donation for ${item?.MonthlyDonorName || item?.CustomerDonateFor || item?.name || "Monthly Support"}.`,
          customerPushNotificationPage: `https://www.donify.in/donify-admin/manage-monthly-donors`,
        }).unwrap();
      } catch (pushErr) {
        console.error("Failed to save push notification for stop request:", pushErr);
      }
      try {
        await sendEmail("monthly_donation_stop_request", ADMIN_EMAIL, {
          DonorName: effectiveUser?.CustomerName || "",
          DonorEmail: effectiveUser?.CustomerEmailID || "",
          DonorPhone: effectiveUser?.CustomerMobileNo || "",
          CauseName: item?.MonthlyDonorName || item?.CustomerDonateFor || item?.name || "Monthly Donation",
          MonthlyDonorName: item?.MonthlyDonorName || item?.CustomerDonateFor || item?.name || "",
          CustomerMonthlyDonorID: item?.customerMonthlyDonorID || item?.OrderNo || "",
          Amount: item?.OrderTotalAmount || (item?.amount ? item.amount.replace(/[^\d]/g, "") : 0),
          StartDate: item?.monthStartDate || "",
          EndDate: item?.monthEndDate || "",
          RequestDate: todayFormatted,
          Reason: "User requested to stop recurring donation from Donor Dashboard",
        });
      } catch (emailErr) {
        console.error("Failed to send stop request email to admin:", emailErr);
      }

      if (onStopSuccess) {
        await onStopSuccess();
      }
    } catch (err) {
      toast.error(
        err?.data?.message ||
        "Failed to submit stop request. Please try again.",
      );
    } finally {
      setStoppingID(null);
    }
  };

  return (
    <>
      <div className="main-dashboard monthly_contributions serial_no">
        <div className="dt-wrap">
          <table className="dt">
            <thead>
              <tr>
                <th style={{ color: "#173254",fontWeight: "600" }}>S.No.</th>
                <th style={{ color: "#173254",fontWeight: "600" }}>Cause</th>
                {/* <th style={{ color: "#173254",fontWeight: "600" }}>Date</th> */}
                <th style={{ color: "#173254",fontWeight: "600" }}>Donation</th>
                <th style={{ color: "#173254",fontWeight: "600" }}>Tip</th>
                <th style={{ whiteSpace: "nowrap", color: "#173254",fontWeight: "600" }}>Total Amount</th>
                <th className="text-center" style={{ whiteSpace: "nowrap", color: "#173254",fontWeight: "600" }}>Start date</th>
                <th className="text-center" style={{ whiteSpace: "nowrap", color: "#173254",fontWeight: "600" }}>End date</th>
                <th className="text-center" style={{ whiteSpace: "nowrap", color: "#173254",fontWeight: "600" }}>Status</th>
                <th className="text-center" style={{ whiteSpace: "nowrap", color: "#173254",fontWeight: "600" }}>Take Action</th>
                <th className="text-center" style={{ whiteSpace: "nowrap", color: "#173254",fontWeight: "600" }}>Action Date</th>
              </tr>
            </thead>

            <tbody>
              {donations.map((item, index) => {
                const isStoppingThisRow =
                  stoppingID === item.customerMonthlyDonorID;

                const autoRenewStatus = Number(
                  item.CustomerMonthlyDonorAutoRenew,
                );

                const status =
                  autoRenewStatus === 1
                    ? "Active"
                    : autoRenewStatus === 2
                      ? "Request Stop"
                      : "Inactive";

                return (
                  <tr key={item.customerMonthlyDonorID || index}>
                    <td
                      className="dt-amount"
                      style={{ fontWeight: 600, color: "#0f172a" }}
                    >
                      {index + 1}
                    </td>
                    <td>
                      <div className="dt-name-cell">
                        <Image
                          src={item.image}
                          width={48}
                          height={48}
                          alt={item.name || "Donation"}
                          className="dt-thumb"
                        />
                        <div className="group">
                          <span className="dt-name">{item.name}</span>
                          <br />
                          <span className="date-no">
                            <b>Date:</b> {item.date || "-"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="dt-amount">{item.amount || "-"}</td>
                    <td className="dt-amount">{item.tip || "-"}</td>
                    <td className="dt-amount">{item.total || "-"}</td>
                    <td className="text-center" style={{ whiteSpace: "nowrap" }}>{item.monthStartDate || "-"}</td>

                    <td className="text-center" style={{ whiteSpace: "nowrap" }}>{item.monthEndDate || "Until I Stop"}</td>
                    <td className="text-center" style={{ whiteSpace: "nowrap" }}>
                      {status === "Active" ? (
                        <span className="dt-amount green">Active</span>
                      ) : status === "Request Stop" ? (
                        <span className="dt-amount green">Active</span>
                      ) : (
                        <span className="dt-amount red">Stopped</span>
                      )}
                    </td>
                    <td className="text-center" style={{ whiteSpace: "nowrap" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                        }}
                      >
                        {status === "Active" ? (
                          <button
                            type="button"
                            className="btn dt-btn border"
                            onClick={() => {
                              const confirmed = window.confirm(
                                "Are you sure you want to stop this contribution?"
                              );

                              if (confirmed) {
                                handleStop(item);
                              }
                            }}
                            disabled={isStoppingThisRow || isRefetching}
                          >
                            {isStoppingThisRow ||
                            (isRefetching && stoppingID === null)
                              ? "Stopping..."
                              : "Stop"}
                          </button>
                        ) : status === "Request Stop" ? (
                          <span className="dt-amount green">Stop Request Raised</span>
                        ) : (
                          <span className="dt-amount red">Stopped</span>
                        )}
                      </div>
                    </td>

                    <td className="dt-date text-center" style={{ whiteSpace: "nowrap" }}>
                      {item.actionDate || item.ActionDate || "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <DonationInvoiceHiddenTemplate
        item={selectedInvoiceItem}
        user={effectiveUser}
        elementId="hidden-donation-invoice-monthly"
      />
    </>
  );
};

export default DonationTable;
