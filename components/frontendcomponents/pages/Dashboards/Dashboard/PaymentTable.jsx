"use client";
import React from "react";
import Image from "next/image";

const PaymentTable = ({ payments = [], onConfirm, confirming }) => {
  const categoryClass = {
    NGO: "dt-badge--ngo",
    Monthly: "dt-badge--monthly",
    Fundraiser: "dt-badge--fundraiser",
  };

  const statusClass = {
    Success: "dt-badge--ngo",
    Pending: "dt-badge--monthly",
  };
  return (
    <div className="dt-wrap">
      <table className="dt">
        <thead>
          <tr>
            <th>Payment Info</th>
            {/* <th>
            </th> */}
            <th>Date of Payment</th>
            <th className="amount-th">Gross Amt</th>
            <th className="amount-th">Platform Fee</th>
            <th className="dt-gst">GST</th>
            <th className="amount-th">Net Settled</th>
            <th>UTR No.</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((item, index) => (
            <tr key={item.CustomerNGOPaymentID || index}>
              <td>
                <div className="dt-name-cell">
                  <Image
                    src={
                      item.NGOFundImage
                        ? `/onlineImages/NGOFundImages/${item.NGOFundImage}`
                        : "/admin-assets/images/no-image.png"
                    }
                    width={48}
                    height={48}
                    alt={item.name}
                    className="dt-thumb"
                  />
                  <div className="group">
                    <span className="dt-name">{item.NGOFundName}</span>
                    <br />
                    <span className="receipt-no">
                      <b>Donify No.:</b>{" "}
                      {item.PaymentNo || item.PaymentID || "-"}
                    </span>
                  </div>
                </div>
              </td>
              <td className="dt-amount">{item.CreatedOn || item.date || "-"}</td>
              <td className="dt-amount">
                ₹ {Number(item.GrossAmount || 0).toLocaleString("en-IN")}
              </td>
              <td className="dt-amount">
                ₹ {Number(item.PlatformFee || 0).toLocaleString("en-IN")}
              </td>
              <td className="dt-gst">₹ 0</td>
              <td className="dt-amount">
                ₹ {Number(item.TotalPayments || 0).toLocaleString("en-IN")}
              </td>
              <td>{item.PaymentMOdeOtherDescription}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PaymentTable;
export { PaymentTable };
