"use client";

import React, { useState } from "react";
import Image from "next/image";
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
  Failed: "dt-badge--failed",
};

const DonationTable = ({ donations, user }) => {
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
      <div className="main-dashboard">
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
                <th style={{ color: "#173254",fontWeight: "600" }} className="text-center">Status</th>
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
                        alt={item.isAnonymous ? "Anonymous" : item.name}
                        className="dt-thumb"
                      />
                      <div className="group">
                        <span className="dt-name">
                          {item.name}
                        </span>
                        {item.nGOName !== "NA" ? (
                          <>
                            <br />
                            <span className="receipt-no">
                              <b>NGO:</b> {item.nGOName || "-"}
                            </span>
                            {item.receiptName && (
                              <>
                                <br />
                                <span className="receipt-no"><b>Receipt Name:</b> {item.isAnonymous ? "Anonymous" : item.ReceiptName}</span>
                              </>
                            )}
                            <br />
                            <span className="receipt-no">
                              <b>Contribution:</b> One Time
                            </span>
                          </>
                        ) : (
                          <>
                            <br />
                            <span className="receipt-no">
                              <b>NGO:</b> Donify Foundation Trust
                            </span>
                            {item.receiptName && (
                              <>
                                <br />
                                <span className="receipt-no">
                                  <b>Receipt Name:</b> {item.isAnonymous ? "Anonymous" : item.ReceiptName}
                                </span>
                              </>
                            )}
                            <br />
                            <span className="receipt-no">
                              <b>Contribution:</b> Monthly
                            </span>
                          </>
                        )}
                        <br />
                        <span className="receipt-no">
                          <b>Order No:</b> {item.orderNo || "-"}
                        </span>
                        <br />
                        <span className="date-no">
                          <b>Date:</b> {item.date}
                        </span>
                      </div>
                    </div>
                  </td>
                  {/* <td
                    className="dt-amount"
                    style={{ fontWeight: 600, color: "#0f172a" }}
                  >
                    {item.orderNo || "-"}
                  </td> */}

                  {/* <td>
                    <span
                      className={`dt-badge ${categoryClass[item.category] || ""}`}
                    >
                      {item.category}
                    </span>
                  </td> */}

                  {/* <td className="dt-date">{item.date}</td> */}
                  <td className="dt-amount">{item.amount}</td>
                  <td className="dt-amount">{item.tipamount}</td>
                  <td className="dt-amount">{item.totalamount}</td>
                  <td>
                    <span
                      className="dt-date"
                      style={{
                        fontFamily: "monospace",
                        fontSize: "12px",
                        ...(item.transactionID === 'NA' ? { color: '#dc2626', fontWeight: 600, fontSize: '12px', fontFamily: "poppins" } : {})
                      }}>
                      {item.transactionID}
                    </span>
                  </td>
                  <td className="text-center">
                    <span
                      className={`dt-badge ${statusClass[item.status] || ""}`}
                      style={item.status === 'NA' ? { color: '#dc2626' } : {}}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td>
                    {item.transactionStatus && item.transactionStatus !== "NA" ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                        }}
                      >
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
                    ) : (
                      <div style={{ textAlign: "center" }}>-</div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
