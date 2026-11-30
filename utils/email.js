"use client";
import { useSendMailMutation } from "@/store/backendSlice/mailAPISlice";
const SITE_URL = "https://www.donify.in";

const BRAND = {
  name: "Donify",
  siteUrl: SITE_URL,
  siteText: "www.donify.in",
  adminUrl: `${SITE_URL}/donify-admin`,
  logo: `https://www.donify.in/assets/logo/header-logo.png`,
  email: "support@donify.in",
  address: "Kalkaji, New Delhi – 110019, India",
  orange: "#f36e2a",
  navy: "#081832",
  tint: "#fdf1ea",
  border: "#f0dccf",
  softText: "#b8c0cc",
};

const fmtDate = (v) => {
  if (!v) return "-";
  const s = String(v);
  // Date-only ISO strings (with or without T00:00:00): format without timezone shift
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`; // DD/MM/YYYY
  const d = new Date(s);
  return Number.isNaN(d.getTime())
    ? esc(s)
    : d.toLocaleDateString("en-GB"); // DD/MM/YYYY
};

export const ADMIN_EMAIL = "support@donify.in";
const row = (label, value, width = "") => `<tr>
            <td style="padding: 8px; border: 1px solid ${BRAND.border}; background-color: ${BRAND.tint}; font-weight: 600;${width}">${label}</td>
            <td style="padding: 8px; border: 1px solid ${BRAND.border};">${value}</td>
          </tr>`;

const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const escMultiline = (v) => esc(v).replace(/\r?\n/g, "<br>");

const inr = (v) => {
  const n = Number(v);
  return `₹${Number.isFinite(n) ? n.toLocaleString("en-IN") : esc(v)}`;
};

const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? esc(u) : "#");
const detailsTable = (rows) => `<table style="width: 100%; border-collapse: collapse; margin: 0 0 20px;">${rows.map(([label, value]) => row(label, value, " width: 38%;")).join("")}</table>`;

const heading = (text) => `<h3 style="color: ${BRAND.navy}; font-size: 16px; margin: 25px 0 10px;">${text}</h3>`;
const para = (text) => `<p style="line-height: 22px; font-size: 14px;">${text}</p>`;

const contactRow = (icon, content, last = false) => `
                    <tr>
                      <td style="width: 24px; vertical-align: top; font-size: 14px; line-height: 20px; padding: 0 8px ${last ? "0" : "6px"} 0;">${icon}</td>
                      <td style="vertical-align: top; font-size: 14px; line-height: 20px; color: #666; padding-bottom: ${last ? "0" : "6px"};">${content}</td>
                    </tr>`;


export function generateEmailTemplate(emailType, data = {}) {
  let subject = "";
  let greeting = "";
  let mainContent = "";

  if (emailType === "user_enquiry") {
    subject = "Thank You for Your Enquiry";
    greeting = `Hi ${esc(data.FullName)},`;
    mainContent = `<p style="line-height: 22px; font-size: 14px;">Thank you for your enquiry! We appreciate your interest in <a href="${BRAND.siteUrl}" target="_blank" style="text-decoration: none; font-weight: 700; color: ${BRAND.orange};">${BRAND.name}</a>. Our team will review your submission and get back to you shortly. We look forward to assisting you.</p>`;
  }

  else if (emailType === "admin_enquiry") {
    subject = "New Enquiry Received";
    greeting = `Hi Team ${BRAND.name},`;
    mainContent = `
      <div style="margin: 30px 0;">
        <div style="margin-bottom: 28px;">
          <h2 style="margin: 0 0 6px; font-size: 22px; font-weight: 700; color: ${BRAND.navy};">New Enquiry Received</h2>
          <p style="margin: 0 0 20px; font-size: 13px; color: #444;">
            <strong>${esc(data.FullName)}</strong> submitted an enquiry for <strong>${esc(data.EnquiryFor)}</strong>.
            Please review the details below and follow up promptly.
          </p>
        </div>
        <table style="width: 100%; border-collapse: collapse;">
          ${row("Name:", esc(data.FullName))}
          ${data.EmailID ? row("Email:", `<a href="mailto:${esc(data.EmailID)}" style="color: ${BRAND.orange}; text-decoration: none;">${esc(data.EmailID)}</a>`) : ""}
          ${row("Phone:", esc(data.PhoneNo))}
          ${row("Enquiry Type:", esc(data.EnquiryType))}
          ${row("City:", esc(data.EnquiryFor))}
          ${row("Page Name:", esc(data.PageName))}
          ${row("Message:", escMultiline(data.Message))}
          ${row("Received Date:", esc(data.PostedDate))}
        </table>
      </div>
      <div style="margin: 30px 0; text-align: center;">
        <a href="${BRAND.adminUrl}/manage-enquiries" style="display: inline-block; background-color: ${BRAND.orange}; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 4px; font-weight: 600;">View All Enquiries</a>
      </div>
    `;
  }

  else if (emailType === "otp") {
    subject = `Your Verification Code - ${BRAND.name}`;
    greeting = `Hi ${esc(data.VendorName || "User")},`;

    mainContent = `
    <p style="line-height: 22px; font-size: 14px;">
      Your OTP for logging in to Donify is given below. Please use this OTP to complete your login:
    </p>

    <h2 style="
      text-align: center;
      letter-spacing: 4px;
      color: ${BRAND.navy};
      background: ${BRAND.tint};
      border: 1px dashed ${BRAND.orange};
      padding: 15px;
      border-radius: 5px;
    ">
      ${esc(data.otp)}
    </h2>

    <p style="line-height: 22px; font-size: 14px;">
      This OTP is valid for <b>5 minutes</b>. If you did not request this OTP, please ignore this email.
    </p>
  `;
  }

  else if (emailType === "forgot_password") {
    subject = `Your Login Password - ${BRAND.name}`;
    greeting = `Dear ${esc(data.NGOName || data.CustomerName || "Partner")},`;
    mainContent = `
      ${para(`We received a request to retrieve the login password for your account on ${BRAND.name}.`)}
      ${heading("Your Login Details:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName || data.CustomerName)],
      ["Registered Email:", esc(data.CustomerEmailID || data.Email)],
      ["Your Password:", `<strong style="font-size: 16px; color: ${BRAND.orange}; letter-spacing: 1px;">${esc(data.CustomerPassword)}</strong>`],
    ])}
      ${para("For security reasons, please do not share your password with anyone.")}
    `;
  }

  else if (emailType === "donor_registration") {
    subject = `Welcome to ${BRAND.name} – Registration Successful`;
    greeting = `Dear ${esc(data.DonorName)},`;
    mainContent = `
      ${para(`Welcome to ${BRAND.name}!`)}
      ${para("Your donor registration has been successfully completed. You can now explore campaigns and support causes that matter to you.")}
      ${heading("Registration Details:")}
      ${detailsTable([
      ["Name:", esc(data.DonorName)],
      ["Email:", esc(data.Email)],
      ["Registration Date:", esc(data.RegistrationDate)]
    ])}
      ${para(`Thank you for joining ${BRAND.name} and for being a part of meaningful social initiatives.`)}
    `;
  }



  else if (emailType === "donation_success") {
    subject = "Donation Successful – Thank You for Your Support";
    greeting = `Dear ${esc(data.DonorName)},`;
    const tipAmount = data.TipAmount !== undefined && data.TipAmount !== null ? Number(data.TipAmount) : 0;
    const totalAmount = Number(data.Amount || 0) + tipAmount;
    const monthlyRows = [];
    if (data.IsMonthly || data.DonationType?.toLowerCase()?.includes("monthly") || data.StartDate || data.EndDate) {
      monthlyRows.push(["Donation Type:", esc(data.DonationType || "Monthly Donation")]);
      if (data.StartDate) monthlyRows.push(["Start Date:", esc(data.StartDate)]);
      if (data.EndDate) monthlyRows.push(["End Date:", esc(data.EndDate)]);
      if (data.MonthlyDuration) monthlyRows.push(["Duration:", esc(data.MonthlyDuration)]);
    }

    //Your donation has been successfully processed through ${BRAND.name}.
    mainContent = `
      ${para(`Thank you for your generous contribution.`)}
      ${para("Your donation has been successfully recorded, and your donation receipt is available for your reference.")}
      ${detailsTable([
      ["Receipt Number:", esc(data.ReceiptNumber || data.OrderInvoiceNo)],
      ["Donation Amount:", inr(data.Amount)],
      ["Tip Amount:", inr(tipAmount)],
      ["Total Amount:", inr(totalAmount)],
      ...(data.NGOName ? [["NGO Name:", esc(data.NGOName)]] : []),
      ["Cause Name:", esc(data.CauseName)],
      ...monthlyRows,
      ["Transaction ID:", esc(data.TransactionID)],
      ["Donation Date:", esc(data.DonationDate)],
    ])}
      ${para("Your contribution will be directed towards the selected cause in accordance with the applicable donation and campaign process.")}
      ${heading("Download/View Receipt:")}
      <div style="margin: 0 0 20px;">
        <a href="https://www.donify.in/my-contributions" target="_blank" style="display: inline-block; background-color: ${BRAND.orange}; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 4px; font-weight: 600;">Download / View Receipt</a>
      </div>
      ${para("Please keep this receipt for your records.")}
      ${para(`Thank you for supporting meaningful causes through ${BRAND.name}.`)}
    `;
  }

  else if (emailType === "support_request_received") {
    subject = `Support Request Received – ${BRAND.name}`;
    greeting = `Dear ${esc(data.NGOName || data.DonorName)},`;
    mainContent = `
      ${para("We have successfully received your support request.")}
      ${heading("Support Details:")}
      ${detailsTable([
      ["Ticket ID:", esc(data.TicketID)],
      ["Subject:", esc(data.SupportSubject)],
      ["Request Date:", esc(data.RequestDate)],
      ["Message:", escMultiline(data.SupportMessage)],
    ])}
      ${para("Our support team will review your request and get back to you as soon as possible.")}
      ${para("Please keep your Ticket ID for future reference.")}
    `;
  }

  else if (emailType === "support_ticket_updated") {
    subject = `Support Ticket Updated – ${BRAND.name}`;
    greeting = `Dear ${esc(data.DonorName)},`;
    mainContent = `
      ${para(`There has been an update to your support ticket on ${BRAND.name}.`)}
      ${heading("Ticket Details:")}
      ${detailsTable([
      ["Ticket ID:", esc(data.TicketID)],
      ["Subject:", esc(data.SupportSubject)],
      ["Updated On:", esc(data.UpdatedOn)],
      ["Status:", `<strong style="color: ${BRAND.orange};">${esc(data.TicketStatus)}</strong>`],
      ["Update:", escMultiline(data.SupportUpdate)],
    ])}
      ${para(`Please log in to your ${BRAND.name} account to view the latest update and provide any additional information, if required.`)}
    `;
  }

  else if (emailType === "support_ticket_resolved") {
    subject = `Support Ticket Resolved – ${BRAND.name}`;
    greeting = `Dear ${esc(data.DonorName)},`;
    mainContent = `
      ${para(`Your support request has been successfully resolved by the ${BRAND.name} support team.`)}
      ${heading("Ticket Details:")}
      ${detailsTable([
      ["Ticket ID:", esc(data.TicketID)],
      ["Subject:", esc(data.SupportSubject)],
      ["Resolution Date:", esc(data.ResolutionDate)],
      ["Resolution:", escMultiline(data.ResolutionDetails)],
    ])}
      ${para("If you need further assistance regarding this matter, please contact our support team and mention your Ticket ID.")}
    `;
  }

  else if (emailType === "ngo_registration_request_received") {
    subject = "NGO Registration Request Received – Donify";
    greeting = `Dear ${esc(data.NGOName)},`;
    mainContent = `
      ${para("Thank you for registering your NGO with Donify.")}
      ${para("We have successfully received your NGO registration request. Our team will review the information and documents submitted by you.")}
      ${heading("Registration Details:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["NITI / Darpan No.:", esc(data.NitiNo)],
      ["Submission Date:", esc(data.UpdatedOn)],
    ])}
      ${para("You will receive an email once the review process is completed. If any additional information or documents are required, our team will contact you.")}
      ${para("Thank you for your interest in partnering with Donify.")}
    `;
  }

  // New NGO Registration (sent to Admin)
  else if (emailType === "new_ngo_registration") {
    subject = "New NGO Registration Received – Donify";
    greeting = `Hi Team ${BRAND.name},`;
    mainContent = `
      ${para("A new NGO has registered on the Donify platform and is awaiting review.")}
      ${heading("Registration Details:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["NGO ID:", esc(data.NGOID || "-")],
      ["Darpan / NITI No.:", esc(data.NitiNo || "-")],
      ["Contact Person:", esc(data.ContactPerson || "-")],
      ["Email:", `<a href="mailto:${esc(data.Email)}" style="color: ${BRAND.orange}; text-decoration: none;">${esc(data.Email || "-")}</a>`],
      ["Mobile Number:", esc(data.Mobile || "-")],
      ["Address:", escMultiline(data.Address || "-")],
      ["Registration Date:", esc(data.UpdatedOn)],
    ])}
      <div style="margin: 25px 0; text-align: center;">
        <a href="${BRAND.adminUrl}/manage-ngo" style="display: inline-block; background-color: ${BRAND.orange}; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 4px; font-weight: 600;">Review NGO in Admin Panel</a>
      </div>
    `;
  }

  else if (emailType === "ngo_registration_approved") {
    subject = "NGO Registration Approved – Welcome to Donify";
    greeting = `Dear ${esc(data.NGOName)},`;
    const details = [
      ["NGO Name:", esc(data.NGOName)],
    ];
    if (data.NGOID || data.NGORegistrationID) {
      details.push(["NGO ID:", esc(data.NGORegistrationID || data.NGOID)]);
    }
    if (data.NGOEmailID || data.Email || data.CustomerEmailID) {
      details.push(["Registered Email:", esc(data.NGOEmailID || data.Email || data.CustomerEmailID)]);
    }
    if (data.NGOPassword || data.CustomerPassword || data.Password) {
      details.push(["Login Password:", `<strong style="font-size: 15px; color: ${BRAND.orange}; letter-spacing: 1px;">${esc(data.NGOPassword || data.CustomerPassword || data.Password)}</strong>`]);
    }

    mainContent = `
      ${para("We are pleased to inform you that your NGO registration with Donify has been approved.")}
      ${heading("Your Login & Registration Details:")}
      ${detailsTable(details)}
      ${para("You can now log in to your NGO account using your registered credentials to complete your profile, submit documents, and manage campaigns.")}
      <div style="margin: 25px 0; text-align: center;">
        <a href="${BRAND.siteUrl}" style="display: inline-block; background-color: ${BRAND.orange}; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 4px; font-weight: 600;">Login to NGO Portal</a>
      </div>
      ${para("Thank you for choosing Donify.")}
    `;
  }

  else if (emailType === "ngo_registration_rejected") {
    subject = "NGO Registration Status – Donify";
    greeting = `Dear ${esc(data.NGOName)},`;
    mainContent = `
      ${para("We regret to inform you that your NGO registration request with Donify has not been approved at this time.")}
      ${heading("Registration Details:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["Registration ID:", esc(data.NGORegistrationID || data.NGOID)],
    ])}
      ${para("Please review the provided reason and take the necessary steps, if applicable, before submitting your registration again.")}
      ${para("For any clarification, please contact the Donify support team.")}
    `;
  }

  else if (emailType === "campaign_approved") {
    subject = "Campaign Approved – Donify";
    greeting = `Dear ${esc(data.NGOName)}`;
    mainContent = `
      ${para("Your campaign has been reviewed and approved for publication on Donify.")}
      ${heading("Campaign Details:")}
      ${detailsTable([
      ["Campaign Name:", esc(data.CampaignName)],
      ["Campaign ID:", esc(data.CampaignID)],
      ["Approval Date:", fmtDate(data.ApprovalDate)],
      ["Campaign End Date:", fmtDate(data.CampaignEndDate)],
    ])}
      ${para(`Your campaign is now available on the Donify platform and can receive donations according to the campaign settings.`)}
      ${para("We wish you success with your fundraising initiative.")}
    `;
  }

  else if (emailType === "campaign_rejected") {
    subject = "Campaign Review Update – Donify";
    greeting = `Dear ${esc(data.NGOName)}`;
    mainContent = `
      ${para("Your campaign submission has been reviewed and could not be approved for publication at this time.")}
      ${heading("Campaign Details:")}
      ${detailsTable([
      ["Campaign Name:", esc(data.CampaignName)],
      ["Campaign ID:", esc(data.CampaignID)],
      ["Reason:", esc(data.Reason)],
    ])}
      ${para(`Please review the feedback, make the required changes, and resubmit the campaign for review, if applicable.`)}
      ${para("For assistance, please contact the Donify support team.")}
    `;
  }

  else if (emailType === "new_campaign_submitted") {
    const isUpdate = Boolean(data.IsUpdate);
    subject = isUpdate
      ? "Campaign Updated – Donify"
      : "New Campaign Submitted – Donify";
    greeting = `Dear Admin,`;
    mainContent = `
      ${para(isUpdate
      ? "An existing fundraising campaign has been updated by an NGO and is awaiting review."
      : "A new fundraising campaign has been submitted by an NGO and is awaiting review.")}
      ${heading("Campaign Details:")}
      ${detailsTable([
        ["NGO Name:", esc(data.NGOName)],
        ["Campaign Name:", esc(data.CampaignName)],
        ["Campaign ID:", esc(data.CampaignID)],
        ["Target Amount:", inr(data.TargetAmount)],
        [isUpdate ? "Updated Date:" : "Submission Date:", esc(data.SubmissionDate)],
        ["Campaign End Date:", esc(data.CampaignEndDate)]
      ])}
      ${para("Please review the campaign details and take the appropriate action from the admin panel.")}
    `;
  }

  else if (emailType === "monthly_donation_stop_request") {
    subject = "Monthly Donation Stop Request – Donify";
    greeting = `Dear Admin,`;
    mainContent = `
      ${para("A donor has submitted a request to stop their recurring monthly donation.")}
      ${heading("Donation Stop Request Details:")}
      ${detailsTable([
      ["Donor Name:", esc(data.DonorName)],
      ["Donor Email:", esc(data.DonorEmail)],
      ["Donor Phone:", esc(data.DonorPhone)],
      ["Monthly Cause / Campaign:", esc(data.CauseName || data.MonthlyDonorName)],
      ["Monthly Donation ID:", esc(data.CustomerMonthlyDonorID || data.OrderNo)],
      ["Monthly Amount:", inr(data.Amount)],
      ["Start Date:", esc(data.StartDate)],
      ["End Date:", esc(data.EndDate)],
      ["Request Date:", esc(data.RequestDate)],
      ["Reason:", esc(data.Reason || "User requested to stop monthly recurring donation from dashboard")]
    ])}
      ${para("Please review this request in the admin panel under Monthly Donations.")}
    `;
  }

  else if (emailType === "monthly_donation_cancellation_accepted") {
    subject = "Monthly Donation Cancellation Confirmed – Donify";
    greeting = `Dear ${esc(data.DonorName)},`;
    mainContent = `
      ${para("Your request to stop your recurring monthly donation has been reviewed and accepted by the Donify team.")}
      ${heading("Cancellation Details:")}
      ${detailsTable([
      ["Monthly Donation ID:", esc(data.CustomerMonthlyDonorID)],
      ["Cause / Campaign:", esc(data.CauseName || data.MonthlyDonorName)],
      ["Monthly Amount:", inr(data.Amount)],
      ["Start Date:", esc(data.StartDate)],
      ["End Date:", esc(data.EndDate)],
      ["Cancellation Accepted On:", esc(data.AcceptedDate)],
    ])}
      ${para("No further recurring charges will be made for this donation. If you have already been charged for the current billing cycle, that payment will be processed as your final contribution.")}
      ${para(`If you wish to resume donations or support other causes, you can visit <a href="${BRAND.siteUrl}" target="_blank" style="color: ${BRAND.orange}; text-decoration: none; font-weight: 600;">${BRAND.siteText}</a> at any time.`)}
      ${para(`Thank you for your past contributions through ${BRAND.name}. Your generosity made a real difference.`)}
    `;
  }

  else if (emailType === "new_donation") {
    subject = "New Donation Received – Donify";
    greeting = `Dear Admin,`;

    const tipAmount = data.TipAmount !== undefined && data.TipAmount !== null ? Number(data.TipAmount) : 0;
    const totalAmount = Number(data.Amount || 0) + tipAmount;

    const monthlyRows = [];
    if (data.IsMonthly || data.DonationType?.toLowerCase()?.includes("monthly") || data.StartDate || data.EndDate) {
      monthlyRows.push(["Donation Type:", esc(data.DonationType || "Monthly Donation")]);
      if (data.StartDate) monthlyRows.push(["Start Date:", esc(data.StartDate)]);
      if (data.EndDate) monthlyRows.push(["End Date:", esc(data.EndDate)]);
      if (data.MonthlyDuration) monthlyRows.push(["Duration:", esc(data.MonthlyDuration)]);
    }

    mainContent = `
      ${para("A new donation has been successfully processed through the Donify platform.")}
      ${heading("Donation Details:")}
      ${detailsTable([
      ["Donor Name:", esc(data.DonorName)],
      ["Receipt Number:", esc(data.ReceiptNumber || data.OrderInvoiceNo)],
      ["Donation Amount:", inr(data.Amount)],
      ["Tip Amount:", inr(tipAmount)],
      ["Total Amount:", inr(totalAmount)],
      ["NGO/Cause:", esc(data.CauseName)],
      ...monthlyRows,
      ["Transaction ID:", esc(data.TransactionID)],
      ["Donation Date:", esc(data.DonationDate || data.PaymentDate)],
    ])}
      ${para(`Please log in to the admin panel to view the complete transaction details.`)}
    `;
  }

  else if (emailType === "payment_failure_alertn") {
    subject = "Payment Failure Alert – Donify";
    greeting = `Dear Admin,`;
    mainContent = `
      ${para("A payment attempt on the Donify platform has failed.")}
      ${heading("Payment Details:")}
      ${detailsTable([
      ["Donor Name:", esc(data.DonorName)],
      ["Amount:", inr(data.Amount)],
      ["NGO/Cause:", esc(data.CauseName)],
      ["Transaction ID:", esc(data.TransactionID)],
      ["Payment Date:", esc(data.PaymentDate)],
      ["Failure Reason:", esc(data.FailureReason)]
    ])}
      ${para(`Please review the transaction details from the admin panel and take action if required.`)}
    `;
  }


  // ------------------------------------ Aplied emailjs-------------------



  else if (emailType === "ngo_profile_approved") {
    subject = `NGO Profile Approved – ${BRAND.name}`;
    greeting = `Dear ${esc(data.NGOName)},`;
    mainContent = `
      ${para(`Your NGO profile has been successfully reviewed and approved on ${BRAND.name}.`)}
      ${heading("Profile Details:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["NGO ID:", esc(data.NGOID)],
      ["Approval Date:", esc(data.ApprovalDate)],
    ])}
      ${para(`Your approved profile can now be displayed on the ${BRAND.name} platform as per the applicable platform settings.`)}
      ${para(`Thank you for being a part of ${BRAND.name}.`)}
    `;
  }

  else if (emailType === "ngo_profile_updated") {
    subject = `NGO Profile Updated Successfully – ${BRAND.name}`;
    greeting = `Dear ${esc(data.NGOName)},`;
    mainContent = `
      ${para(`Your NGO profile has been successfully updated on ${BRAND.name}.`)}
      ${heading("Update Details:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["NGO ID:", esc(data.NGOID)],
      ["Updated On:", esc(data.UpdatedOn)],
      ["Updated Information:", escMultiline(data.UpdatedDetails)],
    ])}
      ${para(`If you did not make this change, please contact the ${BRAND.name} support team immediately.`)}
    `;
  }

  // 14 Additional Documents Required
  else if (emailType === "additional_documents_required") {
    subject = "Additional Documents Required for NGO Registration – Donify";
    greeting = `Dear ${esc(data.NGOName)},`;
    mainContent = `
      ${para("To continue the verification process for your NGO registration, we require some additional documents or information.")}
      ${heading("Registration Details:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["Registration ID:", esc(data.NGOID) ?? ""],
      ["Required Documents:", ""],
      ["Submission Deadline:", ""],
    ])}
      ${para("Please log in to your Donify account and submit the requested documents at the earliest.")}
      ${para("Your registration review will continue once the required information has been received.")}
    `;
  }

  // 15 Additional Documents Required
  else if (emailType === "additional_documents_required") {
    subject = "Additional Documents Required for NGO Registration – Donify";
    greeting = `Dear ${esc(data.NGOName)},`;
    mainContent = `
      ${para("To continue the verification process for your NGO registration, we require some additional documents or information.")}
      ${heading("Registration Details:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["Registration ID:", esc(data.NGOID) ?? ""],
      ["Required Documents:", ""],
      ["Submission Deadline:", ""],
    ])}
      ${para("Please log in to your Donify account and submit the requested documents at the earliest.")}
      ${para("Your registration review will continue once the required information has been received.")}
    `;
  }

  // 18 Campaign Ending Soon
  else if (emailType === "campaign_ending_soon") {
    subject = "Your Campaign Is Ending Soon – Donify";
    greeting = `Dear ${esc(data.NGOName)}`;
    mainContent = `
      ${para("This is a reminder that your campaign on Donify is ending soon.")}
      ${heading("Campaign Details:")}
      ${detailsTable([
      ["Campaign Name:", "Campaign Name to be filled here"],
      ["Campaign ID:", "Campaign ID to be filled here"],
      ["Campaign END Date:", ""],
      ["Days Remaining:", ""],
      ["Amount Raised:", ""],
    ])}
      ${para(`Please review the feedback, make the required changes, and resubmit the campaign for review, if applicable.`)}
      ${para("For assistance, please contact the Donify support team.")}
    `;
  }


  // 20 Payout Successful
  else if (emailType === "payout_successful") {
    subject = "Payout Processed Successfully – Donify";
    greeting = `Dear ${esc(data.NGOName)}`;
    mainContent = `
      ${para("We are pleased to inform you that your payout has been successfully processed.")}
      ${heading("Payout Details:")}
      ${detailsTable([
      ["Payout Amount:", "Campaign Name to be filled here"],
      ["Payout ID:", "Campaign ID to be filled here"],
      ["Campaign:", ""],
      ["Bank Account:", ""],
      ["Processing Date:", ""],
    ])}
      ${para(`Please check your registered bank account for the credited amount.`)}
    `;
  }

  // 21 Bank Details Updated
  else if (emailType === "bank_details_updated") {
    subject = "Bank Details Updated Successfully – Donify";
    greeting = `Dear ${esc(data.NGOName)}`;
    mainContent = `
      ${para("Your bank account details have been successfully updated on your Donify account.")}
      ${heading("Update Details:")}
      ${detailsTable([
      ["NGO Name:", "Campaign Name to be filled here"],
      ["NGO ID:", "Campaign ID to be filled here"],
      ["Bank Account:", ""],
      ["Updated On:", ""],
    ])}
      ${para(`If you did not make this change, please contact the Donify support team immediately.`)}
    `;
  }

  // 22 Password Reset
  else if (emailType === "password_reset") {
    subject = "Password Reset Request – Donify";
    greeting = `Dear ${esc(data.NGOName)}`;
    mainContent = `
      ${para("We received a request to reset the password for your Donify account.")}
      ${para("Please use the link below to create a new password:")}
      ${para("Password Reset Link")}
      ${para("This link will remain valid for {Validity Period}.")}
      ${para(`If you did not request a password reset, you can safely ignore this email. For security reasons, please do not share your password or reset link with anyone.`)}
    `;
  }

  // 23 Email Address Changed
  else if (emailType === "email_address_changed") {
    subject = "Email Address Updated Successfully – Donify";
    greeting = `Dear ${esc(data.NGOName)}`;
    mainContent = `
      ${para("The email address associated with your Donify account has been successfully updated.")}
      ${heading("Account Details:")}
      ${detailsTable([
      ["NGO Name:", "Campaign Name to be filled here"],
      ["NGO ID:", "Campaign ID to be filled here"],
      ["Previous Email:", ""],
      ["New Email:", ""],
      ["Updated On:", ""],
    ])}
      ${para(`If you did not make this change, please contact the Donify support team immediately to secure your account.`)}
    `;
  }

  // 24 Mobile Number Changed
  else if (emailType === "email_address_changed") {
    subject = "Mobile Number Updated Successfully – Donify";
    greeting = `Dear ${esc(data.NGOName)}`;
    mainContent = `
      ${para("The mobile number associated with your Donify account has been successfully updated.")}
      ${heading("Account Details:")}
      ${detailsTable([
      ["NGO Name:", "Campaign Name to be filled here"],
      ["NGO ID:", "Campaign ID to be filled here"],
      ["Previous Mobile Number:", ""],
      ["New Mobile Number:", ""],
      ["Updated On:", ""],
    ])}
      ${para(`If you did not make this change, please contact the Donify support team immediately.`)}
    `;
  }

  // 25 Account Deactivated
  else if (emailType === "account_deactivated") {
    subject = "Donify NGO Account Deactivated";
    greeting = `Dear ${esc(data.NGOName)}`;
    mainContent = `
      ${para("Your NGO account on Donify has been deactivated.")}
      ${heading("Account Details:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["Deactivation Date:", esc(data.DeactivationDate)],
      ["Reason:", esc(data.Reason || "Deactivated by Donify admin")]
    ])}
      ${para(`While your account is deactivated, access to applicable Donify services and account features may be restricted.`)}
      ${para(`If you believe this deactivation was made in error or would like further information, please contact the Donify support team.`)}
    `;
  }

  // 26 Account Reactivated
  else if (emailType === "account_reactivated") {
    subject = "Donify NGO Account Reactivated Successfully";
    greeting = `Dear ${esc(data.NGOName)}`;
    mainContent = `
      ${para("We are pleased to inform you that your NGO account on Donify has been successfully reactivated.")}
      ${heading("Account Details:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["Reactivation Date:", esc(data.ReactivationDate)]
    ])}
      ${para(`You can now log in to your Donify account and continue using the available NGO services and features.`)}
      ${para(`Thank you for being a part of Donify.`)}
    `;
  }

  // 25 Account Reactivated
  else if (emailType === "account_deactivated") {
    subject = "Donify NGO Account Reactivated Successfully";
    greeting = `Dear ${esc(data.NGOName)}`;
    mainContent = `
      ${para("We are pleased to inform you that your NGO account on Donify has been successfully reactivated.")}
      ${heading("Account Details:")}
      ${detailsTable([
      ["NGO Name:", "Campaign Name to be filled here"],
      ["NGO ID:", "Campaign ID to be filled here"],
      ["Reactivation Date:", ""]
    ])}
      ${para(`You can now log in to your Donify account and continue using the available NGO services and features.`)}
      ${para(`Thank you for being a part of Donify.`)}
    `;
  }

  // 25 New NGO Registration
  else if (emailType === "new_ngo_registration") {
    subject = "New NGO Registration Received – Donify";
    greeting = `Dear Admin,`;
    mainContent = `
      ${para("A new NGO has registered on the Donify platform and is awaiting review.")}
      ${heading("Registration Details:")}
      ${detailsTable([
      ["NGO Name:", "Campaign Name to be filled here"],
      ["Registration ID:", "Campaign ID to be filled here"],
      ["Contact Person:", ""],
      ["Email:", ""],
      ["Mobile Number:", ""],
      ["Registration Date:", ""]
    ])}
      ${para(`Please log in to the admin panel to review the submitted information and documents.`)}
    `;
  }
  // NGO Publicly Listed / Agreement Ready for Verification
  else if (emailType === "ngo_publicly_listed") {
    subject = `Your NGO is Now Listed on Donify – Agreement Ready for Verification`;
    greeting = `Dear ${esc(data.NGOName || data.CustomerName || "Partner")},`;
    mainContent = `
      ${para("We are delighted to inform you that your NGO <strong>" + esc(data.NGOName) + "</strong> is now publicly listed on the <strong>Donify</strong> platform.")}
      ${para("Your official <strong>NGO Platform Participation Agreement</strong> has been generated and is now ready for your review and verification in your dashboard.")}
      ${heading("Listing & Agreement Summary:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["NGO ID:", esc(data.NGOID || "-")],
      ["Listing Status:", "<span style='color: #16a34a; font-weight: 600;'>Publicly Listed (Active)</span>"],
      ["Date:", new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })],
    ])}
      ${para("Please review the agreement terms under the <strong>NGO Agreement</strong> tab in your dashboard and complete the verification.")}
      ${para("If you have any questions or need assistance, please reach out to us at <a href='mailto:support@donify.in' style='color: " + BRAND.orange + "; text-decoration: none;'>support@donify.in</a>.")}
    `;
  }

  // NGO Agreement Verified (Admin Notification)
  else if (emailType === "ngo_agreement_verified") {
    subject = `NGO Agreement Verified: ${esc(data.NGOName || "NGO")}`;
    greeting = `Hi Team Donify,`;
    mainContent = `
      <div style="margin: 20px 0;">
        <div style="margin-bottom: 20px;">
          <h2 style="margin: 0 0 6px; font-size: 20px; font-weight: 700; color: ${BRAND.navy};">NGO Agreement Verified Successfully</h2>
          <p style="margin: 0 0 15px; font-size: 14px; color: #444;">
            <strong>${esc(data.NGOName)}</strong> has successfully verified and signed their Master NGO Platform Participation Agreement.
          </p>
        </div>
        ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["NGO ID:", esc(data.NGOID || "-")],
      ["Verified Date:", new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) + " " + new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })],
      ["Verification Status:", "<span style='color: #16a34a; font-weight: 600;'>Verified &amp; Signed</span>"],
    ])}
      </div>
      <div style="margin: 28px 0; text-align: center;">
        <a href="${BRAND.adminUrl}/add-ngo?id=${esc(data.NGOID)}" style="display: inline-block; background-color: ${BRAND.orange}; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">View NGO in Admin Panel</a>
      </div>
    `;
  }

  // 28 Refund Request
  else if (emailType === "refund_request") {
    subject = "New Refund Request Received – Donify";
    greeting = `Dear Admin,`;
    mainContent = `
      ${para("A refund request has been submitted for a donation made through the Donify platform.")}
      ${heading("Refund Details:")}
      ${detailsTable([
      ["Donor Name:", "Campaign Name to be filled here"],
      ["Donation Amount:", "Campaign ID to be filled here"],
      ["Refund Amount:", ""],
      ["NGO/Cause:", ""],
      ["Transaction ID:", ""],
      ["Refund Reason:", ""],
      ["Request Date:", ""]
    ])}
      ${para(`Please review the request and process the refund as applicable.`)}
    `;
  }

  // 29 Payout Request
  else if (emailType === "payout_request") {
    subject = "New Payout Request – Donify";
    greeting = `Dear Admin,`;
    mainContent = `
      ${para("A new payout request has been submitted by an NGO through the Donify platform.")}
      ${heading("Payout Details:")}
      ${detailsTable([
      ["NGO Name:", "Campaign Name to be filled here"],
      ["NGO ID:", "Campaign ID to be filled here"],
      ["Campaign:", ""],
      ["Payout Amount:", ""],
      ["Payout Request ID:", ""],
      ["Request Date:", ""]
    ])}
      ${para(`Please review the payout details and process the request from the admin panel.`)}
    `;
  }
  // 30  Payout Failure
  else if (emailType === "payout_request") {
    subject = "Payout Failure Alert – Donify";
    greeting = `Dear Admin,`;
    mainContent = `
      ${para("A payout transaction for an NGO has failed.")}
      ${heading("Payout Details:")}
      ${detailsTable([
      ["NGO Name:", "Campaign Name to be filled here"],
      ["NGO ID:", "Campaign ID to be filled here"],
      ["Payout Amount:", ""],
      ["Payout ID:", ""],
      ["Failure Date:", ""],
      ["Failure Reason:", ""]
    ])}
      ${para(`Please review the payout and bank details and take the necessary action.`)}
    `;
  }
  // 31  Report/Complaint Received
  else if (emailType === "report_complaint_received") {
    subject = "New Report/Complaint Received – Donify";
    greeting = `Dear Admin,`;
    mainContent = `
      ${para("A new report or complaint has been submitted on the Donify platform and requires your review.")}
      ${heading("Report Details:")}
      ${detailsTable([
      ["Report ID:", "Campaign Name to be filled here"],
      ["Submitted By:", "Campaign ID to be filled here"],
      ["Email:", ""],
      ["Related NGO/Campaign:", ""],
      ["Report Type:", ""],
      ["Submitted On:", ""],
      ["Description:", ""],
    ])}
      ${para(`Please review the report and take appropriate action through the admin panel.`)}
    `;
  }

  // 32  New Contact Enquiry
  else if (emailType === "new_contact_enquiry") {
    subject = "New Contact Enquiry Received – Donify";
    greeting = `Dear Admin,`;
    mainContent = `
      ${para("A new enquiry has been submitted through the Donify contact form.")}
      ${heading("Enquiry Details:")}
      ${detailsTable([
      ["Name:", "Campaign Name to be filled here"],
      ["Email:", "Campaign ID to be filled here"],
      ["Email:", ""],
      ["Mobile Number:", ""],
      ["Subject:", ""],
      ["Submitted On:", ""],
      ["Message:", ""],
    ])}
      ${para(`Please review the enquiry and respond to the sender as required.`)}
    `;
  }

  // 33  Document Submission
  else if (emailType === "document_submission") {
    subject = "New Document Submission Received – Donify";
    greeting = `Dear Admin,`;
    mainContent = `
      ${para("An NGO has submitted documents for verification on the Donify platform.")}
      ${heading("Document Details:")}
      ${detailsTable([
      ["NGO Name:", "Campaign Name to be filled here"],
      ["NGO ID:", "Campaign ID to be filled here"],
      ["Registration ID:", ""],
      ["Document Type:", ""],
      ["Submitted On:", ""],
      ["Submission Status:", ""]
    ])}
      ${para(`Please log in to the admin panel to review and verify the submitted documents.`)}
    `;
  }

  // NGO Section Updated / Submitted (Admin Notification)
  else if (emailType === "ngo_section_updated") {
    subject = `NGO Update Alert: ${esc(data.SectionName || "Section")} Updated for ${esc(data.NGOName || "NGO")}`;
    greeting = `Hi Team Donify Trust,`;
    mainContent = `
      <div style="margin: 20px 0;">
        <div style="margin-bottom: 20px;">
          <h2 style="margin: 0 0 6px; font-size: 20px; font-weight: 700; color: ${BRAND.navy};">NGO Section Updated</h2>
          <p style="margin: 0 0 15px; font-size: 14px; color: #444;">
            An update has been submitted for NGO partner <strong>${esc(data.NGOName || "NGO Partner")}</strong> on the Donify platform.
          </p>
        </div>
        ${detailsTable([
      ["NGO Name:", esc(data.NGOName || "-")],
      ["Section Updated:", `<span style="color: ${BRAND.orange}; font-weight: 700;">${esc(data.SectionName || "-")}</span>`],
      ["Details / Action:", esc(data.ActionDetails || "Updated successfully")],
      ["Updated By:", esc(data.UpdatedBy || "NGO Partner")],
      ["Updated Date & Time:", esc(data.UpdatedOn || new Date().toLocaleString("en-IN"))],
    ])}
      </div>
      ${para("Please log in to the admin panel to review the updated information and documents.")}
    `;
  }

  // NGO Section Updated Notification (Sent to NGO / User)
  else if (emailType === "ngo_user_section_updated") {
    subject = `NGO Profile Update: ${esc(data.SectionName || "Details")} – ${BRAND.name}`;
    greeting = `Dear ${esc(data.NGOName || data.CustomerName || "NGO Partner")},`;
    const rows = [
      ["NGO Name:", esc(data.NGOName || "-")],
      ["Section Updated:", `<span style="color: ${BRAND.orange}; font-weight: 700;">${esc(data.SectionName || "-")}</span>`],
      ["Details / Action:", esc(data.ActionDetails || "Updated successfully")],
    ];
    if (data.Status) {
      rows.push(["Status:", `<span style="color: #16a34a; font-weight: 600;">${esc(data.Status)}</span>`]);
    }
    rows.push(["Updated Date & Time:", esc(data.UpdatedOn || new Date().toLocaleString("en-IN"))]);

    mainContent = `
      <div style="margin: 20px 0;">
        <div style="margin-bottom: 20px;">
          <h2 style="margin: 0 0 6px; font-size: 20px; font-weight: 700; color: ${BRAND.navy};">NGO Profile Update Notification</h2>
          <p style="margin: 0 0 15px; font-size: 14px; color: #444;">
            Your NGO profile details for <strong>${esc(data.SectionName || "your account")}</strong> have been updated on the ${BRAND.name} platform.
          </p>
        </div>
        ${detailsTable(rows)}
      </div>
      ${para("If you have any questions or did not request these changes, please contact the Donify support team at <a href='mailto:support@donify.in' style='color: " + BRAND.orange + "; text-decoration: none;'>support@donify.in</a>.")}
    `;
  }

  // Monthly Donation Stop Request (Sent to Admin)
  else if (emailType === "monthly_donation_stop_request") {
    subject = `Monthly Donation Stop Request: ${esc(data.DonorName || "Donor")} - ${esc(data.MonthlyDonorName || data.CauseName || "Monthly Support")}`;
    greeting = `Hi Team ${BRAND.name},`;
    mainContent = `
      <div style="margin: 20px 0;">
        <div style="margin-bottom: 20px;">
          <h2 style="margin: 0 0 6px; font-size: 20px; font-weight: 700; color: ${BRAND.navy};">Monthly Donation Stop Request</h2>
          <p style="margin: 0 0 15px; font-size: 14px; color: #444;">
            A donor has requested to stop their recurring monthly donation subscription. Please review the details below:
          </p>
        </div>
        ${detailsTable([
      ["Donor Name:", esc(data.DonorName || "-")],
      ["Donor Email:", `<a href="mailto:${esc(data.DonorEmail)}" style="color: ${BRAND.orange}; text-decoration: none;">${esc(data.DonorEmail || "-")}</a>`],
      ["Donor Phone:", esc(data.DonorPhone || "-")],
      ["Cause / Campaign:", esc(data.MonthlyDonorName || data.CauseName || "-")],
      ["Donor Subscription ID:", esc(data.CustomerMonthlyDonorID || "-")],
      ["Monthly Amount:", inr(data.Amount || 0)],
      ["Start Date:", esc(data.StartDate || "-")],
      ["End Date / Status:", esc(data.EndDate || "Ongoing")],
      ["Request Date:", esc(data.RequestDate || new Date().toLocaleDateString("en-IN"))],
      ["Reason / Note:", esc(data.Reason || "User requested cancellation via Dashboard")],
    ])}
      </div>
      <div style="margin: 30px 0; text-align: center;">
        <a href="${BRAND.adminUrl}/monthly-donate" style="display: inline-block; background-color: ${BRAND.orange}; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 4px; font-weight: 600;">Manage Monthly Donors</a>
      </div>
    `;
  }

  // Monthly Donation Cancellation Accepted (Sent to Donor)
  else if (emailType === "monthly_donation_cancellation_accepted") {
    subject = `Monthly Donation Cancellation Confirmed - ${BRAND.name}`;
    greeting = `Dear ${esc(data.DonorName || "Donor")},`;
    mainContent = `
      <div style="margin: 20px 0;">
        <div style="margin-bottom: 20px;">
          <h2 style="margin: 0 0 6px; font-size: 20px; font-weight: 700; color: ${BRAND.navy};">Monthly Donation Cancellation Confirmed</h2>
          <p style="margin: 0 0 15px; font-size: 14px; color: #444;">
            As per your request, your monthly recurring donation for <strong>${esc(data.MonthlyDonorName || data.CauseName || "Monthly Support")}</strong> has been cancelled and auto-renew has been turned off.
          </p>
        </div>
        ${detailsTable([
      ["Donor Name:", esc(data.DonorName || "-")],
      ["Subscription ID:", esc(data.CustomerMonthlyDonorID || "-")],
      ["Cause Name:", esc(data.MonthlyDonorName || data.CauseName || "-")],
      ["Monthly Amount:", inr(data.Amount || 0)],
      ["Start Date:", esc(data.StartDate || "-")],
      ["Cancellation Date:", esc(data.AcceptedDate || new Date().toLocaleDateString("en-IN"))],
      ["Auto-Renew Status:", `<span style="color: #ef4444; font-weight: 600;">Cancelled / Inactive</span>`],
    ])}
      </div>
      ${para("We truly appreciate your past contributions and continuous support towards creating a positive impact.")}
      ${para("If you ever wish to resume your monthly support or explore other causes, you can always visit <a href='" + BRAND.siteUrl + "' style='color: " + BRAND.orange + "; text-decoration: none; font-weight: 600;'>our platform</a>.")}
      ${para("If you did not request this cancellation or have any questions, please feel free to reach out to our team at <a href='mailto:support@donify.in' style='color: " + BRAND.orange + "; text-decoration: none;'>support@donify.in</a>.")}
    `;
  }

  // Payment released to NGO (sent to NGO)
  else if (emailType === "ngo_payment_received") {
    subject = `Payment Send – ${BRAND.name}`;
    greeting = `Dear ${esc(data.NGOName || "NGO Partner")},`;
    mainContent = `
      ${para(`We are pleased to inform you that a payment has been released to your NGO by ${BRAND.name}.`)}
      ${heading("Payment Details:")}
      ${detailsTable([
      ["NGO Name:", esc(data.NGOName)],
      ["Cause / Campaign:", esc(data.CauseName)],
      ["Gross Amount:", inr(data.GrossAmount)],
      ["Platform Fee:", inr(data.PlatformFee)],
      ["Amount Paid to You:", `<strong style="color: ${BRAND.orange}; font-size: 15px;">${inr(data.TotalPayments)}</strong>`],
      ["Payment Mode:", esc(data.PaymentMode)],
      ...(data.PaymentModeDescription ? [["Notes:", escMultiline(data.PaymentModeDescription)]] : []),
      ["Payment Date:", esc(data.PaymentDate)],
    ])}
      ${para("Please check your registered bank account or payment channel for the credited amount. If you do not see it within a few working days, contact our support team with the details above.")}
    `;
  }

  // New support ticket (sent to Admin)
  else if (emailType === "admin_support_ticket_created") {
    subject = `New Support Ticket #${esc(data.TicketID)} – ${esc(data.NGOName || data.DonorName || "NGO")}`;
    greeting = `Hi Team ${BRAND.name},`;
    mainContent = `
      ${para(`<strong>${esc(data.NGOName || data.DonorName || "An NGO")}</strong> has raised a new support ticket on the ${BRAND.name} platform.`)}
      ${heading("Ticket Details:")}
      ${detailsTable([
      ["Ticket ID:", esc(data.TicketID)],
      ["Category:", esc(data.Category)],
      ["Related Fund:", esc(data.FundName || "-")],
      ["NGO Name:", esc(data.NGOName || data.DonorName || "-")],
      ["Contact Person:", esc(data.DonorName || "-")],
      ["Email:", `<a href="mailto:${esc(data.DonorEmail)}" style="color: ${BRAND.orange}; text-decoration: none;">${esc(data.DonorEmail || "-")}</a>`],
      ["Phone:", esc(data.DonorPhone || "-")],
      ["Raised On:", esc(data.RequestDate)],
      ["Issue Details:", escMultiline(data.SupportMessage)],
    ])}
    `;
  }

  // Customer reply on a support ticket (sent to Admin)
  else if (emailType === "admin_support_ticket_reply") {
    subject = `New Reply on Support Ticket #${esc(data.TicketID)} – ${esc(data.NGOName || data.DonorName || "NGO")}`;
    greeting = `Hi Team ${BRAND.name},`;
    mainContent = `
      ${para(`<strong>${esc(data.NGOName || data.DonorName || "An NGO")}</strong> has replied to an existing support ticket.`)}
      ${heading("Ticket Details:")}
      ${detailsTable([
      ["Ticket ID:", esc(data.TicketID)],
      ["Category:", esc(data.Category || "-")],
      ["Related Fund:", esc(data.FundName || "-")],
      ["NGO Name:", esc(data.NGOName || data.DonorName || "-")],
      ["Contact Person:", esc(data.DonorName || "-")],
      ["Email:", esc(data.DonorEmail || "-")],
      ["Replied On:", esc(data.RequestDate)],
      ["Reply:", escMultiline(data.SupportMessage)],
    ])}
    `;
  }

  return {
    subject,
    html: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${subject}</title>
  </head>
  <body style="margin: 0; padding: 0; font-family: Verdana, Geneva, Tahoma, sans-serif; background-color: #f4f4f4;">
    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f4f4f4;">
      <tr>
        <td align="center" style="padding: 30px 15px; background-color: #f4f4f4;">
          <table width="100%" border="0" cellspacing="0" cellpadding="0"
            style="max-width: 700px; margin: 0 auto; background-color: #ffffff;">

            <!-- Header -->
            <tr style="background-color: #ffffff;">
              <td style="padding: 8px 10px; border-bottom: 4px solid ${BRAND.orange};" colspan="2">
                <a href="${BRAND.siteUrl}" target="_blank" style="display: block;">
                  <img src="${BRAND.logo}" width="260"
                    style="display: block; width: 260px; max-width: 100%; height: auto; border: 0;" />
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding: 40px 20px 20px; font-size: 14px; color: #666666;">
                <p style="color: ${BRAND.navy}; font-weight: 600; font-size: 14px;">${greeting}</p>
                ${mainContent}
              </td>
            </tr>
            <tr>
              <td
                colspan="2"
                style="
                  padding: 20px 20px 30px;
                  font-size: 14px;
                  color: #666;
                  line-height: 1.5;
                "
              >
                <table
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                  style="width: 100%"
                >
                  <tr style="display: flex; align-items: center">
                    <td
                      style="
                        vertical-align: top;
                        border-left: 3px solid #f36e2a;
                        padding-left: 15px;
                      "
                    >
                      <h6
                        style="
                          font-size: 14px;
                          line-height: 18px;
                          font-weight: 700;
                          color: #081832;
                          margin: 0;
                        "
                      >
                        Team Donify
                      </h6>
                      <div style="margin-top: 5px; line-height: 1.4">
                        <div style="color: #666">
                          <a
                            href="javascript:;"
                            style="
                              color: #666;
                              text-decoration: none;
                              font-size: 14px;
                              display: flex;
                              justify-content: start;
                              align-items: center !important;
                              gap: 10px;
                              margin-bottom: 5px;
                            "
                          >
                            <figure style="width: 16px; margin: 0; padding: 2px; height: 20px;">
                              <img src="https://www.donify.in/assets/logo/location.svg" alt="" style="width: 16px; height: 100%; object-fit: contain;" />
                            </figure>
                            Kalkaji, New Delhi – 110019, India
                          </a>
                        </div>
                        <div>
                          <a
                            href="mailto:support@donify.in"
                            style="
                              color: #666;
                              text-decoration: none;
                              font-size: 14px;
                              display: flex;
                              justify-content: start;
                              align-items: center !important;
                              gap: 10px;
                            "
                          >
                            <figure style="width: 16px; margin: 0; padding: 2px; height: 20px;">
                              <img src="https://www.donify.in/assets/logo/mail.svg" alt="" style="width: 16px; height: 100%; object-fit: contain;" />
                            </figure>
                            support@donify.in
                          </a>
                        </div>
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr style="background-color: ${BRAND.navy};">
              <td style="padding: 20px;" colspan="2">
                <table width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="width: 40%;">
                      <a href="${BRAND.siteUrl}" style="font-size: 14px; text-decoration: none; color: ${BRAND.orange}; font-weight: 700;">${BRAND.siteText}</a>
                    </td>
                    <td style="text-align: right;">
                      <p style="margin: 0; font-size: 12px; color: ${BRAND.softText};">
                        © ${new Date().getFullYear()} ${BRAND.name}. All rights reserved.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
}



export function buildMailPayload(emailType, recipientEmail, data, ccEmail = ADMIN_EMAIL) {
  const to = String(recipientEmail || "").trim();
  if (!to) {
    throw new Error("Cannot send an email without a recipient.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Cannot send an email without data.");
  }

  const usableValues =
    emailType === "user_enquiry" || emailType === "admin_enquiry"
      ? [data.FullName, data.EmailID, data.PhoneNo, data.Message]
      : Object.entries(data)
        .filter(([key]) => !/(?:date|time)$/i.test(key))
        .map(([, value]) => value);
  const hasData = usableValues.some(
    (value) =>
      value !== null &&
      value !== undefined &&
      String(value).trim() !== "" &&
      String(value).trim() !== "-"
  );
  if (!hasData) {
    throw new Error("Cannot send an email without data.");
  }

  const { subject, html } = generateEmailTemplate(emailType, data);
  if (!subject || !html.includes(subject)) {
    throw new Error(`Cannot send an email for unsupported type "${emailType}".`);
  }

  const cc = ccEmail && ccEmail.trim().toLowerCase() !== to.toLowerCase() ? ccEmail.trim() : "";
  return {
    MailTo: to,
    // ...(cc && { MailCc: cc }),
    Subject: subject,
    Body: html,
  };
}

export function useEmailSender() {
  const [sendMail, state] = useSendMailMutation();
  const sendEmail = async (emailType, recipientEmail, data, ccEmail) => {
    try {
      const payload = buildMailPayload(emailType, recipientEmail, data, ccEmail);
      const result = await sendMail(payload).unwrap();
      return { success: true, result };
    } catch (error) {
      return { success: false, error };
    }
  };
  return { sendEmail, ...state };
}