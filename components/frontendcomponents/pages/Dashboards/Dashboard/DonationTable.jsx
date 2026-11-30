"use client";
import React, { useState } from "react";
import Image from "next/image";
import { useSelector } from "react-redux";
import { useGetDonateByCustomerQuery } from "@/store/backendSlice/customerDonateAPISlice";
import Button from "@/components/frontendcomponents/atoms/Button";
import {
  DonationInvoiceHiddenTemplate,
  downloadDonationInvoicePdf,
} from "@/components/frontendcomponents/molecules/DonationInvoiceModal";

const categoryClass = {
  NGO: "dt-badge--ngo",
  Monthly: "dt-badge--monthly",
  Fundraiser: "dt-badge--fundraiser",
};

const statusClass = {
  Success: "dt-badge--ngo",
  Pending: "dt-badge--monthly",
};

const DonationTable = ({ donations }) => {
  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const {
    data: donateData,
    isLoading,
    isFetching,
  } = useGetDonateByCustomerQuery(user?.CustomerID, {
    skip: !isLoggedIn || !user?.CustomerID,
  });
  const [selectedInvoiceItem, setSelectedInvoiceItem] = useState(null);
  const handleDownloadInvoice = async (item) => {
    setSelectedInvoiceItem(item);
    setTimeout(async () => {
      await downloadDonationInvoicePdf(
        "hidden-donation-invoice-contributions",
        item.orderNo || item.OrderNo,
      );
    }, 150);
  };
  return (
    <>
      <div className="dt-wrap">
        <table className="dt">
          <thead>
            <tr>
              <th style={{ color: "#173254",fontWeight: "600" }}>Cause / NGO Name</th>
              <th style={{ color: "#173254",fontWeight: "600" }} className="amount-th tooltip">
                <span className="title">
                  Donation{" "}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width={14}
                    height={14}
                    viewBox="0 0 24 24"
                  >
                    <g fill="none" stroke="currentColor" strokeWidth={2}>
                      <circle cx={12} cy={12} r={10}></circle>
                      <path strokeLinecap="round" d="M12 7h.01"></path>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M10 11h2v5m-2 0h4"
                      ></path>
                    </g>
                  </svg>
                </span>
                <span className="desc" role="tooltip">
                  80G tax benefit applicable with PAN
                </span>
              </th>
              <th style={{ color: "#173254",fontWeight: "600" }} className="amount-th">Tip</th>
              <th style={{ color: "#173254",fontWeight: "600" }} className="amount-th">Total Amount</th>
              <th style={{ color: "#173254",fontWeight: "600" }}>Payment ID</th>
              <th style={{ color: "#173254",fontWeight: "600" }} className="status-title">Status</th>
              <th style={{ color: "#173254",fontWeight: "600" }} className="text-center">Donation Receipt</th>
            </tr>
          </thead>
          <tbody>
            {donations.map((item, index) => (
              <tr key={item.orderNo || index}>
                <td>
                  <div className="dt-name-cell">
                    <Image
                      src={item.image}
                      width={48}
                      height={48}
                      alt={item.name}
                      className="dt-thumb"
                    />
                    <div className="group">
                      <span className="dt-name">{item.name}</span>
                      {item.nGOName !== "NA" ? (
                        <>
                          <br />
                          <span className="receipt-no">
                            <b>NGO:</b> {item.nGOName || "-"}
                          </span>
                          <br />
                          {item.receiptName && (
                            <>
                              <span className="receipt-no">
                                <b>Receipt Name:</b> {item.isAnonymous ? "Anonymous" : item.receiptName}
                              </span>
                            </>
                          )}
                          <br />
                          <span className="receipt-no">
                            <b>Contribution: </b>One Time
                          </span>
                        </>
                      ) : (
                        <>
                          <br />
                          <span className="receipt-no">
                            <b>NGO:</b> Donify Foundation Trust
                          </span>
                          <br />
                          {item.receiptName && (
                            <>
                              <span className="receipt-no">
                                <b>Receipt Name:</b> {item.isAnonymous ? "Anonymous" : item.receiptName}
                              </span>
                            </>
                          )}
                          <br />
                          <span className="receipt-no">
                            <b>Contribution: </b>Monthly
                          </span>
                        </>
                      )}
                      <br />
                      <span className="receipt-no">
                        <b>Receipt No:</b> {item.orderNo || "-"}
                      </span>
                      <br />
                      <span className="date-no">
                        <b>Date:</b> {item.date}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="dt-amount">{item.amount}</td>
                <td className="dt-amount">{item.tipamount}</td>
                <td className="dt-amount">{item.totalamount}</td>
                <td className="dt-paymentid">{item.transactionID}</td>
                <td>
                  <span
                    className={`dt-badge ${statusClass[item.status] || ""}`}
                  >
                    {item.status}
                  </span>
                </td>
                <td>
                  <div className="text-center">
                    <button
                      type="button"
                      className="btn dt-btn"
                      onClick={() => handleDownloadInvoice(item)}
                      title="Donation Receipt"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "6px 12px",
                        fontSize: "12px",
                        backgroundColor: "#fff7ed",
                        color: "#ea580c",
                        border: "1px solid #fed7aa",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                      }}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DonationInvoiceHiddenTemplate
        item={selectedInvoiceItem}
        user={user}
        elementId="hidden-donation-invoice-contributions"
        showTipBreakdown={true}
        showNgoName={true}
      />
    </>
  );
};

export default DonationTable;
