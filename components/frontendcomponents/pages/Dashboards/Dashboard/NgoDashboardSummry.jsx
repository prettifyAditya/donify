"use client";
import React, { useState } from "react";
import Image from "next/image";
import { useSelector } from "react-redux";
import { useGetDonateByCustomerQuery } from "@/store/backendSlice/customerDonateAPISlice";

const categoryClass = {
  NGO: "dt-badge--ngo",
  Monthly: "dt-badge--monthly",
  Fundraiser: "dt-badge--fundraiser",
};

const statusClass = {
  Success: "dt-badge--ngo",
  Pending: "dt-badge--monthly",
};

const NgoDashboardSummry = ({ donations, PlatfromFee, message }) => {
  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const {
    data: donateData,
    isLoading,
    isFetching,
  } = useGetDonateByCustomerQuery(user?.CustomerID, {
    skip: !isLoggedIn || !user?.CustomerID,
  });
  return (
    <>
      <div className="dt-wrap">
        <table className="dt">
          <thead>
            <tr>
              <th style={{ color: "#173254",fontWeight: "600" }}>Name</th>
              <th style={{ color: "#173254",fontWeight: "600" }} className="amount-th">Goal</th>
              <th style={{ color: "#173254",fontWeight: "600" }} className="amount-th">No. of Donor's</th>
              <th style={{ color: "#173254",fontWeight: "600", whiteSpace: "nowrap" }} className="amount-th">Donations Received</th>
              <th style={{ color: "#173254",fontWeight: "600" }} className="amount-th">Platform Fee ({PlatfromFee}%)</th>
              <th style={{ color: "#173254",fontWeight: "600" }} className="amount-th">Grants Settled</th>
              <th style={{ color: "#173254",fontWeight: "600" }} className="amount-th">Settlement Pending</th>
            </tr>
          </thead>
          <tbody>
            {donations.length > 0 ? (
              donations.map((item, index) => (
                <tr key={item.orderNo || index}>
                  <td>
                    <div className="dt-name-cell">
                      <Image
                        src={`/OnlineImages/NGOFundImages/${item.NGOFundImage}`}
                        width={48}
                        height={48}
                        alt={item.NGOFundName}
                        className="dt-thumb"
                      />
                      <div className="group">
                        <span className="dt-name">{item.NGOFundName}</span>
                        <br />
                        <span className="date-no">
                          <b>Start Date:</b> {item.NGOFundStartDate}
                        </span>
                        <br />
                        <span className="date-no">
                          <b>End Date:</b> {item.NGOFundEndDate}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="dt-amount">
                    ₹{" "}
                    {Number(item.TotalNGOFundsRaised || 0).toLocaleString(
                      "en-IN",
                    )}
                  </td>
                  <td className="dt-amount">
                    {Number(item.TotalDonar || 0).toLocaleString("en-IN")}
                  </td>
                  <td className="dt-amount">
                      ₹{" "}
                      {Number(
                        item.DonationsReceivedByDonify || 0
                      ).toLocaleString("en-IN")}
                    </td>

                    <td className="dt-amount">
                      ₹{" "}
                      {Number(
                        item.NGOPlatformFeeAmount || 0
                      ).toLocaleString("en-IN")}
                    </td>

                    <td className="dt-amount">
                      ₹{" "}
                      {Number(
                        item.GrantsSettledByDonify || 0
                      ).toLocaleString("en-IN")}
                    </td>

                    <td className="dt-amount">
                      ₹{" "}
                      {Math.max(
                        0,
                        Number(item.DonationsReceivedByDonify || 0) -
                          Number(item.GrantsSettledByDonify || 0) -
                          Number(item.NGOPlatformFeeAmount || 0)
                      ).toLocaleString("en-IN")}
                    </td>
                </tr>
              ))
              ) : (
                  <tr>
                    <td colSpan={7} className="text-center">
                      No {message} data available
                    </td>
                  </tr>
              )
            }
          </tbody>
        </table>
      </div>
    </>
  );
};
export default NgoDashboardSummry;
