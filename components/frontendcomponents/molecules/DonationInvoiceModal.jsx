"use client";
import React from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import toast from "react-hot-toast";

const bb = { boxSizing: "border-box" };
const hasDonorValue = (value) => {
  if (value === null || value === undefined) return false;
  const normalized = String(value).trim().toLowerCase();
  return !["", "-", "n/a", "donor", "valued donor"].includes(normalized);
};
const firstDonorValue = (...values) => values.find(hasDonorValue);


const styles = {
  root: {
    ...bb,
    width: "794px",
    height: "1123px",
    margin: "0 auto",
    background: "#fff",
    position: "relative",
    overflow: "hidden",
    padding: "36px 44px",
    fontFamily: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    color: "#1e293b",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  watermark: {
    ...bb,
    position: "absolute",
    inset: 0,
    zIndex: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "none",
  },

  watermarkImg: {
    ...bb,
    width: "360px",
    height: "360px",
    objectFit: "contain",
    opacity: 0.02,
  },
  layer: { ...bb, position: "relative", zIndex: 1 },

  header: {
    ...bb,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "2px solid #f97316",
    paddingBottom: "16px",
    marginBottom: "20px",
  },
  logo: { ...bb, width: "200px" },
  logoImg: { ...bb, height: "100%", width: "100%", objectFit: "contain" },

  titleWrap: { ...bb, textAlign: "center", margin: "14px 0 20px" },
  titleBadge: {
    ...bb,
    display: "inline-block",
    color: "#f36e2a",
    fontSize: "16px",
    fontWeight: 700,
    letterSpacing: "0.5px",
  },

  grid: {
    ...bb,
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "18px",
    marginBottom: "22px",
  },
  card: {
    ...bb,
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    padding: "14px 16px",
    background: "#f8fafc",
  },
  cardTitle: {
    ...bb,
    margin: "0 0 8px",
    fontSize: "11px",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    fontWeight: 700,
  },
  donorName: {
    ...bb,
    fontSize: "14px",
    fontWeight: 700,
    color: "#173254",
    marginBottom: "5px",
  },
  row: { ...bb, fontSize: "12px", color: "#475569", marginBottom: "4px" },
  success: { ...bb, color: "#16a34a", fontWeight: 700 },

  table: {
    ...bb,
    width: "100%",
    tableLayout: "fixed",
    borderCollapse: "collapse",
    marginBottom: "20px",
  },
  theadTr: {
    ...bb,
    background: "#173254",
    color: "#fff",
    textAlign: "left",
    fontSize: "12px",
  },
  th: { ...bb, padding: "10px 12px" },
  thFirst: {
    ...bb,
    padding: "10px 12px",
    width: "180px",
    borderRadius: "6px 0 0 0",
  },
  thLast: {
    ...bb,
    padding: "10px 12px",
    textAlign: "right",
    borderRadius: "0 6px 0 0",
  },
  tbody: { ...bb, fontSize: "12px" },
  tr: { ...bb, borderBottom: "1px solid #e2e8f0" },
  td: { ...bb, padding: "12px", wordWrap: "break-word", wordBreak: "break-word" },
  tdMuted: { ...bb, padding: "12px", color: "#475569", wordWrap: "break-word", wordBreak: "break-word" },
  tdAmount: {
    ...bb,
    padding: "12px",
    fontWeight: 700,
    color: "#173254",
    textAlign: "right",
    fontSize: "13px",
    wordWrap: "break-word",
    wordBreak: "break-word",
  },
  trTotal: {
    ...bb,
    background: "#f8fafc",
    fontWeight: 700,
    borderBottom: "none",
  },
  tdTotalLabel: {
    ...bb,
    padding: "12px",
    textAlign: "left",
    fontSize: "13px",
    color: "#173254",
  },
  tdAmountInWords: {
    ...bb,
    padding: "12px 12px 12px 0px",
    textAlign: "left",
    fontSize: "11px",
    color: "#64748b",
    fontStyle: "italic",
  },
  tdTotalGrand: {
    ...bb,
    padding: "12px",
    textAlign: "right",
    fontSize: "15px",
    color: "#f97316",
  },

  contact: {
    ...bb,
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    padding: "14px 18px",
    background: "#f8fafc",
    marginBottom: "10px",
    fontSize: "12px",
    color: "#475569",
    lineHeight: 1.5,
  },
  contactTitle: {
    ...bb,
    margin: "0 0 4px",
    fontSize: "12px",
    fontWeight: 700,
    color: "#173254",
    textTransform: "uppercase",
  },
  contactAddr: { ...bb, color: "#173254", marginBottom: "2px" },
  contactLink: { color: "#f97316", textDecoration: "none" },
  certifications: { ...bb, marginTop: "0px" },
  msg: { ...bb, fontSize: "11px", margin: "2px 0 0", color: "#475569" },

  footer: {
    ...bb,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingTop: "14px",
    marginTop: "15px",
    borderTop: "1px solid #e2e8f0",
  },
  thanks: { ...bb, margin: "0px 0 0", fontSize: "12px", color: "#94a3b8" },
  disclaimer: { ...bb, margin: "2px 0 0", fontSize: "12px", color: "#94a3b8" },
};

export async function downloadDonationInvoicePdf(targetElementId, orderNo) {
  const element = document.getElementById(targetElementId);

  if (!element) {
    toast.error("Invoice element not found");
    return;
  }

  if (element.dataset.donorInfoPresent === "false") {
    toast.error(
      "Donor information is missing. The receipt cannot be generated.",
    );
    return;
  }

  const toastId = toast.loading("Generating receipt PDF...");

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
    pdf.save(`Donation-Receipt-${orderNo || "Donify"}.pdf`);
    toast.success("Receipt downloaded!", { id: toastId });
  } catch (err) {
    console.error("PDF generation failed:", err);
    toast.error("Failed to generate PDF.", { id: toastId });
  }
}

// Replaces the `.row:last-child { margin-bottom: 0 }` CSS rule
const rowStyle = (isLast, extra = {}) => ({
  ...styles.row,
  ...(isLast ? { marginBottom: 0 } : {}),
  ...extra,
});

function numberToWords(num) {
  if (num === 0) return "Zero";
  const a = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const b = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  const inWords = (n) => {
    if (n < 20) return a[n];
    if (n < 100)
      return b[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + a[n % 10] : "");
    if (n < 1000)
      return (
        a[Math.floor(n / 100)] +
        " Hundred" +
        (n % 100 !== 0 ? " " + inWords(n % 100) : "")
      );
    if (n < 100000)
      return (
        inWords(Math.floor(n / 1000)) +
        " Thousand" +
        (n % 1000 !== 0 ? " " + inWords(n % 1000) : "")
      );
    if (n < 10000000)
      return (
        inWords(Math.floor(n / 100000)) +
        " Lakh" +
        (n % 100000 !== 0 ? " " + inWords(n % 100000) : "")
      );
    return (
      inWords(Math.floor(n / 10000000)) +
      " Crore" +
      (n % 10000000 !== 0 ? " " + inWords(n % 10000000) : "")
    );
  };

  return inWords(num);
}

export function DonationInvoiceHiddenTemplate({
  item,
  user,
  elementId = "hidden-donation-invoice",
  showTipBreakdown = false,
  showNgoName = false,
  Type = "Donation",
}) {
  if (!item) return null;
  const itemsList =
    item.items && Array.isArray(item.items) && item.items.length > 0
      ? item.items
      : [item];
  const firstItem = itemsList[0] || {};
  const isAnonymous = Boolean(
    item.isAnonymous ||
    firstItem.isAnonymous ||
    Number(item.IsAnonymous) === 1 ||
    Number(firstItem.IsAnonymous) === 1,
  );
  const orderNo =
    item.OrderNo ||
    firstItem.OrderNo ||
    item.orderNo ||
    firstItem.orderNo ||
    "N/A";
  const causeName =
    item.CustomerDonateFor ||
    firstItem.CustomerDonateFor ||
    item.name ||
    "Donation Contribution";
  const shouldShowNgoName = showNgoName || Type === "Thankyou";
  const orderDate =
    firstItem.OrderDate ||
    item.OrderDate ||
    firstItem.date ||
    item.date ||
    new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const totalAmount =
    item.totalAmount !== undefined
      ? Number(item.totalAmount)
      : itemsList.reduce((sum, it) => {
        if (showTipBreakdown) {
          const rawTotal =
            it.TotalAmount !== undefined &&
              it.TotalAmount !== null &&
              it.TotalAmount !== ""
              ? typeof it.TotalAmount === "string"
                ? parseFloat(it.TotalAmount.replace(/[^0-9.]/g, ""))
                : Number(it.TotalAmount)
              : typeof it.totalamount === "string"
                ? parseFloat(it.totalamount.replace(/[^0-9.]/g, ""))
                : Number(it.totalamount || 0);

          if (!isNaN(rawTotal) && rawTotal > 0) return sum + rawTotal;

          const rawDon =
            it.OrderTotalAmount !== undefined
              ? typeof it.OrderTotalAmount === "string"
                ? parseFloat(it.OrderTotalAmount.replace(/[^0-9.]/g, ""))
                : Number(it.OrderTotalAmount)
              : typeof it.amount === "string"
                ? parseFloat(it.amount.replace(/[^0-9.]/g, ""))
                : Number(it.amount || 0);

          const rawTip =
            it.OrderTipAmount !== undefined
              ? typeof it.OrderTipAmount === "string"
                ? parseFloat(it.OrderTipAmount.replace(/[^0-9.]/g, ""))
                : Number(it.OrderTipAmount)
              : typeof it.tipamount === "string"
                ? parseFloat(it.tipamount.replace(/[^0-9.]/g, ""))
                : Number(it.tipamount || 0);

          return sum + (Number(rawDon || 0) + Number(rawTip || 0));
        }

        const raw = it.OrderTotalAmount || it.amount || 0;
        const num =
          typeof raw === "string"
            ? parseFloat(raw.replace(/[^0-9.]/g, ""))
            : Number(raw);
        return sum + (num || 0);
      }, 0);

  const amountInWords = numberToWords(Math.round(totalAmount));
  const formattedAmount = `${Number(totalAmount || 0).toLocaleString("en-IN")}.00`;
  const transactionId =
    item.TransactionID ||
    firstItem.TransactionID ||
    item.TransactionID1 ||
    firstItem.TransactionID1 ||
    item.transactionID ||
    "-";
  const status =
    item.TransactionStatus ||
    firstItem.TransactionStatus ||
    item.DonateStatus ||
    firstItem.DonateStatus ||
    item.status ||
    "Success";
  const receiptNameValue = firstDonorValue(
    item.receiptName,
    firstItem.receiptName,
    item.ReceiptName,
    firstItem.ReceiptName,
  );
  const donorNameValue = isAnonymous
    ? "Anonymous"
    : receiptNameValue ||
    firstDonorValue(
      user?.UserFullName,
      user?.CustomerName,
      user?.name,
      user?.firstName
        ? `${user.firstName} ${user.lastName || ""}`.trim()
        : "",
      item?.name,
      firstItem.CustomerName,
      item.CustomerName,
    );
  const donorEmailValue = isAnonymous
    ? ""
    : firstDonorValue(
      user?.CustomerEmailID,
      firstItem.CustomerEmailID,
      item.CustomerEmailID,
    );
  const donorMobileValue = isAnonymous
    ? ""
    : firstDonorValue(
      user?.CustomerMobileNo,
      firstItem.CustomerMobileNo,
      item.CustomerMobileNo,
    );
  const donorPanValue = isAnonymous ? "" : firstItem.CustomerPanCardNo || "";
  const donorAddressValue = isAnonymous
    ? ""
    : firstItem.CustomerFullAddress || "";

  const donorName = donorNameValue || "Valued Donor";
  const donorEmail = donorEmailValue || "";
  const donorMobile = donorMobileValue || "";
  const donorPan = donorPanValue || "";
  const donorAddress = donorAddressValue || "";
  const hasDonorInfo = [
    donorNameValue,
    donorEmailValue,
    donorMobileValue,
    donorPanValue,
    donorAddressValue,
  ].some(hasDonorValue);

  return (
    <div style={{ position: "absolute", left: "-9999px", top: 0 }}>
      <div
        id={elementId}
        style={styles.root}
        data-donor-info-present={hasDonorInfo ? "true" : "false"}
      >
        <div style={styles.watermark}>
          <img
            src="/assets/logo/circlewithd.svg"
            alt="watermark"
            style={styles.watermarkImg}
          />
        </div>
        <div style={styles.layer}>
          <div style={styles.header}>
            <div style={styles.logo}>
              <img
                src="/assets/logo/header-logo.png"
                alt="Donify Circle"
                style={styles.logoImg}
              />
            </div>
          </div>
          <div style={styles.titleWrap}>
            <span style={styles.titleBadge}>Donation Receipt</span>
          </div>
          <div style={styles.grid}>
            <div style={styles.card}>
              <h4 style={styles.cardTitle}>Donor Information</h4>
              <div style={styles.donorName}>{donorName}</div>
              {donorEmail && (
                <div style={rowStyle(false)}>
                  <strong>Email:</strong> {donorEmail}
                </div>
              )}
              {donorMobile && (
                <div style={rowStyle(!donorPan && !donorAddress)}>
                  <strong>Mobile:</strong> +91-{donorMobile}
                </div>
              )}
              {donorPan && (
                <div style={rowStyle(!donorAddress)}>
                  <strong>PAN Card No:</strong> {donorPan}
                </div>
              )}
              {donorAddress && (
                <div style={rowStyle(true)}>
                  <strong>Address:</strong> {donorAddress}
                </div>
              )}
            </div>
            <div style={styles.card}>
              <h4 style={styles.cardTitle}>Receipt Details</h4>
              <div style={rowStyle(false)}>
                <strong>Receipt No:</strong> <span>#{orderNo}</span>
              </div>
              <div style={rowStyle(false)}>
                <strong>Date:</strong> {orderDate}
              </div>
              <div style={rowStyle(false, { wordBreak: "break-all" })}>
                <strong>Transaction ID:</strong> <span>{transactionId}</span>
              </div>
              <div style={rowStyle(false)}>
                <strong>Payment Status:</strong>{" "}
                <span style={styles.success}>{status}</span>
              </div>
              <div style={rowStyle(true)}>
                <strong>Payment Mode:</strong> Online (Verified)
              </div>
            </div>
          </div>
          <table style={styles.table}>
            {showTipBreakdown ? (
              <thead>
                <tr style={styles.theadTr}>
                  {/* <th style={{ ...styles.thFirst, width: "130px" }}>Order No</th> */}
                  {shouldShowNgoName && (
                    <th style={{ ...styles.th, width: "25%" }}>NGO Name</th>
                  )}
                  <th style={{ ...styles.th, width: shouldShowNgoName ? "25%" : "50%" }}>
                    Cause Name
                  </th>
                  <th
                    style={{
                      ...styles.th,
                      textAlign: "center",
                      width: "20%",
                    }}
                  >
                    Donation
                  </th>
                  <th
                    style={{
                      ...styles.th,
                      textAlign: "center",
                      width: "15%",
                    }}
                  >
                    Tip
                  </th>
                  <th style={{ ...styles.thLast, width: "15%" }}>
                    Total Amount
                  </th>
                </tr>
              </thead>
            ) : (
              <thead>
                <tr style={styles.theadTr}>
                  {/* <th style={styles.thFirst}>Order No</th> */}
                  {shouldShowNgoName && (
                    <th style={{ ...styles.th, width: "35%" }}>NGO Name</th>
                  )}
                  <th style={{ ...styles.th, width: shouldShowNgoName ? "35%" : "70%" }}>
                    Cause Name
                  </th>
                  <th style={{ ...styles.th, width: "15%" }}>Date</th>
                  <th style={{ ...styles.thLast, width: "15%" }}>Amount</th>
                </tr>
              </thead>
            )}
            <tbody style={styles.tbody}>
              {itemsList.map((row, idx) => {
                const rowOrderNo = row.OrderNo || row.orderNo || orderNo;
                const rowDate = row.OrderDate || row.date || orderDate;
                const rowCause = row.CustomerDonateFor || row.name || causeName;
                const rawNgoName = String(
                  row.NGOName || item.NGOName || "",
                ).trim();
                const rowNgoName =
                  rawNgoName &&
                    !["NA", "N/A", "-"].includes(rawNgoName.toUpperCase())
                    ? rawNgoName
                    : "Donify Foundation Trust";

                if (showTipBreakdown) {
                  const rawDon =
                    row.OrderTotalAmount !== undefined
                      ? typeof row.OrderTotalAmount === "string"
                        ? parseFloat(
                          row.OrderTotalAmount.replace(/[^0-9.]/g, ""),
                        )
                        : Number(row.OrderTotalAmount)
                      : typeof row.amount === "string"
                        ? parseFloat(row.amount.replace(/[^0-9.]/g, ""))
                        : Number(row.amount || 0);

                  const rawTip =
                    row.OrderTipAmount !== undefined
                      ? typeof row.OrderTipAmount === "string"
                        ? parseFloat(row.OrderTipAmount.replace(/[^0-9.]/g, ""))
                        : Number(row.OrderTipAmount)
                      : typeof row.tipamount === "string"
                        ? parseFloat(row.tipamount.replace(/[^0-9.]/g, ""))
                        : Number(row.tipamount || 0);

                  let rawTot =
                    row.TotalAmount !== undefined &&
                      row.TotalAmount !== null &&
                      row.TotalAmount !== ""
                      ? typeof row.TotalAmount === "string"
                        ? parseFloat(row.TotalAmount.replace(/[^0-9.]/g, ""))
                        : Number(row.TotalAmount)
                      : typeof row.totalamount === "string"
                        ? parseFloat(row.totalamount.replace(/[^0-9.]/g, ""))
                        : Number(row.totalamount || 0);

                  if (isNaN(rawTot) || rawTot <= 0) {
                    rawTot = Number(rawDon || 0) + Number(rawTip || 0);
                  }

                  const rowDonAmt = `${Number(rawDon || 0).toLocaleString("en-IN")}.00`;
                  const rowTipAmt = `${Number(rawTip || 0).toLocaleString("en-IN")}.00`;
                  const rowTotAmt = `${Number(rawTot || 0).toLocaleString("en-IN")}.00`;

                  return (
                    <tr
                      key={row.OrderNo || row.TransactionID || idx}
                      style={styles.tr}
                    >
                      {/* <td style={styles.tdMuted}>#{rowOrderNo}</td> */}
                      {shouldShowNgoName && (
                        <td style={styles.tdMuted}>{rowNgoName}</td>
                      )}
                      <td style={styles.tdMuted}>{rowCause}</td>
                      <td style={{ ...styles.tdAmount, textAlign: "center" }}>
                        ₹{rowDonAmt}
                      </td>
                      <td style={{ ...styles.tdAmount, textAlign: "center" }}>
                        ₹{rowTipAmt}
                      </td>
                      <td style={{ ...styles.tdAmount, color: "#f97316" }}>
                        ₹{rowTotAmt}
                      </td>
                    </tr>
                  );
                }

                const rowRaw = row.OrderTotalAmount || row.amount || 0;
                const rowNum =
                  typeof rowRaw === "string"
                    ? parseFloat(rowRaw.replace(/[^0-9.]/g, ""))
                    : Number(rowRaw);
                const rowAmt = `${Number(rowNum || 0).toLocaleString("en-IN")}.00`;

                return (
                  <tr
                    key={row.OrderNo || row.TransactionID || idx}
                    style={styles.tr}
                  >
                    {/* <td style={styles.tdMuted}>#{rowOrderNo}</td> */}
                    {shouldShowNgoName && (
                      <td style={styles.tdMuted}>{rowNgoName}</td>
                    )}
                    <td style={styles.tdMuted}>{rowCause}</td>
                    <td style={styles.tdMuted}>{rowDate}</td>
                    <td style={styles.tdAmount}>₹{rowAmt}</td>
                  </tr>
                );
              })}
              <tr style={styles.trTotal}>
                {showTipBreakdown ? (
                  <>
                    <td
                      colSpan={shouldShowNgoName ? 2 : 1}
                      style={styles.tdTotalLabel}
                    >
                      Total Amount:
                      <br />
                      <span style={styles.tdAmountInWords}>
                        (Rupees {amountInWords} Only)
                      </span>
                    </td>
                    <td colSpan={2}></td>
                    <td style={{ ...styles.tdTotalGrand, fontSize: formattedAmount.length > 12 ? "11px" : formattedAmount.length > 9 ? "13px" : "15px" }}>₹{formattedAmount}</td>
                  </>
                ) : (
                  <>
                    <td colSpan={1} style={styles.tdTotalLabel}>
                      Total Donated Amount:
                      <br />
                      <span style={styles.tdAmountInWords}>
                        (Rupees {amountInWords} Only)
                      </span>
                    </td>
                    <td colSpan={shouldShowNgoName ? 2 : 1}></td>
                    <td style={{ ...styles.tdTotalGrand, fontSize: formattedAmount.length > 12 ? "11px" : formattedAmount.length > 9 ? "13px" : "15px" }}>₹{formattedAmount}</td>
                  </>
                )}
              </tr>
            </tbody>
          </table>
        </div>

        <div style={{ ...styles.layer, marginTop: "auto" }}>
          <div style={styles.contact}>
            <h5 style={styles.contactTitle}>Contact Us</h5>
            <div style={styles.contactAddr}>
              <strong>Donify Foundation Trust:</strong> Kalkaji, New Delhi –
              110019, India
            </div>
            <div>
              Email:{" "}
              <a href="mailto:info@donify.in" style={styles.contactLink}>
                info@donify.in
              </a>{" "}
              | Phone:{" "}
              <a href="tel:+918796174455" style={styles.contactLink}>
                +91-8796174455
              </a>{" "}
              | Web:{" "}
              <a
                href="https://www.donify.in"
                target="_blank"
                rel="noreferrer"
                style={styles.contactLink}
              >
                {" "}
                www.donify.in
              </a>{" "}
              | PAN:{" "}
              <a href="" style={styles.contactLink}>
                AAFTD4659K
              </a>
            </div>
          </div>

          <div style={styles.contact}>
            <div style={styles.certifications}>
              <p style={styles.msg}>
                Donations made to Donify Foundation Trust are eligible for
                deduction under Section 133 of the Income-tax Act, 2025.
              </p>
              <p style={styles.msg}>
                Trust is registered under Section 354(4) of the Income-tax Act,
                2025, vide Registration No: AAFTD4659KF20261
              </p>
            </div>
          </div>

          <div style={styles.footer}>
            <div>
              <p style={styles.thanks}>
                {" "}
                Thank you for being a part of our mission to create positive
                change!{" "}
              </p>
              <p style={styles.disclaimer}>
                This is a computer-generated receipt issued via the Donify
                platform and requires no physical signature.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export async function downloadNGOInvoicePdf(targetElementId, ngoName) {
  const element = document.getElementById(targetElementId);
  if (!element) {
    toast.error("Invoice element not found");
    return;
  }
  const toastId = toast.loading("Generating NGO invoice PDF...");
  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
    });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
    const sanitizedName = String(ngoName || "NGO").replace(
      /[^a-zA-Z0-9_-]/g,
      "_",
    );
    pdf.save(`NGO-Invoice-${sanitizedName}.pdf`);
    toast.success("Invoice downloaded!", { id: toastId });
  } catch (err) {
    console.error("PDF generation failed:", err);
    toast.error("Failed to generate invoice PDF.", { id: toastId });
  }
}

export function NGOInvoiceHiddenTemplate({
  ngoData = {},
  customerData = {},
  elementId = "hidden-ngo-invoice",
}) {
  const hasValue = (v) =>
    v !== null &&
    v !== undefined &&
    String(v).trim() !== "" &&
    String(v).trim() !== "-";

  const fmt = (n) =>
    Number(n || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // NGO details
  const ngoName =
    ngoData.ngoName || customerData.ngoName || ngoData.NGOName || "Partner NGO";
  const ngoPan = ngoData.ngoPanCardNo || ngoData.NGOPanCardNo || "";
  const ngoDarpan = ngoData.ngoDarpanID || ngoData.NGODarpanID || "";
  const ngoGst =
    ngoData.ngogstRegistrationNo || ngoData.NGOGSTRegistrationNo || "";
  const ngoAddress = ngoData.ngoFullAddress || ngoData.NGOFullAddress || "";
  const ngoRegId = ngoData.ngoRegistrationID || ngoData.NGORegistrationID || "";

  // Signatory details
  const fullName = customerData.customerName || customerData.CustomerName || "";
  const emailId =
    customerData.customerEmailID || customerData.CustomerEmailID || "";
  const mobileNo =
    customerData.customerMobileNo || customerData.CustomerMobileNo || "";

  // Amounts
  const GST_RATE = 18;
  const onboardingCharges = Number(
    ngoData.ngoOnBoardingCharges || ngoData.NGOOnBoardingCharges || 0,
  );
  const gstAmount = (onboardingCharges * GST_RATE) / 100;
  const totalAmount = onboardingCharges + gstAmount;

  const formattedOnboarding = fmt(onboardingCharges);
  const formattedGst = fmt(gstAmount);
  const amountInWords = numberToWords(Math.round(totalAmount));
  const formattedTotal = fmt(totalAmount);

  const invoiceDate = ngoData.IsNGOVerifiedDate
    ? new Date(ngoData.IsNGOVerifiedDate).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    : new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const invoiceNo = hasValue(ngoRegId)
    ? `INV-${ngoRegId}`
    : `INV-NGO-${ngoData.ngoID || Date.now()}`;

  // Only rows that have a value are shown
  const infoRows = [
    { label: "PAN Number", value: ngoPan },
    { label: "Darpan ID", value: ngoDarpan },
    { label: "GST Number", value: ngoGst },
    { label: "NGO Registered Address", value: ngoAddress },
    { label: "Registration ID", value: ngoRegId },
    { label: "Full Name", value: fullName },
    { label: "Email ID", value: emailId },
    { label: "Mobile Number", value: mobileNo },
  ].filter((r) => hasValue(r.value));

  return (
    <div style={{ position: "absolute", left: "-9999px", top: 0 }}>
      <div id={elementId} style={styles.root}>
        <div style={styles.watermark}>
          <img
            src="/assets/logo/circlewithd.svg"
            alt="watermark"
            style={styles.watermarkImg}
          />
        </div>

        <div style={styles.layer}>
          <div style={styles.header}>
            <div style={styles.logo}>
              <img
                src="/assets/logo/header-logo.png"
                alt="Donify"
                style={styles.logoImg}
              />
            </div>
          </div>

          <div style={styles.titleWrap}>
            <span style={styles.titleBadge}>Invoice / Tax Invoice</span>
          </div>

          <div style={styles.grid}>
            <div style={styles.card}>
              <h4 style={styles.cardTitle}>NGO &amp; Signatory Information</h4>

              <div style={styles.donorName}>{ngoName}</div>
              {infoRows.map((r, i) => (
                <div key={r.label} style={rowStyle(i === infoRows.length - 1)}>
                  <strong>{r.label}:</strong> {r.value}
                </div>
              ))}
            </div>

            <div style={styles.card}>
              <h4 style={styles.cardTitle}>Invoice Details</h4>
              
              <div style={rowStyle(false)}>
                <strong style={{ display: "inline-block" }}>Invoice No:</strong>{" "}
                <span>#{invoiceNo}</span>
              </div>
              <div style={rowStyle(false)}>
                <strong style={{ display: "inline-block" }}>Invoice Date:</strong>{" "}
                <span>{invoiceDate}</span>
              </div>
              <div style={rowStyle(true)}>
                <strong style={{ display: "inline-block" }}>GST No:</strong>{" "}
                <span>07AAFTD4659K1ZB</span>
              </div>
            </div>
          </div>

          <table style={styles.table}>
            <thead>
              <tr style={styles.theadTr}>
                <th style={{ ...styles.thFirst, width: "auto" }}>
                  Service / Fee Description
                </th>
                <th style={{ ...styles.th, width: "110px", textAlign: "center" }}>Rate / Terms</th>
                <th
                  style={{ ...styles.th, width: "115px", textAlign: "center" }}
                >
                  Onboarding Fee
                </th>
                <th
                  style={{ ...styles.th, width: "105px", textAlign: "right" }}
                >
                  GST ({GST_RATE}%)
                </th>
                <th style={{ ...styles.thLast, width: "120px" }}>
                  Total Amount
                </th>
              </tr>
            </thead>
            <tbody style={styles.tbody}>
              <tr style={styles.tr}>
                <td style={styles.tdMuted}>
                  <strong>NGO Onboarding Charges</strong>
                  <div>
                    One-time verification, legal compliance and onboarding fee
                    onto the Donify platform
                  </div>
                </td>
                <td style={{ ...styles.tdMuted, textAlign: "center" }}>One-Time</td>
                <td style={{ ...styles.tdAmount, textAlign: "center" }}>₹{formattedOnboarding}</td>
                <td style={styles.tdAmount}>₹{formattedGst}</td>
                <td style={{ ...styles.tdAmount, color: "#f97316" }}>
                  ₹{formattedTotal}
                </td>
              </tr>
              <tr style={styles.trTotal}>
                <td colSpan={4} style={styles.tdTotalLabel}>
                  {/* Total Amount ({GST_RATE}% GST) */}
                  Total Amount (Incl. of GST)
                  <br />
                  <span style={styles.tdAmountInWords}>
                    (Rupees {amountInWords} Only)
                  </span>
                </td>
                <td style={{ ...styles.tdTotalGrand, fontSize: formattedTotal.length > 12 ? "11px" : formattedTotal.length > 9 ? "13px" : "15px" }}>₹{formattedTotal}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style={{ ...styles.layer, marginTop: "auto" }}>
          <div style={styles.contact}>
            <h5 style={styles.contactTitle}>Contact Us</h5>
            <div style={styles.contactAddr}>
              <strong>Donify Foundation Trust:</strong> Kalkaji, New Delhi –
              110019, India
            </div>
            <div>
              Email:{" "}
              <a href="mailto:info@donify.in" style={styles.contactLink}>
                info@donify.in
              </a>{" "}
              | Phone:{" "}
              <a href="tel:+918796174455" style={styles.contactLink}>
                +91-8796174455
              </a>{" "}
              | Web:{" "}
              <a
                href="https://www.donify.in"
                target="_blank"
                rel="noreferrer"
                style={styles.contactLink}
              >
                www.donify.in
              </a>{" "}
              | PAN: <span style={styles.contactLink}>AAFTD4659K</span>
            </div>
          </div>

          <div style={styles.footer}>
            <div>
              <p style={styles.thanks}>
                Thank you for being a part of our mission to create positive
                change!
              </p>
              <p style={styles.disclaimer}>
                This is a computer-generated receipt issued via the Donify
                platform and requires no physical signature.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
