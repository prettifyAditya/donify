import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const updatedBy = "Razorpay Reconciliation";

const logReconciliation = (step, details = {}) =>
  console.info("[razorpay-reconcile]", step, details);

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

async function readJson(response, serviceName) {
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error(`${serviceName} returned an invalid response.`);
  }

  if (!response.ok || body?.success === false) {
    throw new Error(
      body?.message ||
        `${serviceName} request failed with status ${response.status}.`,
    );
  }

  return body;
}

async function sendDonationNotifications({
  order,
  orderNo,
  paymentId,
  amount,
  tipAmount,
  backendUrl,
  backendHeaders,
  appOrigin,
}) {
  const donorName = String(
    order.ReceiptName || order.CustomerName || order.customerName || "Donor",
  ).trim();
  const email = String(
    order.CustomerEmailID || order.customerEmailID || "",
  ).trim();
  const phone = String(
    order.CustomerMobileNo || order.customerMobileNo || "",
  ).trim();
  const causeName = String(order.CustomerDonateFor || "Donify").trim();
  const ngoName = String(order.NGOName || "").trim();
  const receiptNo = String(order.OrderNo || order.OrderInvoiceNo || orderNo);
  const isMonthlyDonation = String(order.CustomerDonateType || "")
    .toLowerCase()
    .includes("monthly");
  const donationDate =
    order.OrderDate ||
    new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  const totalAmount = amount + tipAmount;
  const rows = [
    ["Receipt Number", receiptNo],
    ["Donation Amount", `INR ${amount.toLocaleString("en-IN")}`],
    ["Tip Amount", `INR ${tipAmount.toLocaleString("en-IN")}`],
    ["Total Amount", `INR ${totalAmount.toLocaleString("en-IN")}`],
    ...(ngoName ? [["NGO Name", ngoName]] : []),
    ["Cause Name", causeName],
    [
      "Donation Type",
      isMonthlyDonation ? "Monthly Donation" : "One-Time Donation",
    ],
    ["Transaction ID", paymentId],
    ["Donation Date", donationDate],
  ];
  const table = `<table style="border-collapse:collapse;width:100%">${rows
    .map(
      ([label, value]) =>
        `<tr><td style="border:1px solid #ddd;padding:8px"><strong>${escapeHtml(label)}</strong></td><td style="border:1px solid #ddd;padding:8px">${escapeHtml(value)}</td></tr>`,
    )
    .join("")}</table>`;

  const sendEmail = async (recipient, subject, greeting, message) => {
    if (!recipient) return { status: "skipped" };
    try {
      const response = await fetch(`${backendUrl}/Mail/SendMail`, {
        method: "POST",
        headers: backendHeaders,
        body: JSON.stringify({
          MailTo: recipient,
          Subject: subject,
          Body: `<div style="font-family:Arial,sans-serif;color:#081832"><h2>${escapeHtml(greeting)}</h2><p>${escapeHtml(message)}</p>${table}<p>Thank you for supporting meaningful causes through Donify.</p></div>`,
        }),
        cache: "no-store",
      });
      const text = await response.text();
      let body;
      try {
        body = JSON.parse(text);
      } catch {
        body = null;
      }
      if (!response.ok || body?.success === false) {
        throw new Error(
          body?.message ||
            `Mail API request failed with status ${response.status}.`,
        );
      }
      return { status: "sent" };
    } catch (error) {
      console.error("Donation confirmation email failed:", error?.message);
      return { status: "failed", message: error?.message };
    }
  };

  let sms = { status: "skipped" };
  if (phone) {
    try {
      const smsResponse = await fetch(
        new URL("/api/send-donation-sms", appOrigin),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone,
            donorName,
            amount: totalAmount,
            causeName,
            transactionId: orderNo,
          }),
          cache: "no-store",
        },
      );
      const smsBody = await readJson(smsResponse, "Donation SMS");
      sms = { status: smsBody.success ? "sent" : "failed" };
    } catch (error) {
      console.error("Donation SMS failed:", error?.message);
      sms = { status: "failed", message: error?.message };
    }
  }

  const donorEmail = await sendEmail(
    email,
    "Donation Successful – Thank You for Your Support",
    `Dear ${donorName}`,
    "Your donation has been successfully recorded.",
  );
  const adminEmail = await sendEmail(
    "support@donify.in",
    "New Donation Received – Donify",
    "New donation received",
    `A donation from ${donorName} has been successfully recorded.`,
  );

  return { donorEmail, adminEmail, sms };
}

async function reconcilePayment(
  record,
  backendUrl,
  backendHeaders,
  razorpayAuth,
  appOrigin,
) {
  const orderNo = Number(record?.OrderNo);
  const razorpayOrderId = String(record?.PaymentID || "").trim();
  if (!Number.isInteger(orderNo) || orderNo <= 0 || !razorpayOrderId) {
    throw new Error(
      "The pending payment record is missing a valid order number or Razorpay order ID.",
    );
  }
  logReconciliation("checking pending order", { orderNo });

  const orderResponse = await fetch(
    `${backendUrl}/CustomerDonate/GetDonateByOrderNo/${encodeURIComponent(orderNo)}`,
    { headers: backendHeaders, cache: "no-store" },
  );
  const orderBody = await readJson(orderResponse, "Donation order lookup");
  const order = Array.isArray(orderBody?.data)
    ? orderBody.data[0]
    : orderBody?.data;
  if (!order) {
    throw new Error(`Donation order ${orderNo} was not found.`);
  }

  const donationAmount = Number(
    order.OrderTotalAmount ?? order.orderTotalAmount,
  );
  const tipAmount = Number(
    order.OrderTipAmount ??
      order.orderTipAmount ??
      order.TipAmount ??
      order.tipAmount ??
      0,
  );
  if (
    !Number.isFinite(donationAmount) ||
    donationAmount <= 0 ||
    !Number.isFinite(tipAmount) ||
    tipAmount < 0
  ) {
    throw new Error(
      `Donation order ${orderNo} has an invalid expected amount.`,
    );
  }
  const expectedAmountPaise = Math.round((donationAmount + tipAmount) * 100);
  logReconciliation("loaded expected donation amount", {
    orderNo,
    expectedAmountPaise,
  });

  const paymentsResponse = await fetch(
    `https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpayOrderId)}/payments?count=100`,
    {
      headers: { Authorization: razorpayAuth, Accept: "application/json" },
      cache: "no-store",
    },
  );
  const paymentsBody = await readJson(
    paymentsResponse,
    "Razorpay payments lookup",
  );
  const payments = Array.isArray(paymentsBody?.items) ? paymentsBody.items : [];
  const capturedPayments = payments.filter(
    (payment) =>
      payment?.status === "captured" &&
      payment?.captured === true &&
      payment?.currency === "INR",
  );
  logReconciliation("checked Razorpay payment attempts", {
    orderNo,
    paymentAttempts: payments.length,
    capturedINRPayments: capturedPayments.length,
  });
  const matchingPayment = capturedPayments.find(
    (payment) => Number(payment.amount) === expectedAmountPaise,
  );

  if (!matchingPayment) {
    const status = capturedPayments.length
      ? "captured_amount_mismatch"
      : "not_captured";
    logReconciliation("leaving donation unpaid", { orderNo, status });
    return {
      orderNo,
      razorpayOrderId,
      status,
    };
  }

  logReconciliation("updating donation to success", { orderNo });
  const updateResponse = await fetch(
    `${backendUrl}/CustomerDonate/UpdatePaymentStatus`,
    {
      method: "PATCH",
      headers: backendHeaders,
      body: JSON.stringify({
        orderNo,
        transactionID: matchingPayment.id,
        transactionStatus: "Success",
        customerMonthlyDonorID: 0,
        updatedBy,
        createdBy: updatedBy,
      }),
      cache: "no-store",
    },
  );
  await readJson(updateResponse, "Donation payment status update");
  logReconciliation("donation status updated", { orderNo });
  const notifications = await sendDonationNotifications({
    order,
    orderNo,
    paymentId: matchingPayment.id,
    amount: donationAmount,
    tipAmount,
    backendUrl,
    backendHeaders,
    appOrigin,
  });
  logReconciliation("sent payment success notifications", {
    orderNo,
    notifications,
  });

  return {
    orderNo,
    razorpayOrderId,
    paymentId: matchingPayment.id,
    status: "updated",
    notifications,
  };
}

export async function GET(request) {
  const backendUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  const apiUser =
    process.env.BASIC_AUTH_USER || process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
  const apiPassword =
    process.env.BASIC_AUTH_PASS || process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
  const razorpayKeyId =
    process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;

  logReconciliation("request started", {
    backendHost: backendUrl ? new URL(backendUrl).host : null,
  });

  if (!backendUrl || !apiUser || !apiPassword) {
    return NextResponse.json(
      { success: false, message: "Backend API configuration is incomplete." },
      { status: 500 },
    );
  }
  if (!razorpayKeyId || !razorpayKeySecret) {
    return NextResponse.json(
      { success: false, message: "Razorpay API keys are not configured." },
      { status: 500 },
    );
  }

  const backendHeaders = {
    Authorization: `Basic ${Buffer.from(`${apiUser}:${apiPassword}`).toString("base64")}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  const razorpayAuth = `Basic ${Buffer.from(
    `${razorpayKeyId}:${razorpayKeySecret}`,
  ).toString("base64")}`;

  try {
    const pendingResponse = await fetch(
      `${backendUrl}/CustomerDonate/PaymentNotCapture`,
      { headers: backendHeaders, cache: "no-store" },
    );
    const pendingBody = await readJson(
      pendingResponse,
      "Pending payments lookup",
    );
    const records = Array.isArray(pendingBody?.data) ? pendingBody.data : [];
    logReconciliation("loaded pending donations", {
      totalRecords: records.length,
    });
    const results = [];

    for (const record of records) {
      try {
        results.push(
          await reconcilePayment(
            record,
            backendUrl,
            backendHeaders,
            razorpayAuth,
            new URL(request.url).origin,
          ),
        );
      } catch (error) {
        console.error("Razorpay payment reconciliation failed:", {
          orderNo: record?.OrderNo,
          message: error?.message,
        });
        results.push({
          orderNo: record?.OrderNo ?? null,
          status: "error",
          message: error?.message || "Payment reconciliation failed.",
        });
      }
    }

    const failed = results.filter((result) => result.status === "error").length;
    logReconciliation("request completed", {
      totalRecords: records.length,
      updated: results.filter((result) => result.status === "updated").length,
      notCaptured: results.filter((result) => result.status === "not_captured")
        .length,
      amountMismatch: results.filter(
        (result) => result.status === "captured_amount_mismatch",
      ).length,
      failed,
    });
    return NextResponse.json({
      success: failed === 0,
      totalRecords: records.length,
      updated: results.filter((result) => result.status === "updated").length,
      notCaptured: results.filter((result) => result.status === "not_captured")
        .length,
      amountMismatch: results.filter(
        (result) => result.status === "captured_amount_mismatch",
      ).length,
      failed,
      results,
    });
  } catch (error) {
    console.error("Razorpay payment reconciliation request failed:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Payment reconciliation failed.",
      },
      { status: 502 },
    );
  }
}
