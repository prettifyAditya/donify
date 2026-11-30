"use client";
import React, { useState, useMemo } from "react";
import ExcelJS from "exceljs";
import toast from "react-hot-toast";
import Image from "next/image";
import Link from "next/link";
import { useSelector } from "react-redux";
import { useGetMyDonationQuery } from "@/store/backendSlice/customerAPISlice";
import {
  DonationInvoiceHiddenTemplate,
  downloadDonationInvoicePdf,
} from "@/components/frontendcomponents/molecules/DonationInvoiceModal";

const parseDMY = (str) => {
  if (!str) return null;
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? null : parsed;
};

const sanitizeCell = (value) => {
  if (!value) return "";
  const stringValue = String(value);
  const dangerousChars = ["=", "+", "-", "@", "\t", "\r", "\n"];
  if (dangerousChars.some((char) => stringValue.trim().startsWith(char)))
    return `'${stringValue}`;
  return stringValue.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, "");
};

const DashboardDonations = () => {
  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const [searchText, setSearchText] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [selectedInvoiceItem, setSelectedInvoiceItem] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleDownloadInvoice = async (item, group) => {
    setSelectedInvoiceItem({
      ...item,
      CustomerDonateFor: group?.CustomerDonateFor || item.CustomerDonateFor,
      DonateCategory: group?.DonateCategory || item.DonateCategory,
      CustomerDonateType: group?.CustomerDonateType || item.CustomerDonateType,
    });
    setTimeout(async () => {
      await downloadDonationInvoicePdf(
        "hidden-donation-invoice-mydonations",
        item.OrderNo || item.orderNo,
      );
    }, 200);
  };

  const handleDownloadGroupInvoice = async (group) => {
    setSelectedInvoiceItem(group);
    setTimeout(async () => {
      const sanitizedName = (
        group.CustomerDonateFor || `Cause-${group.NGOFundID || "All"}`
      )
        .replace(/[^a-zA-Z0-9]/g, "-")
        .substring(0, 35);
      await downloadDonationInvoicePdf(
        "hidden-donation-invoice-mydonations",
        sanitizedName,
      );
    }, 200);
  };

  const {
    data: donateData,
    isLoading,
    isFetching,
    error,
  } = useGetMyDonationQuery(user?.CustomerID, {
    skip: !isLoggedIn || !user?.CustomerID,
  });

  const recentDonation = donateData?.data || [];

  // Group donations by NGOFundID (or cause identifier)
  const groupedDonations = useMemo(() => {
    const groups = {};

    recentDonation.forEach((item) => {
      const key =
        item.NGOFundID || item.DonateURL || item.CustomerDonateFor || "other";

      if (!groups[key]) {
        groups[key] = {
          groupId: key,
          NGOFundID: item.NGOFundID,
          CustomerDonateFor: item.CustomerDonateFor,
          CustomerDonateType: item.CustomerDonateType,
          DonateCategory: item.DonateCategory,
          DonateImage: item.DonateImage,
          DonateURL: item.DonateURL,
          items: [],
          totalAmount: 0,
          latestDate: item.OrderDate,
        };
      }

      groups[key].items.push(item);
      groups[key].totalAmount += Number(item.OrderTotalAmount) || 0;
    });

    return Object.values(groups);
  }, [recentDonation]);

  const filteredGroups = useMemo(() => {
    return groupedDonations.filter((group) => {
      if (searchText.trim()) {
        const query = searchText.trim().toLowerCase();
        const matchTitle =
          group.CustomerDonateFor?.toLowerCase().includes(query);
        const matchCategory =
          group.DonateCategory?.toLowerCase().includes(query);
        const matchItem = group.items.some(
          (it) =>
            String(it.OrderNo || "")
              .toLowerCase()
              .includes(query) ||
            String(it.TransactionID || "")
              .toLowerCase()
              .includes(query),
        );
        if (!matchTitle && !matchCategory && !matchItem) return false;
      }

      if (dateFilter) {
        const selected = new Date(dateFilter);
        const hasMatchingDate = group.items.some((it) => {
          const itemDate = parseDMY(it.OrderDate);
          if (!itemDate) return false;
          return (
            itemDate.getFullYear() === selected.getFullYear() &&
            itemDate.getMonth() === selected.getMonth() &&
            itemDate.getDate() === selected.getDate()
          );
        });
        if (!hasMatchingDate) return false;
      }

      return true;
    });
  }, [groupedDonations, searchText, dateFilter]);

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleResetFilters = () => {
    setSearchText("");
    setDateFilter("");
  };

  const handleExportToExcel = async () => {
    const allItems = filteredGroups.flatMap((group) =>
      group.items.map((item) => ({
        ...item,
        _groupName:
          group.CustomerDonateFor || `Cause #${group.NGOFundID || ""}`,
        _category: group.DonateCategory || "",
        _type: group.CustomerDonateType || "",
      })),
    );
    if (allItems.length === 0) return toast.error("No data to export");
    setIsExporting(true);
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("My Donations");
      worksheet.columns = [
        { header: "S.No.", key: "sno", width: 8 },
        { header: "Cause / Donate For", key: "cause", width: 30 },
        { header: "Category", key: "category", width: 18 },
        { header: "Type", key: "type", width: 14 },
        { header: "Order No", key: "orderNo", width: 16 },
        { header: "Date", key: "date", width: 18 },
        { header: "Transaction ID", key: "txnId", width: 24 },
        { header: "Status", key: "status", width: 12 },
        { header: "Amount (₹)", key: "amount", width: 14 },
      ];
      allItems.forEach((item, i) => {
        worksheet.addRow({
          sno: i + 1,
          cause: sanitizeCell(item._groupName),
          category: sanitizeCell(item._category),
          type: sanitizeCell(item._type),
          orderNo: sanitizeCell(item.OrderNo || item.orderNo),
          date: sanitizeCell(item.OrderDate),
          txnId: sanitizeCell(item.TransactionID || item.TransactionID1),
          status: sanitizeCell(
            item.TransactionStatus || item.DonateStatus || "Success",
          ),
          amount: Number(item.OrderTotalAmount || 0),
        });
      });
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `my-donations-${new Date().toISOString().split("T")[0]}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      toast.error("Export failed");
    }
    setIsExporting(false);
  };

  return (
    <>
      <div className="donations">
        <div className="upper-sec" style={{ marginBottom: "20px" }}>
          <h2>My Donations</h2>
          <div className="filter-row">
            <div className={`custom-search`}>
              <figure className="search-icon-wrap">
                <Image
                  src="/assets/icon/search-gray.svg"
                  alt="search"
                  width={20}
                  height={20}
                />
              </figure>
              <input
                type="search"
                placeholder="Search by cause, order, txn..."
                className="search-input-field"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="form-control"
            />

            <button
              type="button"
              className="btn dt-btn"
              onClick={handleResetFilters}
            >
              Reset
            </button>
            <button
              type="button"
              className="btn dt-btn"
              onClick={handleExportToExcel}
              disabled={isExporting}
              style={{
                backgroundColor: "#16a34a",
                color: "#fff",
                border: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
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
              {isExporting ? "Exporting..." : "Export to Excel"}
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="loader-wrap">
            <p>Loading...</p>
          </div>
        ) : filteredGroups.length > 0 ? (
          <div style={{ marginTop: "16px" }}>
            {filteredGroups.map((group, index) => {
              const isOpen = expandedId === group.groupId;
              const detailHref = group.DonateURL
                ? group.CustomerDonateType === "Fund"
                  ? `/donate-now/${group.DonateURL}`
                  : `/donate/${group.DonateURL}`
                : null;

              return (
                <div
                  key={group.groupId || index}
                  style={{
                    backgroundColor: "#fff",
                    borderRadius: "10px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
                    marginBottom: "14px",
                    overflow: "hidden",
                    border: "1px solid #e5e7eb",
                  }}
                >
                  {/* Accordion Header */}
                  <div
                    onClick={() => toggleExpand(group.groupId)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "18px 22px",
                      cursor: "pointer",
                      background: isOpen ? "#f9fafb" : "#fff",
                      transition: "background 0.2s ease",
                      gap: "16px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ flex: "1 1 260px" }}>
                      <div
                        style={{
                          fontSize: "15px",
                          fontWeight: 700,
                          color: "#0f172a",
                          wordBreak: "break-word",
                        }}
                      >
                        {group.CustomerDonateFor ||
                          `Cause #${group.NGOFundID || index + 1}`}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#6b7280",
                          marginTop: "4px",
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          flexWrap: "wrap",
                        }}
                      >
                        <span>
                          {group.items.length}{" "}
                          {group.items.length === 1 ? "Donation" : "Donations"}
                        </span>
                        {group.DonateCategory && (
                          <span
                            style={{
                              fontSize: "11px",
                              padding: "2px 8px",
                              borderRadius: "12px",
                              background: "#e0f2fe",
                              color: "#0369a1",
                              fontWeight: 500,
                            }}
                          >
                            {group.DonateCategory}
                          </span>
                        )}
                        {group.CustomerDonateType && (
                          <span
                            style={{
                              fontSize: "11px",
                              padding: "2px 8px",
                              borderRadius: "12px",
                              background: "#f1f5f9",
                              color: "#475569",
                              fontWeight: 500,
                            }}
                          >
                            {group.CustomerDonateType}
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "18px",
                      }}
                    >
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "11px", color: "#9ca3af" }}>
                          Total Donated
                        </div>
                        <div
                          style={{
                            fontSize: "16px",
                            fontWeight: 700,
                            color: "#0f172a",
                          }}
                        >
                          ₹{group.totalAmount.toLocaleString("en-IN")}.00
                        </div>
                      </div>

                      <div
                        style={{
                          width: "30px",
                          height: "30px",
                          borderRadius: "50%",
                          background: "#f1f5f9",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                          transition: "transform 0.2s ease",
                          flexShrink: 0,
                        }}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#0f172a"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Accordion Body */}
                  {isOpen && (
                    <div
                      style={{
                        borderTop: "1px solid #f0f0f0",
                        padding: "20px 22px",
                      }}
                    >
                      {/* Top Info Header */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "16px",
                          flexWrap: "wrap",
                          gap: "12px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                          }}
                        >
                          <div
                            style={{
                              width: "38px",
                              height: "38px",
                              borderRadius: "50%",
                              background: "#e0e7ff",
                              color: "#4338ca",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 700,
                              fontSize: "14px",
                              flexShrink: 0,
                            }}
                          >
                            {user?.CustomerName
                              ? user.CustomerName.charAt(0).toUpperCase()
                              : "D"}
                          </div>
                          <div>
                            <div
                              style={{
                                fontSize: "13px",
                                fontWeight: 700,
                                color: "#111827",
                              }}
                            >
                              {user?.CustomerName || "Donify Foundation"}
                            </div>
                            <div
                              style={{
                                fontSize: "12px",
                                color: "#6b7280",
                              }}
                            >
                              {user?.CustomerEmailID && (
                                <span>Email: {user.CustomerEmailID}</span>
                              )}
                              {user?.CustomerMobileNo && (
                                <span style={{ marginLeft: "10px" }}>
                                  Mobile: {user.CustomerMobileNo}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            flexWrap: "wrap",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleDownloadGroupInvoice(group)}
                            title="Download Invoice / 80G Receipt"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "6px 14px",
                              fontSize: "12px",
                              fontWeight: 600,
                              backgroundColor: "#fff7ed",
                              color: "#ea580c",
                              border: "1px solid #fed7aa",
                              borderRadius: "6px",
                              cursor: "pointer",
                              transition: "all 0.2s ease",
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
                            Download Invoice
                          </button>

                          {detailHref && (
                            <Link
                              href={detailHref}
                              className="btn dt-btn"
                              style={{
                                fontSize: "12px",
                                padding: "6px 14px",
                                textDecoration: "none",
                              }}
                            >
                              View Cause Page
                            </Link>
                          )}
                        </div>
                      </div>

                      {/* Donations Table for this NGOFundID */}
                      <div
                        style={{
                          overflowX: "auto",
                          borderRadius: "8px",
                          border: "1px solid #e5e7eb",
                          background: "#fff",
                        }}
                      >
                        <table
                          style={{
                            width: "100%",
                            borderCollapse: "collapse",
                            fontSize: "13px",
                            textAlign: "left",
                          }}
                        >
                          <thead>
                            <tr
                              style={{
                                background: "#f8fafc",
                                borderBottom: "1px solid #e2e8f0",
                              }}
                            >
                              <th
                                style={{
                                  padding: "12px 14px",
                                  fontWeight: 600,
                                  color: "#475569",
                                }}
                              >
                                Order No
                              </th>
                              <th
                                style={{
                                  padding: "12px 14px",
                                  fontWeight: 600,
                                  color: "#475569",
                                }}
                              >
                                Date
                              </th>
                              <th
                                style={{
                                  padding: "12px 14px",
                                  fontWeight: 600,
                                  color: "#475569",
                                }}
                              >
                                Transaction ID
                              </th>
                              <th
                                style={{
                                  padding: "12px 14px",
                                  fontWeight: 600,
                                  color: "#475569",
                                }}
                              >
                                Status
                              </th>
                              <th
                                style={{
                                  padding: "12px 14px",
                                  fontWeight: 600,
                                  color: "#475569",
                                  textAlign: "right",
                                }}
                              >
                                Amount
                              </th>
                              <th
                                style={{
                                  padding: "12px 14px",
                                  fontWeight: 600,
                                  color: "#475569",
                                  textAlign: "center",
                                }}
                              >
                                Receipt
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.items.map((row, rIdx) => {
                              const isSuccess =
                                (
                                  row.TransactionStatus ||
                                  row.DonateStatus ||
                                  ""
                                ).toLowerCase() === "success";

                              return (
                                <tr
                                  key={row.OrderNo || row.TransactionID || rIdx}
                                  style={{
                                    borderBottom:
                                      rIdx === group.items.length - 1
                                        ? "none"
                                        : "1px solid #f1f5f9",
                                  }}
                                >
                                  <td
                                    style={{
                                      padding: "12px 14px",
                                      fontWeight: 600,
                                      color: "#0f172a",
                                    }}
                                  >
                                    #{row.OrderNo || "-"}
                                  </td>
                                  <td
                                    style={{
                                      padding: "12px 14px",
                                      color: "#64748b",
                                    }}
                                  >
                                    {row.OrderDate || "-"}
                                  </td>
                                  <td
                                    style={{
                                      padding: "12px 14px",
                                      color: "#475569",
                                      fontFamily: "monospace",
                                      fontSize: "12px",
                                    }}
                                  >
                                    {row.TransactionID ||
                                      row.TransactionID1 ||
                                      "-"}
                                  </td>
                                  <td style={{ padding: "12px 14px" }}>
                                    <span
                                      style={{
                                        fontSize: "11px",
                                        fontWeight: 600,
                                        padding: "3px 8px",
                                        borderRadius: "12px",
                                        color: isSuccess
                                          ? "#16a34a"
                                          : "#dc2626",
                                        background: isSuccess
                                          ? "#dcfce7"
                                          : "#fee2e2",
                                        textTransform: "capitalize",
                                      }}
                                    >
                                      {row.TransactionStatus ||
                                        row.DonateStatus ||
                                        "Success"}
                                    </span>
                                  </td>
                                  <td
                                    style={{
                                      padding: "12px 14px",
                                      fontWeight: 700,
                                      color: "#0f172a",
                                      textAlign: "right",
                                    }}
                                  >
                                    ₹
                                    {Number(
                                      row.OrderTotalAmount || 0,
                                    ).toLocaleString("en-IN")}
                                    .00
                                  </td>
                                  <td
                                    style={{
                                      padding: "10px 14px",
                                      textAlign: "center",
                                    }}
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDownloadInvoice(row, group)
                                      }
                                      title="Download Invoice"
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "5px",
                                        padding: "5px 12px",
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
                                        width="13"
                                        height="13"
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
                                      Invoice
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot>
                            <tr
                              style={{
                                background: "#f8fafc",
                                borderTop: "2px solid #e2e8f0",
                              }}
                            >
                              <td
                                colSpan={4}
                                style={{
                                  padding: "12px 14px",
                                  fontWeight: 700,
                                  color: "#0f172a",
                                  textAlign: "right",
                                }}
                              >
                                Total Amount Donated:
                              </td>
                              <td
                                style={{
                                  padding: "12px 14px",
                                  fontWeight: 700,
                                  color: "#0f172a",
                                  fontSize: "15px",
                                  textAlign: "right",
                                }}
                              >
                                ₹{group.totalAmount.toLocaleString("en-IN")}.00
                              </td>
                              <td></td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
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
            <p className="no-data">No donation available</p>
          </div>
        )}
      </div>

      {/* Hidden printable invoice container */}
      <DonationInvoiceHiddenTemplate
        item={selectedInvoiceItem}
        user={user}
        elementId="hidden-donation-invoice-mydonations"
      />
    </>
  );
};

export default DashboardDonations;
