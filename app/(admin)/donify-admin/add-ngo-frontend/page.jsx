"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import { useSelector } from "react-redux";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import SunEditor from "@/components/backendcomponents/SunEditor";
import { Fancybox } from "@fancyapps/ui";
import "@fancyapps/ui/dist/fancybox/fancybox.css";
import NGOAgreementDocument from "@/app/(admin)/donify-admin/agreement/page";
import {
  downloadNGOInvoicePdf,
  NGOInvoiceHiddenTemplate,
} from "@/components/frontendcomponents/molecules/DonationInvoiceModal";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import { useEmailSender, ADMIN_EMAIL } from "@/utils/email";
import {
  useGetNGOByIDQuery,
  useSaveNGOMutation,
  useUpdateNGOMutation,
  useUpdateNGOOtherDetailMutation,
  useUpdateNGOStatusMutation,
  useUpdateNGODocumentMutation,
} from "@/store/backendSlice/ngoAPISlice";
import {
  useGetAllNGOTypeForDropdownQuery,
  useGetNGOCategoryByIDQuery,
  useSaveNGOCategoriesMutation,
} from "@/store/backendSlice/ngoTypeAPISlice";
import {
  useGetNGOGalleryQuery,
  useSaveNGOGalleryMutation,
  useUpdateNGOGalleryMutation,
  useDeleteNGOGalleryByIDMutation,
  useUpdateNGOGalleryStatusByIDMutation,
} from "@/store/backendSlice/ngoGalleryAPISlice";
import {
  useGetAllNGOTestimonialListQuery,
  useSaveNGOTestimonialMutation,
  useUpdateNGOTestimonialMutation,
  useDeleteNGOTestimonialMutation,
} from "@/store/backendSlice/ngoTestimonialAPISlice";

import {
  useGetCustomerByIDQuery,
  useSaveCustomerMutation,
  useUpdateCustomerMutation,
  useUpdateNGOCustomerMutation,
  useBankNGOCustomerMutation,
  useLazyGetAllNGODocumentsQuery,
  useSaveNGODocumentMutation,
  useDeleteNGODocumentMutation,
  useUpdateNGODocumentStatusMutation,
  useSaveNewCustomerPushNotificationMutation,
} from "@/store/backendSlice/customerAPISlice";
import { useGetAllStateForDropdownQuery } from "@/store/backendSlice/stateAPISlice";
import { useGetAllCityForDropdownQuery } from "@/store/backendSlice/cityAPISlice";
import { validateFields } from "@/utils/validateFields";
import {
  PAN_REGEX,
  PAN_VERIFY_DELAY_MS,
  verifyPAN,
} from "@/utils/panVerification";
import { GSTIN_REGEX, verifyGST } from "@/utils/gstVerification";
const TAB_LIST = [
  { id: "tab-main", label: "NGO Details" },
  { id: "tab-registration", label: "NGO Registration Details" },
  { id: "tab-charges", label: "NGO Charges" },
  { id: "tab-agreement", label: "NGO Agreement" }, // NEW
  { id: "tab-bank", label: "Bank Details" },
  { id: "tab-documents", label: "Documents" },
  { id: "tab-category", label: "NGO Category" },
  { id: "tab-gallery", label: "NGO Gallery" },
  { id: "tab-other", label: "NGO Other Data" },
  { id: "tab-feedback", label: "NGO Feedback" },
];
const EXTRA_REGEX = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  NAME: /^[A-Za-z][A-Za-z\s.'-]{1,}$/,
  DARPAN: /^[A-Z]{2}\/\d{4}\/\d{7}$/,
};

const LEGAL_STRUCTURE_OPTIONS = ["Trust", "Society", "Section 8 Company"];

const isFlagOn = (value) => value === 1 || value === "1" || value === true;

// REPLACE existing NGO_OTHER_DETAIL_FIELDS
const NGO_OTHER_DETAIL_FIELDS = [
  { key: "ngoPanCardNo", label: "PAN Number", required: true },
  { key: "ngO332Or12ARegistrationNo", label: "332/12A Registration No." },
  {
    key: "ngO332Or12ARegistrationNoValidity",
    label: "332/12A Validity",
    type: "date",
  },
  { key: "ngO354Or80GRegistrationNo", label: "354/80G Registration No" },
  {
    key: "ngO354Or80GRegistrationNoValidity",
    label: "354/80G Validity",
    type: "date",
  },
  { key: "ngofcraRegistrationNo", label: "FCRA Registration No." },
  {
    key: "ngofcraRegistrationNoValidity",
    label: "FCRA Validity",
    type: "date",
  },
  { key: "ngocsR1RegistrationNo", label: "CSR-1 Registration No." },
  { key: "ngogstRegistrationNo", label: "GST Registration No." },
  { key: "ngoDarpanID", label: "Darpan ID", required: true },
];

const REGEX = {
  MOBILE: /^[6-9]\d{9}$/,
  PAN: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
  AADHAR: /^\d{12}$/,
  NITI: /^[A-Z]{2}\/\d{4}\/\d{7}$/,
  IFSC: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  ACCOUNT_NUMBER: /^\d{9,18}$/,
};

const REGEX_MESSAGES = {
  MOBILE: "Enter a valid 10-digit mobile number.",
  PAN: "Enter a valid PAN (e.g. ABCDE1234F).",
  AADHAR: "Enter a valid 12-digit Aadhar number.",
  NITI: "Enter a valid NITI No (e.g. MH/2015/0123456).",
  IFSC: "Enter a valid IFSC code (e.g. SBIN0001234).",
  ACCOUNT_NUMBER: "Enter a valid bank account number.",
};

const MIN_AGE_YEARS = 18;
const MAX_AGE_YEARS = 120;

const calculateAge = (dobString) => {
  const dob = new Date(dobString);
  if (isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
};

const validateDOB = (dobString) => {
  if (!dobString) {
    return "Customer Date of Birth is required.";
  }
  const dob = new Date(dobString);
  if (isNaN(dob.getTime())) {
    return "Please enter a valid date of birth.";
  }
  if (dob > new Date()) {
    return "Date of birth cannot be in the future.";
  }
  const age = calculateAge(dobString);
  if (age < MIN_AGE_YEARS) {
    return `Customer must be at least ${MIN_AGE_YEARS} years old.`;
  }
  if (age > MAX_AGE_YEARS) {
    return "Please enter a valid date of birth.";
  }
  return null;
};

const NGO_TESTIMONIAL_TYPE_OPTIONS = [
  { value: "Testimonials", label: "Testimonials" },
  { value: "Utilise Funds", label: "Utilise Funds" },
];

const TABS_REQUIRE_EXISTING_NGO = [
  "tab-registration",
  "tab-bank",
  "tab-documents",
  "tab-category",
  "tab-gallery",
  "tab-other",
];
const tdStyle = {
  padding: "10px",
  border: "1px solid #ddd",
  color: "#666666",
  fontSize: "14px",
};
const thStyle = {
  padding: "8px",
  border: "1px solid #ddd",
  background: "#f1f1f1",
  textAlign: "left",
};
const addRowBtnStyle = {
  marginBottom: "15px",
  padding: "6px 14px",
  background: "#d56a0f",
  color: "#fff",
  border: "none",
  borderRadius: "4px",
  cursor: "pointer",
};
const updateBtnStyle = {
  marginBottom: "15px",
  padding: "6px 14px",
  background: "#f36e2a",
  color: "#fff",
  border: "none",
  borderRadius: "4px",
  cursor: "pointer",
};
const DOCUMENT_TYPE_OPTIONS = [
  "Trust Deed",
  "Memorandum & Articles of Association",
  "Bye-Laws",
  "Certificate of Registration",
  "PAN Card of the NGO",
  "12A Registration Certificate / Order",
  "80G Registration Certificate / Order",
  "FCRA Registration Certificate / Prior Permission Letter",
  "CSR-1 Registration Acknowledgement",
  "GST Registration Certificate",
  "Audited Financial Statements (Last 3 Years)",
  "List of Trustees / Governing Board Members with ID Proof",
  "Board Resolution Authorising Agreement & Schedule-A",
  "Cancelled Cheque",
  "Bank Account Verification Letter",
  "Address Proof of Registered Office",
  "Annual Report / Activity Report",
  "Digital Signature Certificate of Authorised Signatory",
  "NGO Darpan ID",
  "Other",
];
// const DOCUMENT_TYPE_OPTIONS = [
//   "Trust",
//   "Society",
//   "Bye-Laws",
//   "Section 8 company",
// ];

// Pending-1, Approved-2, Review-3, Wrong Uploaded-4, Reject-5
const DOCUMENT_STATUS = {
  1: { label: "Pending", color: "#8a6d00", bg: "#fff3c4" },
  2: { label: "Approved", color: "#0a7a34", bg: "#d7f5df" },
  3: { label: "Review", color: "#0a5fc2", bg: "#dbeeff" },
  4: { label: "Wrong Uploaded", color: "#a15c00", bg: "#ffe6c2" },
  5: { label: "Reject", color: "#b3261e", bg: "#fdd8d6" },
};
const STATUS_OPTIONS = [1, 2, 3, 4, 5];

const getDocUrl = (fileName) => {
  if (!fileName) return null;
  if (
    fileName.startsWith("blob:") ||
    fileName.startsWith("data:") ||
    fileName.startsWith("http://") ||
    fileName.startsWith("https://")
  ) {
    return fileName;
  }
  return `/uploads/onlineImages/NGOImages/${fileName}`;
};

const isImageFile = (fileName) =>
  /\.(jpe?g|png|gif|webp|svg)$/i.test(fileName || "");

const formatDocDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};
const getAgreementPdfUrl = (fileName) => {
  if (!fileName) return null;
  if (
    fileName.startsWith("blob:") ||
    fileName.startsWith("data:") ||
    fileName.startsWith("http://") ||
    fileName.startsWith("https://")
  ) {
    return fileName;
  }
  return `/uploads/onlineImages/NGOImages/${fileName}`;
};

const generateSlug = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

// Small inline icons so we don't need to add an icon-library dependency
const EyeIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const KebabIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="5" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="12" cy="19" r="1.8" />
  </svg>
);
const FileIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#666"
    strokeWidth="1.6"
  >
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
  </svg>
);

export default function AddUpdNGO({
  ngoIDProp,
  typeProp,
  customerIDProp,
} = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ngoID =
    ngoIDProp ||
    searchParams.get("ID") ||
    searchParams.get("ngoID") ||
    searchParams.get("NGOID");
  const customerIDFromProp =
    customerIDProp ||
    searchParams.get("customerID") ||
    searchParams.get("CustomerID");
  const type = typeProp || searchParams.get("type");
  const isFrontend = type === "frontend";
  const adminUserName =
    useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";
  const todayISO = new Date().toISOString().split("T")[0];

  useEffect(() => {
    Fancybox.bind("[data-fancybox='ngo-gallery']", {});
    Fancybox.bind("[data-fancybox='ngo-logo']", {});
    Fancybox.bind("[data-fancybox='ngo-cheque']", {});
    return () => {
      Fancybox.unbind("[data-fancybox='ngo-gallery']");
      Fancybox.unbind("[data-fancybox='ngo-logo']");
      Fancybox.unbind("[data-fancybox='ngo-cheque']");
      Fancybox.close();
    };
  }, []);

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(
    undefined,
    {
      skip: isFrontend,
      refetchOnMountOrArgChange: true,
      pollingInterval: 10000,
    },
  );

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady =
    !isFrontend &&
    isAuthCheckSuccess &&
    checkData?.loggedIn &&
    pagePermission?.PageID !== 0;
  const {
    data: ngoResponse,
    isSuccess,
    isLoading: isFetching,
    refetch: refetchNGO,
  } = useGetNGOByIDQuery(ngoID, {
    skip: !ngoID,
    refetchOnMountOrArgChange: true,
  });
  const agreementPDF = ngoResponse?.data?.NGOAgreementPDF || null;
  const showAgreementTab =
    !!agreementPDF && Number(ngoResponse?.data?.IsNGOShow) === 1;

  const resolvedCustomerID =
    ngoResponse?.data?.CustomerID || customerIDFromProp;

  const { data: customerResponse, isSuccess: isCustomerSuccess } =
    useGetCustomerByIDQuery(resolvedCustomerID, {
      skip: !resolvedCustomerID,
      refetchOnMountOrArgChange: true,
    });

  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace("#", "");
      if (TAB_LIST.some((t) => t.id === hash)) return hash;
    }
    return "tab-main";
  });

  const [saveNGO, { isLoading: isSaving }] = useSaveNGOMutation();
  const [updateNGO, { isLoading: isUpdating }] = useUpdateNGOMutation();
  const [updateNGOOtherDetail, { isLoading: isUpdatingNGOOtherDetail }] =
    useUpdateNGOOtherDetailMutation();
  const [updateNGODocument, { isLoading: isUpdatingNGODocuments }] =
    useUpdateNGODocumentMutation();
  const [saveCustomer, { isLoading: isSavingCustomer }] =
    useSaveCustomerMutation();
  const [updateCustomer, { isLoading: isUpdatingCustomer }] =
    useUpdateCustomerMutation();
  const [updateNGOCustomer, { isLoading: isUpdatingNGOCustomer }] =
    useUpdateNGOCustomerMutation();
  const [bankNGOCustomer, { isLoading: isSavingBank }] =
    useBankNGOCustomerMutation();
  const [updateNGOStatus, { isLoading: isUpdatingNGOStatus }] =
    useUpdateNGOStatusMutation();
  const [saveNewCustomerPushNotification] =
    useSaveNewCustomerPushNotificationMutation();
  const { sendEmail } = useEmailSender();

  const getPushNotificationContent = (sectionName, actionDetails) => {
    let title = `${sectionName} Updated`;
    let message = `Your NGO's ${sectionName.toLowerCase()} have been updated successfully.`;
    const currentNgoId = ngoID || ngoResponse?.data?.NGOID || 0;
    const page = `https://www.donify.in/donify-admin/add-ngo?ID=${currentNgoId}`;

    const actionLower = String(actionDetails || "").toLowerCase();

    switch (sectionName) {
      case "Registration Details":
        title = "NGO Registration Details Updated";
        message =
          "Authorized person and registration details have been updated successfully.";
        break;
      case "NGO Details":
        title = "NGO Profile Updated";
        message =
          "Your NGO primary contact and address details have been updated successfully.";
        break;
      case "Bank Details":
        title = "Bank Details Updated";
        message =
          "Your NGO bank account and settlement information have been updated.";
        break;
      case "Registration Documents":
        title = "Registration Documents Updated";
        message =
          "Your NGO trust deed, memorandum, bye-laws, and registration certificates have been updated.";
        break;
      case "NGO Document":
        title = `NGO Document ${actionLower.includes("deleted")
          ? "Deleted"
          : actionLower.includes("status")
            ? "Status Updated"
            : "Updated"
          }`;
        message = `Your NGO compliance document has been updated: ${actionDetails}.`;
        break;
      case "NGO Category":
        title = "NGO Categories Updated";
        message = "Your NGO cause categories have been updated successfully.";
        break;
      case "NGO Gallery":
        title = `NGO Gallery ${actionLower.includes("deleted")
          ? "Photo Deleted"
          : actionLower.includes("added")
            ? "Photo Added"
            : "Updated"
          }`;
        message = `Your NGO gallery has been updated: ${actionDetails}.`;
        break;
      case "NGO Other Details":
        title = "NGO Tax & Compliance Details Updated";
        message =
          "Your 12A, 80G, FCRA, CSR-1, and GST registration details have been updated.";
        break;
      case "NGO Agreement":
        title = "NGO Partnership Agreement Verified";
        message =
          "Your Donify NGO partnership agreement has been verified and digitally signed.";
        break;
      case "NGO Testimonial":
        title = `NGO Story ${actionLower.includes("deleted") ? "Deleted" : "Updated"
          }`;
        message = `Your NGO story/utilisation testimonial has been updated: ${actionDetails}.`;
        break;
      default:
        title = `${sectionName} Updated`;
        message = `Your NGO's ${sectionName} has been updated: ${actionDetails}.`;
    }
    return { title, message, page };
  };

  const sendCustomerPushNotification = async (title, message, pageRoute) => {
    const custId = parseInt(
      resolvedCustomerID ||
      customerData?.customerID ||
      customerData?.CustomerID ||
      ngoResponse?.data?.CustomerID ||
      0,
    );

    if (!custId || isNaN(custId) || custId <= 0) {
      return;
    }

    const currentNgoId = ngoID || ngoResponse?.data?.NGOID || 0;
    const finalPage =
      pageRoute ||
      `https://www.donify.in/donify-admin/add-ngo?ID=${currentNgoId}`;

    try {
      await saveNewCustomerPushNotification({
        customerID: custId,
        customerPushNotificationTitle: title,
        customerPushNotificationMessage: message,
        customerPushNotificationPage: finalPage,
      }).unwrap();
    } catch (err) {
      console.error("Failed to save customer push notification:", err);
    }
  };

  const notifyAdminOfSectionUpdate = async (
    sectionName,
    actionDetails = "Updated",
  ) => {
    const currentNgoName =
      formData.ngoName ||
      customerData.ngoName ||
      ngoResponse?.data?.NGOName ||
      "NGO Partner";
    const updatedBy =
      customerData.customerName || adminUserName || "NGO Partner";
    const updatedOn =
      new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }) +
      " " +
      new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      });

    // 1. Send Admin Email Notification
    try {
      await sendEmail("ngo_section_updated", ADMIN_EMAIL, {
        NGOName: currentNgoName,
        NGOID: ngoID || "-",
        SectionName: sectionName,
        ActionDetails: actionDetails,
        UpdatedBy: updatedBy,
        UpdatedOn: updatedOn,
      });
    } catch (err) {
      console.error(
        `Failed to send admin notification email for ${sectionName}:`,
        err,
      );
    }

    // 2. Send Customer Push Notification
    try {
      const pushInfo = getPushNotificationContent(sectionName, actionDetails);
      await sendCustomerPushNotification(
        pushInfo.title,
        pushInfo.message,
        pushInfo.page,
      );
    } catch (err) {
      console.error(
        `Failed to send customer push notification for ${sectionName}:`,
        err,
      );
    }
  };

  const [agreementConsent, setAgreementConsent] = useState(false);
  const [isVerifyingAgreement, setIsVerifyingAgreement] = useState(false);
  const [agreementProgress, setAgreementProgress] = useState("");

  const handleVerifyAgreement = async () => {
    if (!agreementConsent) {
      toast.error(
        "Please tick the consent checkbox to verify and sign the agreement.",
      );
      return;
    }
    if (!ngoID) {
      toast.error("NGO ID not found.");
      return;
    }

    setIsVerifyingAgreement(true);
    setAgreementProgress("Verifying agreement status...");

    try {
      // 1. Update status to verified with IsNGOVerifiedDate=GetDate()
      const statusRes = await updateNGOStatus({
        whereIDData: `NGOID=${ngoID}`,
        whereActiveStatus: `IsNGOVerified=1, IsNGOVerifiedDate=GetDate()`,
        updatedBy:
          customerData.customerName || formData.ngoName || "NGO Partner",
      }).unwrap();

      if (statusRes.success === false) {
        toast.error(statusRes.message || "Failed to verify agreement.");
        setIsVerifyingAgreement(false);
        setAgreementProgress("");
        return;
      }

      // 2. Prepare values for PDF regeneration
      setAgreementProgress("Preparing signed agreement document...");
      const onboardingCharges =
        parseFloat(
          formData.ngoOnBoardingCharges ||
          ngoResponse?.data?.NGOOnBoardingCharges,
        ) || 0;
      const platformFee =
        parseFloat(
          formData.ngoPlatformFee || ngoResponse?.data?.NGOPlatformFee,
        ) || 0;

      const formatRegistrationWithValidity = (registrationNumber, validity) =>
        [registrationNumber, validity ? `Valid until ${validity}` : ""]
          .filter(Boolean)
          .join(" | ");

      const agreementPdfValues = {
        ngo: {
          name:
            formData.ngoName ||
            customerData.ngoName ||
            ngoResponse?.data?.NGOName ||
            "",
          address:
            formData.ngoFullAddress || ngoResponse?.data?.NGOFullAddress || "",
          legalStructure:
            formData.ngoLegalStructure ||
            ngoResponse?.data?.NGOLegalStructure ||
            "",
          registrationDate:
            formData.NGODateOfRegistratation ||
            (ngoResponse?.data?.NGODateOfRegistratation || "").split("T")[0] ||
            "",
          registrationAuthority:
            formData.ngoAuthorityOfRegistration ||
            ngoResponse?.data?.NGOAuthorityOfRegistration ||
            "",
          registrationNumber:
            formData.ngoRegistrationID ||
            ngoResponse?.data?.NGORegistrationID ||
            "",
          pan: ngoOtherDetails.ngoPanCardNo || "",
          twelveA: formatRegistrationWithValidity(
            ngoOtherDetails.ngO332Or12ARegistrationNo,
            ngoOtherDetails.ngO332Or12ARegistrationNoValidity,
          ),
          eightyG: formatRegistrationWithValidity(
            ngoOtherDetails.ngO354Or80GRegistrationNo,
            ngoOtherDetails.ngO354Or80GRegistrationNoValidity,
          ),
          fcra: formatRegistrationWithValidity(
            ngoOtherDetails.ngofcraRegistrationNo,
            ngoOtherDetails.ngofcraRegistrationNoValidity,
          ),
          csr1: ngoOtherDetails.ngocsR1RegistrationNo || "",
          gst: ngoOtherDetails.ngogstRegistrationNo || "",
          ngoDarpan: ngoOtherDetails.ngoDarpanID || "",
          signatoryName: customerData.customerName || "",
          signatoryDesignation: customerData.customerDesignation || "",
          signatoryContact: [
            customerData.customerEmailID,
            customerData.customerMobileNo,
          ]
            .filter(Boolean)
            .join(" / "),
          noticeAddress:
            formData.ngoFullAddress || ngoResponse?.data?.NGOFullAddress || "",
          effectiveDate: new Date().toISOString().split("T")[0],
        },
        fees: {
          onboardingCharges,
          platformFee,
        },
        bank: {
          name: bankData.bankName || "",
          accountHolder: bankData.bankAccountHolderName || "",
          mobile: bankData.bankAccountHolderMobile || "",
          accountNumber: bankData.bankAccountNumber || "",
          ifsc: bankData.bankIFSCCode || "",
          branchName: bankData.bankBranchName || "",
          chequeAttached: bankData.bankCheque ? "Yes" : "No",
        },
        isNGOVerified: 1,
        isNGOAgreement:
          ngoResponse?.data?.IsNGOAgreement === 1 ||
            ngoResponse?.data?.IsNGOAgreement === "1" ||
            ngoResponse?.data?.IsNGOAgreement === true
            ? 1
            : 0,
        verifiedDateTime: new Date().toISOString(),
      };

      // 3. Render and generate signed PDF
      const iframe = document.createElement("iframe");
      iframe.title = "NGO agreement export";
      iframe.style.position = "fixed";
      iframe.style.top = "0";
      iframe.style.left = "-10000px";
      iframe.style.width = "1000px";
      iframe.style.height = "1200px";
      iframe.style.opacity = "1";
      iframe.style.pointerEvents = "none";
      iframe.style.border = "0";
      iframe.style.background = "#fff";
      document.body.appendChild(iframe);

      const iframeDoc =
        iframe.contentDocument || iframe.contentWindow?.document;
      if (!iframeDoc) {
        iframe.remove();
        setIsVerifyingAgreement(false);
        toast.error("Unable to open export iframe.");
        return;
      }

      iframeDoc.open();
      iframeDoc.write(`<!DOCTYPE html><html class="pdf-export"><head><meta charset="utf-8"><style>
        html, body { margin:0; padding:0; zoom:1 !important; background:#fff;
          font-family: "Times New Roman", Times, Georgia, serif;
          letter-spacing: 0.01px; word-spacing: 0.01px;
          font-kerning: none; font-variant-ligatures: none;
        }
      </style></head><body class="pdf-export"></body></html>`);
      iframeDoc.close();
      iframeDoc.documentElement.classList.add("pdf-export");
      iframeDoc.body.classList.add("pdf-export");

      const mountNode = iframeDoc.createElement("div");
      iframeDoc.body.appendChild(mountNode);

      const root = createRoot(mountNode);

      try {
        await new Promise((resolve) => {
          root.render(<NGOAgreementDocument values={agreementPdfValues} />);
          setTimeout(resolve, 600);
        });
        if (iframeDoc.fonts?.ready) {
          await iframeDoc.fonts.ready;
        }
        const pageElements = mountNode.querySelectorAll(".page");
        if (pageElements.length > 0) {
          const pdf = new jsPDF("p", "px", [816, 1056]);
          const pdfWidth = pdf.internal.pageSize.getWidth();
          const pdfHeight = pdf.internal.pageSize.getHeight();
          const totalPages = pageElements.length;
          for (let i = 0; i < totalPages; i++) {
            setAgreementProgress(`Rendering page ${i + 1} of ${totalPages}...`);
            const el = pageElements[i];
            const canvas = await html2canvas(el, {
              scale: 1.5,
              useCORS: true,
              logging: false,
              backgroundColor: "#ffffff",
              scrollX: 0,
              scrollY: 0,
              windowWidth: 1000,
              windowHeight: 1200,
              onclone: (clonedDoc) => {
                clonedDoc.documentElement.classList.add("pdf-export");
                clonedDoc.body.classList.add("pdf-export");
                clonedDoc.documentElement.style.zoom = "1";
                clonedDoc.body.style.zoom = "1";
                const s = clonedDoc.createElement("style");
                s.textContent = `
                  html, body { zoom: 1 !important; }
                  .page, .page * {
                    letter-spacing: 0.01px !important;
                    word-spacing: 0.01px !important;
                    font-kerning: none !important;
                    font-variant-ligatures: none !important;
                  }
                `;
                clonedDoc.head.appendChild(s);
              },
            });
            const imgData = canvas.toDataURL("image/jpeg", 0.75);
            if (i > 0) pdf.addPage([816, 1056], "p");
            pdf.addImage(
              imgData,
              "JPEG",
              0,
              0,
              pdfWidth,
              pdfHeight,
              undefined,
              "FAST",
            );
          }

          const pdfBlob = pdf.output("blob");
          const slug =
            formData.ngoNameURL || generateSlug(formData.ngoName) || "ngo";
          const pdfFileName = `${slug}-agreement-signed-${Date.now()}.pdf`;
          const pdfFile = new File([pdfBlob], pdfFileName, {
            type: "application/pdf",
          });

          setAgreementProgress("Uploading signed PDF...");
          const uploadData = new FormData();
          uploadData.append("file", pdfFile);
          uploadData.append("folder", "uploads/onlineImages/NGOImages");
          uploadData.append("fileName", pdfFile.name);
          const uploadRes = await fetch("/api/upload", {
            method: "POST",
            body: uploadData,
          });
          const uploadResult = await uploadRes.json();
          if (uploadResult.success) {
            const finalFileName = uploadResult.fileName;
            await updateNGOStatus({
              whereIDData: `NGOID=${ngoID}`,
              whereActiveStatus: ` NGOAgreementPDF='${finalFileName}'`,
              updatedBy:
                customerData.customerName || formData.ngoName || "NGO Partner",
            }).unwrap();
          }
        }
      } catch (pdfErr) {
        console.error("PDF generation/upload error:", pdfErr);
      } finally {
        root.unmount();
        iframe.remove();
      }

      // 4. Send email notification to Admin
      setAgreementProgress("Sending confirmation email to admin...");
      const ngoName =
        formData.ngoName ||
        customerData.ngoName ||
        ngoResponse?.data?.NGOName ||
        "NGO Partner";
      try {
        await sendEmail("ngo_agreement_verified", ADMIN_EMAIL, {
          NGOName: ngoName,
          NGOID: ngoID,
        });
      } catch (emailErr) {
        console.error("Failed to send admin verification email:", emailErr);
      }

      toast.success("Agreement verified and signed successfully!");
      refetchNGO();
    } catch (err) {
      console.error(err);
      toast.error(
        err?.data?.message ||
        "Something went wrong while verifying the agreement.",
      );
    } finally {
      setIsVerifyingAgreement(false);
      setAgreementProgress("");
    }
  };

  const { data: ngoGalleryResponse, refetch: refetchNGOGallery } =
    useGetNGOGalleryQuery(ngoID, {
      skip: !ngoID,
      refetchOnMountOrArgChange: true,
    });
  const [saveNGOGallery, { isLoading: isSavingGallery }] =
    useSaveNGOGalleryMutation();
  const [updateNGOGallery, { isLoading: isUpdatingGallery }] =
    useUpdateNGOGalleryMutation();
  const [deleteNGOGalleryByID, { isLoading: isDeletingGallery }] =
    useDeleteNGOGalleryByIDMutation();
  const [updateNGOGalleryStatusByID, { isLoading: isTogglingGalleryStatus }] =
    useUpdateNGOGalleryStatusByIDMutation();
  const emptyTestimonialRow = {
    ngoTestimonialID: null,
    ngoTestimonialType:
      NGO_TESTIMONIAL_TYPE_OPTIONS[0]?.value || "Testimonials",
    ngoTestimonialName: "",
    ngoTestimonialNameURL: "",
    ngoTestimonialCityName: "",
    ngoTestimonialDescription: "",
    ngoTestimonialImage: "",
    DisplayOrder: 0,
    activeStatus: 0,
    imageFile: null,
    imagePreview: null,
  };

  const getTestimonialImageUrl = (fileName) => {
    if (!fileName) return null;
    if (
      fileName.startsWith("blob:") ||
      fileName.startsWith("data:") ||
      fileName.startsWith("http://") ||
      fileName.startsWith("https://")
    ) {
      return fileName;
    }
    return `/uploads/onlineImages/NGOImages/${fileName}`;
  };

  const [galleryFile, setGalleryFile] = useState(null);
  const [galleryPreview, setGalleryPreview] = useState(null);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [galleryErrors, setGalleryErrors] = useState({});
  const galleryFileInputRef = useRef(null);

  const [galleryEditID, setGalleryEditID] = useState(null);
  const [galleryEditImage, setGalleryEditImage] = useState("");
  const [galleryDisplayOrder, setGalleryDisplayOrder] = useState(0);

  const resetGalleryForm = () => {
    setGalleryEditID(null);
    setGalleryEditImage("");
    setGalleryDisplayOrder(0);
    setGalleryFile(null);
    setGalleryPreview(null);
    setGalleryErrors({});
    if (galleryFileInputRef.current) galleryFileInputRef.current.value = "";
  };

  const { data: ngoTestimonialResponse, refetch: refetchNGOTestimonial } =
    useGetAllNGOTestimonialListQuery(
      {
        pageSize: 100,
        pageIndex: 1,
        whereCondition: ngoID ? `AND NGOID IN (${ngoID})` : "",
      },
      { skip: !ngoID, refetchOnMountOrArgChange: true },
    );

  const [saveNGOTestimonial, { isLoading: isSavingTestimonial }] =
    useSaveNGOTestimonialMutation();
  const [updateNGOTestimonial, { isLoading: isUpdatingTestimonial }] =
    useUpdateNGOTestimonialMutation();
  const [deleteNGOTestimonial] = useDeleteNGOTestimonialMutation();

  const [testimonialRows, setTestimonialRows] = useState([
    { ...emptyTestimonialRow },
  ]);
  // ---- Documents tab: data + mutations ----
  const [triggerGetNGODocuments, { data: ngoDocumentsResponse }] =
    useLazyGetAllNGODocumentsQuery();
  const [saveNGODocument] = useSaveNGODocumentMutation();
  const [deleteNGODocument] = useDeleteNGODocumentMutation();
  const [updateNGODocumentStatus] = useUpdateNGODocumentStatusMutation();

  const [ngoDocuments, setNgoDocuments] = useState([]);
  const [newDoc, setNewDoc] = useState({
    type: DOCUMENT_TYPE_OPTIONS[0],
    name: "",
    file: null,
  });
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [openStatusMenuID, setOpenStatusMenuID] = useState(null);
  const [pendingStatus, setPendingStatus] = useState(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // ngo type
  const { data: ngoTypeDropdown } = useGetAllNGOTypeForDropdownQuery();
  const { data: ngoCategoryResponse } = useGetNGOCategoryByIDQuery(ngoID, {
    skip: !ngoID,
    refetchOnMountOrArgChange: true,
  });
  const [saveNGOCategories, { isLoading: isSavingCategories }] =
    useSaveNGOCategoriesMutation();

  const [selectedCategories, setSelectedCategories] = useState([]);

  const [customerData, setCustomerData] = useState({
    customerName: "",
    customerMobileNo: "",
    customerDesignation: "",
    customerEmailID: "",
    customerDOB: "",
    ngoName: "",
    nitiNo: "",
    customerPanCardNo: "",
    customerAadharCardNo: "",
  });

  const [bankData, setBankData] = useState({
    bankName: "",
    bankAccountHolderName: "",
    bankAccountHolderMobile: "",
    bankAccountNumber: "",
    bankIFSCCode: "",
    bankBranchName: "",
    bankCheque: "",
    bankActiveStatus: isFrontend ? 0 : 1,
  });
  const [bankChequeFile, setBankChequeFile] = useState(null);
  const [bankChequePreview, setBankChequePreview] = useState(null);
  const [bankErrors, setBankErrors] = useState({});
  const [docErrors, setDocErrors] = useState({});
  const [documentPreviewUrl, setDocumentPreviewUrl] = useState("");
  const DOC_FIELD_CONFIG = [
    { key: "ngoTrustDeed", statusKey: "isNGOTrustDeed", label: "Trust Deed" },
    {
      key: "ngoMemorandum",
      statusKey: "isNGOMemorandum",
      label: "Memorandum & Articles of Association",
    },
    { key: "ngoByeLaws", statusKey: "isNGOByeLaws", label: "Bye-Laws" },
    {
      key: "ngoCertificateOfRegistration",
      statusKey: "isNGOCertificateOfRegistration",
      label: "Certificate of Registration",
    },
  ];

  const [ngoDocFields, setNgoDocFields] = useState({
    ngoTrustDeed: "",
    isNGOTrustDeed: 0,
    ngoMemorandum: "",
    isNGOMemorandum: 0,
    ngoByeLaws: "",
    isNGOByeLaws: 0,
    ngoCertificateOfRegistration: "",
    isNGOCertificateOfRegistration: 0,
  });
  const [ngoOtherDetails, setNgoOtherDetails] = useState({
    ngO332Or12ARegistrationNo: "",
    ngO332Or12ARegistrationNoValidity: "",
    ngO354Or80GRegistrationNo: "",
    ngO354Or80GRegistrationNoValidity: "",
    ngofcraRegistrationNo: "",
    ngofcraRegistrationNoValidity: "",
    ngocsR1RegistrationNo: "",
    ngogstRegistrationNo: "",
    ngoPanCardNo: "",
    ngoDarpanID: "",
    isNGODarpanID: "",
  });
  const [ngoOtherErrors, setNgoOtherErrors] = useState({});
  const [gstVerification, setGstVerification] = useState({
    value: "",
    status: "idle",
    message: "",
  });
  const [panVerification, setPanVerification] = useState({
    value: "",
    status: "idle",
    message: "",
  });
  const gstVerificationRequestRef = useRef(0);
  const panVerificationRequestRef = useRef(0);
  const [ngoDocFiles, setNgoDocFiles] = useState({});
  const [ngoDocPreviews, setNgoDocPreviews] = useState({});
  const [isUploadingNGODocs, setIsUploadingNGODocs] = useState(false);

  const [formData, setFormData] = useState({
    locationPinCode: "",
    locationID: 0,
    stateName: "",
    cityName: "",
    stateID: "",
    cityID: "",
    ngoName: "",
    ngoNameURL: "",
    ngoRegistrationID: "",
    ngoLogo: "",
    ngoEstablished: "",
    ngoFullAddress: "",
    ngoFeedback: "",
    ngoTagline: "",
    exclusivityArrangement: 1,
    ngoOnBoardingCharges: 0,
    ngoPlatformFee: 0,
    displayOrder: 0,
    ngoDiscription: "",
    activeStatus: 0,
    displayOnHome: 0,
    displayOnEnrollNGOPage: 0,
    ngoLegalStructure: "",
    NGODateOfRegistratation: "",
    ngoAuthorityOfRegistration: "",
    metaTitle: "",
    metaKeywords: "",
    metaDescriptions: "",
    metaSchema: "",
  });

  const [formErrors, setFormErrors] = useState({});
  const [promotionalConsent, setPromotionalConsent] = useState(true);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const locationRequestRef = useRef(0);
  const lastLookedUpPincodeRef = useRef("");
  const [previewLogo, setPreviewLogo] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const { data: stateDropdown } = useGetAllStateForDropdownQuery(1);

  const { data: cityDropdown } = useGetAllCityForDropdownQuery(
    { countryID: 1, stateID: parseInt(formData.stateID) || 0 },
    { skip: !formData.stateID },
  );

  const handlePincodeChange = async (value) => {
    const locationPinCode = value.replace(/\D/g, "").slice(0, 6);
    const requestId = ++locationRequestRef.current;
    setFormData((prev) => ({
      ...prev,
      locationPinCode,
      locationID: 0,
      stateName: "",
      cityName: "",
      stateID: "",
      cityID: "",
    }));
    if (formErrors.locationPinCode) {
      setFormErrors((prev) => ({ ...prev, locationPinCode: "" }));
    }
    if (locationPinCode.length !== 6) {
      lastLookedUpPincodeRef.current = "";
      setIsLoadingLocation(false);
      return;
    }

    lastLookedUpPincodeRef.current = locationPinCode;
    setIsLoadingLocation(true);
    try {
      const response = await fetch(
        `https://api.donify.in/api/FrontEndHome/GetLocatioPageByPincode/${locationPinCode}`,
        { method: "GET", headers: { "Content-Type": "application/json" } },
      );
      if (!response.ok) throw new Error("Unable to fetch location.");
      const data = await response.json();
      if (requestId !== locationRequestRef.current) return;

      const location = data?.success ? data.location?.[0] : null;
      if (!Number(location?.LocationID)) {
        toast.error("Location not found for this PIN Code.");
        setFormErrors((prev) => ({
          ...prev,
          locationPinCode: "Location not found for this PIN Code.",
        }));
        return;
      }

      const matchedState = stateDropdown?.data?.find(
        (state) =>
          state.StateName?.trim().toLowerCase() ===
          location.StateName?.trim().toLowerCase(),
      );
      setFormData((prev) => ({
        ...prev,
        locationID: location.LocationID ?? 0,
        stateName: location.StateName || "",
        cityName: location.CityName || "",
        stateID: matchedState?.StateID || "",
        cityID: "",
      }));
    } catch (error) {
      if (requestId !== locationRequestRef.current) return;
      console.error("PIN code lookup failed:", error);
      toast.error("Unable to fetch location details for this PIN Code.");
      setFormErrors((prev) => ({
        ...prev,
        locationPinCode: "Unable to fetch location details.",
      }));
    } finally {
      if (requestId === locationRequestRef.current) {
        setIsLoadingLocation(false);
      }
    }
  };

  useEffect(() => {
    if (
      /^\d{6}$/.test(formData.locationPinCode) &&
      !Number(formData.locationID) &&
      lastLookedUpPincodeRef.current !== formData.locationPinCode
    ) {
      handlePincodeChange(formData.locationPinCode);
    }
  }, [formData.locationPinCode, formData.locationID]);

  useEffect(() => {
    if (!formData.stateName || formData.stateID || !stateDropdown?.data) return;
    const matchedState = stateDropdown.data.find(
      (state) =>
        state.StateName?.trim().toLowerCase() ===
        formData.stateName.trim().toLowerCase(),
    );
    if (matchedState) {
      setFormData((prev) => ({ ...prev, stateID: matchedState.StateID }));
    }
  }, [formData.stateName, formData.stateID, stateDropdown?.data]);

  useEffect(() => {
    if (!formData.cityName || !formData.stateID || !cityDropdown?.data) return;
    const matchedCity = cityDropdown.data.find(
      (city) =>
        city.CityName?.trim().toLowerCase() ===
        formData.cityName.trim().toLowerCase(),
    );
    if (matchedCity && String(matchedCity.CityID) !== String(formData.cityID)) {
      setFormData((prev) => ({ ...prev, cityID: matchedCity.CityID }));
    }
  }, [
    formData.cityName,
    formData.cityID,
    formData.stateID,
    cityDropdown?.data,
  ]);

  // useEffect(() => {
  //   if (!isFrontend && isAuthCheckSuccess && !checkData?.loggedIn)
  //     router.push("/donify-admin/login");
  // }, [isFrontend, isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (!isFrontend && isPermissionsReady && !pagePermission.isLoading) {
      const requiredPermission = ngoID
        ? pagePermission.CanWrite
        : pagePermission.CanAdd;
      if (requiredPermission !== 1) {
        toast.error(
          `You do not have permission to ${ngoID ? "update" : "add"} records.`,
        );
        // router.push("/donify-admin/dashboard");
      }
    }
  }, [isFrontend, isPermissionsReady, pagePermission, ngoID, router]);

  const validateNGORegistration = () => {
    const d = ngoOtherDetails;
    const errors = {};

    const pan = String(d.ngoPanCardNo || "")
      .trim()
      .toUpperCase();
    if (!pan) errors.ngoPanCardNo = "PAN Number is required.";
    else if (!REGEX.PAN.test(pan)) errors.ngoPanCardNo = REGEX_MESSAGES.PAN;

    const pairs = [
      ["ngO332Or12ARegistrationNo", "ngO332Or12ARegistrationNoValidity", "12A"],
      ["ngO354Or80GRegistrationNo", "ngO354Or80GRegistrationNoValidity", "80G"],
      ["ngofcraRegistrationNo", "ngofcraRegistrationNoValidity", "FCRA"],
    ];
    pairs.forEach(([noKey, validityKey, label]) => {
      const no = String(d[noKey] || "").trim();
      const validity = d[validityKey];
      if (no && !validity)
        errors[validityKey] = `${label} Validity is required.`;
      if (validity && !no)
        errors[noKey] = `${label} Registration No. is required.`;
    });

    const darpan = String(d.ngoDarpanID || "")
      .trim()
      .toUpperCase();
    if (!darpan) errors.ngoDarpanID = "Darpan ID is required.";
    else if (!EXTRA_REGEX.DARPAN.test(darpan))
      errors.ngoDarpanID = "Enter a valid Darpan ID (e.g. MH/2015/0123456).";

    return errors;
  };

  useEffect(() => {
    if (isSuccess && ngoResponse?.data) {
      const d = ngoResponse.data;
      setNgoDocFields({
        ngoTrustDeed: d.NGOTrustDeed || "",
        isNGOTrustDeed: d.IsNGOTrustDeed ?? 0,
        ngoMemorandum: d.NGOMemorandum || "",
        isNGOMemorandum: d.IsNGOMemorandum ?? 0,
        ngoByeLaws: d.NGOByeLaws || "",
        isNGOByeLaws: d.IsNGOByeLaws ?? 0,
        ngoCertificateOfRegistration: d.NGOCertificateOfRegistration || "",
        isNGOCertificateOfRegistration: d.IsNGOCertificateOfRegistration ?? 0,
      });
      setNgoOtherDetails({
        ngO332Or12ARegistrationNo:
          d.ngO332Or12ARegistrationNo || d.NGO332Or12ARegistrationNo || "",
        ngO332Or12ARegistrationNoValidity: (
          d.ngO332Or12ARegistrationNoValidity ||
          d.NGO332Or12ARegistrationNoValidity ||
          ""
        ).split("T")[0],
        ngO354Or80GRegistrationNo:
          d.ngO354Or80GRegistrationNo || d.NGO354Or80GRegistrationNo || "",
        ngO354Or80GRegistrationNoValidity: (
          d.ngO354Or80GRegistrationNoValidity ||
          d.NGO354Or80GRegistrationNoValidity ||
          ""
        ).split("T")[0],
        ngofcraRegistrationNo:
          d.ngofcraRegistrationNo || d.NGOFCRARegistrationNo || "",
        ngofcraRegistrationNoValidity: (
          d.ngofcraRegistrationNoValidity ||
          d.NGOFCRARegistrationNoValidity ||
          ""
        ).split("T")[0],
        ngocsR1RegistrationNo:
          d.ngocsR1RegistrationNo || d.NGOCSR1RegistrationNo || "",
        ngogstRegistrationNo:
          d.ngogstRegistrationNo || d.NGOGSTRegistrationNo || "",
        ngoPanCardNo: d.ngoPanCardNo || d.NGOPanCardNo || "",
        ngoDarpanID: d.NGODarpanID || d.ngoDarpanID || "",
        isNGODarpanID:
          d.IsNGODarpanID === null || d.IsNGODarpanID === undefined
            ? d.isNGODarpanID === null || d.isNGODarpanID === undefined
              ? ""
              : String(Number(isFlagOn(d.isNGODarpanID)))
            : String(Number(isFlagOn(d.IsNGODarpanID))),
      });
      // Auto-mark existing PAN as verified so returning users aren't blocked
      const existingPan = String(d.ngoPanCardNo || d.NGOPanCardNo || "").trim().toUpperCase();
      if (existingPan && PAN_REGEX.test(existingPan)) {
        setPanVerification({
          value: existingPan,
          status: "verified",
          message: "PAN verified (existing record).",
        });
      }
      setNgoDocPreviews({
        ngoTrustDeed: getDocUrl(d.NGOTrustDeed),
        ngoMemorandum: getDocUrl(d.NGOMemorandum),
        ngoByeLaws: getDocUrl(d.NGOByeLaws),
        ngoCertificateOfRegistration: getDocUrl(d.NGOCertificateOfRegistration),
      });
    }
  }, [isSuccess, ngoResponse]);

  useEffect(() => {
    const value = String(ngoOtherDetails.ngogstRegistrationNo || "")
      .trim()
      .toUpperCase();
    const requestId = ++gstVerificationRequestRef.current;

    if (!value) {
      setGstVerification({ value: "", status: "idle", message: "" });
      return undefined;
    }
    if (!GSTIN_REGEX.test(value)) {
      setGstVerification({
        value,
        status: "invalid",
        message: "Enter a valid 15-character GST registration number.",
      });
      return undefined;
    }

    setGstVerification({
      value,
      status: "pending",
      message: "Verifying GST...",
    });
    const timer = setTimeout(async () => {
      try {
        await verifyGST(value);
        if (requestId === gstVerificationRequestRef.current) {
          setGstVerification({
            value,
            status: "verified",
            message: "GST registration verified.",
          });
        }
      } catch (error) {
        if (requestId === gstVerificationRequestRef.current) {
          setGstVerification({
            value,
            status: "failed",
            message: error.message || "GST verification failed.",
          });
        }
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [ngoOtherDetails.ngogstRegistrationNo]);

  // Verify PAN only when the button is clicked
  const handleVerifyPAN = async () => {
    const value = String(ngoOtherDetails.ngoPanCardNo || "")
      .trim()
      .toUpperCase();
    const name = String(formData.ngoName || "").trim();
    const dob = formData.NGODateOfRegistratation;
    const pincode = String(formData.locationPinCode || "").trim();
    const requestId = ++panVerificationRequestRef.current;

    if (!value) {
      setPanVerification({
        value: "",
        status: "invalid",
        message: "Please enter PAN Number first.",
      });
      return;
    }
    if (!PAN_REGEX.test(value)) {
      setPanVerification({
        value,
        status: "invalid",
        message: "Enter a valid PAN (e.g. ABCDE1234F).",
      });
      return;
    }
    if (!name || !dob || !/^\d{6}$/.test(pincode)) {
      setPanVerification({
        value,
        status: "needs-details",
        message:
          "Enter NGO Name, Date of Registration and a 6-digit PIN Code to verify PAN.",
      });
      return;
    }

    setPanVerification({
      value,
      status: "pending",
      message: "Verifying PAN...",
    });

    try {
      const result = await verifyPAN({ pan: value, name, dob, pincode });
      if (requestId !== panVerificationRequestRef.current) return;
      setPanVerification({
        value,
        status: result?.success ? "verified" : "failed",
        message:
          result?.message ||
          (result?.success
            ? "PAN verified successfully."
            : "PAN verification failed."),
      });
    } catch (error) {
      if (requestId === panVerificationRequestRef.current) {
        setPanVerification({
          value,
          status: "failed",
          message: error.message || "PAN verification failed.",
        });
      }
    }
  };

  // If the user edits the PAN after verifying, reset the status
  useEffect(() => {
    const value = String(ngoOtherDetails.ngoPanCardNo || "")
      .trim()
      .toUpperCase();
    if (panVerification.value && panVerification.value !== value) {
      panVerificationRequestRef.current++;
      setPanVerification({ value: "", status: "idle", message: "" });
    }
  }, [ngoOtherDetails.ngoPanCardNo]);

  useEffect(() => {
    if (isSuccess && ngoResponse?.data) {
      const d = ngoResponse.data;
      setFormData({
        locationPinCode: d.LocationPinCode || d.CustomerPincode || "",
        locationID: d.LocationID ?? 0,
        stateName: d.StateName || "",
        cityName: d.CityName || "",
        stateID: d.StateID || "",
        cityID: d.CityID || "",
        ngoName: d.NGOName || "",
        ngoNameURL: d.NGONameURL || "",
        ngoRegistrationID: d.NGORegistrationID || d.ngoRegistrationID || "",
        ngoLogo: d.NGOLogo || "",
        ngoEstablished: d.NGOEstablished ? d.NGOEstablished.split("T")[0] : "",
        ngoFullAddress: d.NGOFullAddress || "",
        ngoTagline: d.NGOtagline || "",
        ngoOnBoardingCharges: d.NGOOnBoardingCharges ?? 0,
        ngoPlatformFee: d.NGOPlatformFee ?? 0,
        ngoDiscription: d.NGODiscription || "",
        ngoFeedback: d.NGOFeedback || "",
        displayOrder: d.DisplayOrder ?? 0,
        exclusivityArrangement: d.ExclusivityArrangement ?? 1,
        activeStatus: d.ActiveStatus ?? 1,
        displayOnHome: d.DisplayOnHome ?? 0,
        displayOnEnrollNGOPage: d.DisplayOnEnrollNGOPage ?? 0,
        ngoLegalStructure: d.NGOLegalStructure || "",
        NGODateOfRegistratation: d.NGODateOfRegistratation
          ? d.NGODateOfRegistratation.split("T")[0]
          : "",
        ngoAuthorityOfRegistration: d.NGOAuthorityOfRegistration || "",
        metaTitle: d.MetaTitle || "",
        metaKeywords: d.MetaKeywords || "",
        metaDescriptions: d.MetaDescriptions || "",
        metaSchema: d.MetaSchema || "",
      });
      setPreviewLogo(
        d.NGOLogo ? `/onlineImages/NGOImages/${d.NGOLogo}` : null,
      );
    }
  }, [isSuccess, ngoResponse]);

  useEffect(() => {
    if (isCustomerSuccess && customerResponse?.data) {
      const c = customerResponse.data;
      setCustomerData({
        customerName: c.CustomerName || "",
        customerDesignation:
          c.CustomerDesignation || c.customerDesignation || "",
        customerMobileNo: c.CustomerMobileNo || "",
        customerEmailID: c.CustomerEmailID || "",
        customerDOB: c.CustomerDOB ? c.CustomerDOB.split("T")[0] : "",
        ngoName: c.NgoName || c.ngoName || "",
        nitiNo: c.CustomerGSTNo || c.CustomerGSTNo || "",
        customerPanCardNo: c.CustomerPanCardNo || "",
        customerAadharCardNo: c.CustomerAadharCardNo || "",
      });
      setFormData((prev) => ({
        ...prev,
        locationPinCode:
          c.LocationPinCode || c.CustomerPincode || prev.locationPinCode,
        locationID: c.LocationID ?? prev.locationID,
        stateName: c.StateName || prev.stateName,
        cityName: c.CityName || prev.cityName,
      }));

      const cheque = c.BankCheque || c.bankCheque || "";
      setBankData({
        bankName: c.BankName || c.bankName || "",
        bankAccountHolderName:
          c.BankAccountHolderName || c.bankAccountHolderName || "",
        bankAccountHolderMobile:
          c.BankAccountHolderMobile || c.bankAccountHolderMobile || "",
        bankAccountNumber: c.BankAccountNumber || c.bankAccountNumber || "",
        bankIFSCCode: c.BankIFSCCode || c.bankIFSCCode || "",
        bankBranchName: c.BankBranchName || c.bankBranchName || "",
        bankCheque: cheque,
        bankActiveStatus: isFrontend ? 0 : (c.BankActiveStatus ?? 1),
      });
      setBankChequePreview(
        cheque ? `/uploads/onlineImages/NGOImages/${cheque}` : null,
      );
    }
  }, [isCustomerSuccess, customerResponse]);

  // Uploaded-1, Under Review-2, Reject-3, Wrong Upload-4, Approved-5
  const NGO_DOC_STATUS = {
    1: { label: "Uploaded", color: "#0a5fc2", bg: "#dbeeff" },
    2: { label: "Under Review", color: "#8a6d00", bg: "#fff3c4" },
    3: { label: "Reject", color: "#b3261e", bg: "#fdd8d6" },
    4: { label: "Wrong Upload", color: "#a15c00", bg: "#ffe6c2" },
    5: { label: "Approved", color: "#0a7a34", bg: "#d7f5df" },
  };

  const handleNGODocFileChange = (key, statusKey, e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop();
    const slug = formData.ngoNameURL || generateSlug(formData.ngoName) || "ngo";
    const newFile = new File([file], `${slug}-${key}.${ext}`, {
      type: file.type,
    });
    setNgoDocFiles((prev) => ({ ...prev, [key]: newFile }));
    setNgoDocPreviews((prev) => ({
      ...prev,
      [key]: URL.createObjectURL(newFile),
    }));
    setNgoDocFields((prev) => ({
      ...prev,
      [key]: newFile.name,
      [statusKey]: 1, // Uploaded
    }));
  };
  const handleNGODocStatusToggle = (statusKey, checked) => {
    setNgoDocFields((prev) => ({ ...prev, [statusKey]: checked ? 1 : 0 }));
  };

  const handleUpdateNGODocuments = async () => {
    if (!ngoID) {
      toast.error("Please save the NGO details first.");
      return;
    }
    setIsUploadingNGODocs(true);
    try {
      const finalFields = { ...ngoDocFields };
      for (const { key } of DOC_FIELD_CONFIG) {
        const file = ngoDocFiles[key];
        if (file) {
          const uploadData = new FormData();
          uploadData.append("file", file);
          uploadData.append("folder", "uploads/onlineImages/NGOImages");
          uploadData.append("fileName", file.name);
          const uploadRes = await fetch("/api/upload", {
            method: "POST",
            body: uploadData,
          });
          const uploadResult = await uploadRes.json();
          if (!uploadResult.success) {
            toast.error(`Upload failed for ${key}`);
            setIsUploadingNGODocs(false);
            return;
          }
          finalFields[key] = uploadResult.fileName;
        }
      }
      const payload = {
        ngoid: parseInt(ngoID),
        ngoTrustDeed: finalFields.ngoTrustDeed || "",
        isNGOTrustDeed: parseInt(finalFields.isNGOTrustDeed) || 0,
        ngoMemorandum: finalFields.ngoMemorandum || "",
        isNGOMemorandum: parseInt(finalFields.isNGOMemorandum) || 0,
        ngoByeLaws: finalFields.ngoByeLaws || "",
        isNGOByeLaws: parseInt(finalFields.isNGOByeLaws) || 0,
        ngoCertificateOfRegistration:
          finalFields.ngoCertificateOfRegistration || "",
        isNGOCertificateOfRegistration:
          parseInt(finalFields.isNGOCertificateOfRegistration) || 0,
        updatedBy: adminUserName,
      };
      const res = await updateNGODocument(payload).unwrap();
      if (res.success !== false) {
        toast.success(res.message || "NGO documents updated successfully");
        setNgoDocFields(finalFields);
        setNgoDocFiles({});
        notifyAdminOfSectionUpdate(
          "Registration Documents",
          "Trust Deed / Memorandum / Bye-Laws / Certificate of Registration updated",
        );
      } else {
        toast.error(res.message || "Failed to update documents.");
      }
    } catch (err) {
      toast.error(
        err?.data?.message || "Something went wrong while updating documents.",
      );
    } finally {
      setIsUploadingNGODocs(false);
    }
  };

  const handleUpdateNGOOtherDetails = async ({ silent = false } = {}) => {
    if (!ngoID) {
      // New NGO: registration details need an NGOID, so skip until it exists
      return true;
    }

    const regErrors = validateNGORegistration();
    if (Object.keys(regErrors).length > 0) {
      setNgoOtherErrors(regErrors);
      toast.error("Please fix the registration detail errors.");
      setActiveTab("tab-registration");
      return false;
    }
    setNgoOtherErrors({});

    const gstValue = String(ngoOtherDetails.ngogstRegistrationNo || "")
      .trim()
      .toUpperCase();
    const { ngoPanCardNo, ...otherRegistrationDetails } = ngoOtherDetails;
    const panValue = String(ngoPanCardNo || "").trim().toUpperCase();

    const gstVerified =
      gstValue &&
      gstVerification.status === "verified" &&
      gstVerification.value === gstValue;
    const panVerified =
      panValue &&
      panVerification.status === "verified" &&
      panVerification.value === panValue;

    if (!panVerified) {
      const message =
        panVerification.status === "pending"
          ? "Please wait for PAN verification to complete."
          : panVerification.status === "needs-details"
            ? "Fill NGO Name, Date of Registration and PIN Code to verify PAN."
            : "Please verify your PAN before submitting.";
      setNgoOtherErrors((prev) => ({ ...prev, ngoPanCardNo: message }));
      toast.error(message);
      setActiveTab("tab-registration");
      return false;
    }

    try {
      const res = await updateNGOOtherDetail({
        ngoid: parseInt(ngoID),
        ...otherRegistrationDetails,
        ngogstRegistrationNo: gstVerified ? gstValue : "",
        NGOPanCardNo: panVerified ? panValue : "",
        ngoDarpanID: String(ngoOtherDetails.ngoDarpanID || "")
          .trim()
          .toUpperCase(),
        isNGODarpanID:
          ngoOtherDetails.isNGODarpanID === ""
            ? 0
            : Number(ngoOtherDetails.isNGODarpanID),
        updatedBy: adminUserName,
      }).unwrap();

      if (res?.success === false) {
        toast.error(res.message || "Failed to update registration details.");
        return false;
      }

      if (!silent) {
        toast.success(
          res?.message || "Registration details updated successfully.",
        );
      }
      refetchNGO();
      notifyAdminOfSectionUpdate(
        "Registration Details",
        "12A / 80G / FCRA / CSR-1 / GST registration details updated",
      );
      return true;
    } catch (err) {
      toast.error(
        err?.data?.message || "Failed to update registration details.",
      );
      return false;
    }
  };

  // ---- Documents tab: fetch existing docs once we have an NGOID ----
  const docValidationRules = {
    type: { required: true, requiredMessage: "Please select a document type." },
    file: {
      required: true,
      requiredMessage: "Please choose a file to upload.",
    },
  };

  const emptyTestimonialForm = {
    ngoTestimonialType:
      NGO_TESTIMONIAL_TYPE_OPTIONS[0]?.value || "Testimonials",
    ngoTestimonialName: "",
    ngoTestimonialNameURL: "",
    ngoTestimonialCityName: "",
    ngoTestimonialDescription: "",
    ngoTestimonialImage: "",
    displayOrder: 0,
    activeStatus: 0,
  };

  const [testimonialForm, setTestimonialForm] = useState({
    ...emptyTestimonialForm,
  });
  const [testimonialEditID, setTestimonialEditID] = useState(null);
  const [testimonialImageFile, setTestimonialImageFile] = useState(null);
  const [testimonialImagePreview, setTestimonialImagePreview] = useState(null);
  const [testimonialErrors, setTestimonialErrors] = useState({});
  const [isSavingTestimonialForm, setIsSavingTestimonialForm] = useState(false);
  const testimonialFileInputRef = useRef(null);

  const resetTestimonialForm = () => {
    setTestimonialEditID(null);
    setTestimonialForm({ ...emptyTestimonialForm });
    setTestimonialImageFile(null);
    setTestimonialImagePreview(null);
    setTestimonialErrors({});
    if (testimonialFileInputRef.current)
      testimonialFileInputRef.current.value = "";
  };

  const handleTestimonialInput = (field, value) => {
    setTestimonialForm((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === "ngoTestimonialName")
        updated.ngoTestimonialNameURL = generateSlug(value);
      return updated;
    });
    if (testimonialErrors[field])
      setTestimonialErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleTestimonialImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop();
    const slug = formData.ngoNameURL || generateSlug(formData.ngoName) || "ngo";
    const newFile = new File([file], `${slug}-testimonial-${Date.now()}.${ext}`, {
      type: file.type,
    });
    setTestimonialImageFile(newFile);
    setTestimonialImagePreview(URL.createObjectURL(newFile));
    if (testimonialErrors.ngoTestimonialImage)
      setTestimonialErrors((prev) => ({ ...prev, ngoTestimonialImage: "" }));
  };

  const handleSaveTestimonial = async () => {
    if (!ngoID) {
      toast.error("Please save the NGO details first.");
      return;
    }
    if (
      !testimonialEditID &&
      (ngoTestimonialResponse?.data?.length || 0) >= 10
    ) {
      toast.error("Maximum 10 items allowed.");
      return;
    }
    const errors = {};
    if (!testimonialForm.ngoTestimonialName.trim())
      errors.ngoTestimonialName = "Name is required.";
    const finalType =
      testimonialForm.ngoTestimonialType ||
      NGO_TESTIMONIAL_TYPE_OPTIONS[0]?.value ||
      "Testimonials";
    if (Object.keys(errors).length > 0) {
      setTestimonialErrors(errors);
      toast.error("Please fill all required fields.");
      return;
    }
    setTestimonialErrors({});
    setIsSavingTestimonialForm(true);

    let imageName = testimonialForm.ngoTestimonialImage || "";
    if (testimonialImageFile) {
      const uploadData = new FormData();
      uploadData.append("file", testimonialImageFile);
      uploadData.append("folder", "uploads/onlineImages/NGOImages");
      uploadData.append("fileName", testimonialImageFile.name);
      try {
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        const result = await uploadRes.json();
        if (!result.success) {
          toast.error("Image upload failed.");
          setIsSavingTestimonialForm(false);
          return;
        }
        imageName = result.fileName;
      } catch {
        toast.error("Image upload failed.");
        setIsSavingTestimonialForm(false);
        return;
      }
    }

    try {
      if (testimonialEditID) {
        const payload = {
          ngoid: parseInt(ngoID),
          ngoID: parseInt(ngoID),
          ngoTestimonialID: testimonialEditID,
          NGOTestimonialID: testimonialEditID,
          ngoTestimonialType: finalType,
          NGOTestimonialType: finalType,
          ngoTestimonialName: testimonialForm.ngoTestimonialName,
          NGOTestimonialName: testimonialForm.ngoTestimonialName,
          ngoTestimonialNameURL:
            testimonialForm.ngoTestimonialNameURL ||
            generateSlug(testimonialForm.ngoTestimonialName),
          NGOTestimonialNameURL:
            testimonialForm.ngoTestimonialNameURL ||
            generateSlug(testimonialForm.ngoTestimonialName),
          ngoTestimonialCityName: testimonialForm.ngoTestimonialCityName,
          NGOTestimonialCityName: testimonialForm.ngoTestimonialCityName,
          ngoTestimonialDescription: testimonialForm.ngoTestimonialDescription,
          NGOTestimonialDescription: testimonialForm.ngoTestimonialDescription,
          ngoTestimonialImage: imageName,
          NGOTestimonialImage: imageName,
          displayOrder: parseInt(testimonialForm.displayOrder) || 0,
          DisplayOrder: parseInt(testimonialForm.displayOrder) || 0,
          activeStatus:
            testimonialForm.activeStatus !== undefined
              ? parseInt(testimonialForm.activeStatus)
              : 0,
          ActiveStatus:
            testimonialForm.activeStatus !== undefined
              ? parseInt(testimonialForm.activeStatus)
              : 0,
          updatedBy: adminUserName,
          UpdatedBy: adminUserName,
        };
        const res = await updateNGOTestimonial(payload).unwrap();
        toast.success(res?.message || "Testimonial updated.");
        notifyAdminOfSectionUpdate(
          "NGO Other Data / Testimonials",
          `Testimonial "${testimonialForm.ngoTestimonialName}" updated`,
        );
      } else {
        const payload = {
          ngoid: parseInt(ngoID),
          ngoID: parseInt(ngoID),
          ngoTestimonialType: finalType,
          NGOTestimonialType: finalType,
          ngoTestimonialName: testimonialForm.ngoTestimonialName,
          NGOTestimonialName: testimonialForm.ngoTestimonialName,
          ngoTestimonialNameURL:
            testimonialForm.ngoTestimonialNameURL ||
            generateSlug(testimonialForm.ngoTestimonialName),
          NGOTestimonialNameURL:
            testimonialForm.ngoTestimonialNameURL ||
            generateSlug(testimonialForm.ngoTestimonialName),
          ngoTestimonialCityName: testimonialForm.ngoTestimonialCityName,
          NGOTestimonialCityName: testimonialForm.ngoTestimonialCityName,
          ngoTestimonialDescription: testimonialForm.ngoTestimonialDescription,
          NGOTestimonialDescription: testimonialForm.ngoTestimonialDescription,
          ngoTestimonialImage: imageName,
          NGOTestimonialImage: imageName,
          displayOrder: parseInt(testimonialForm.displayOrder) || 0,
          DisplayOrder: parseInt(testimonialForm.displayOrder) || 0,
          activeStatus:
            testimonialForm.activeStatus !== undefined
              ? parseInt(testimonialForm.activeStatus)
              : 0,
          ActiveStatus:
            testimonialForm.activeStatus !== undefined
              ? parseInt(testimonialForm.activeStatus)
              : 0,
          createdBy: adminUserName,
          CreatedBy: adminUserName,
        };
        const res = await saveNGOTestimonial(payload).unwrap();
        toast.success(res?.message || "Testimonial added.");
        notifyAdminOfSectionUpdate(
          "NGO Other Data / Testimonials",
          `New testimonial "${testimonialForm.ngoTestimonialName}" added`,
        );
      }
      resetTestimonialForm();
      refetchNGOTestimonial();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save testimonial.");
    } finally {
      setIsSavingTestimonialForm(false);
    }
  };

  const normalizeTestimonialItem = (item) => ({
    id: item?.NGOTestimonialID ?? item?.ngoTestimonialID ?? null,
    type:
      item?.NGOTestimonialType || item?.ngoTestimonialType || "Testimonials",
    name: item?.NGOTestimonialName ?? item?.ngoTestimonialName ?? "",
    nameURL: item?.NGOTestimonialNameURL ?? item?.ngoTestimonialNameURL ?? "",
    city: item?.NGOTestimonialCityName ?? item?.ngoTestimonialCityName ?? "",
    description:
      item?.NGOTestimonialDescription ?? item?.ngoTestimonialDescription ?? "",
    image: item?.NGOTestimonialImage ?? item?.ngoTestimonialImage ?? "",
    displayOrder: item?.DisplayOrder ?? item?.displayOrder ?? 0,
    activeStatus: item?.ActiveStatus ?? item?.activeStatus ?? 0,
  });

  const handleEditTestimonialClick = (item) => {
    const t = normalizeTestimonialItem(item);
    setTestimonialEditID(t.id);
    setTestimonialForm({
      ngoTestimonialType: t.type,
      ngoTestimonialName: t.name,
      ngoTestimonialNameURL: t.nameURL,
      ngoTestimonialCityName: t.city,
      ngoTestimonialDescription: t.description,
      ngoTestimonialImage: t.image,
      displayOrder: t.displayOrder,
      activeStatus: t.activeStatus,
    });
    setTestimonialImagePreview(getTestimonialImageUrl(t.image));
    setTestimonialImageFile(null);
    setTestimonialErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteTestimonialItem = async (item) => {
    const t = normalizeTestimonialItem(item);
    if (!t.id) {
      toast.error("Cannot delete: missing testimonial ID.");
      return;
    }
    if (!window.confirm("Delete this testimonial?")) return;
    try {
      await deleteNGOTestimonial({
        whereIDData: `NGOTestimonialID IN (${t.id})`,
        updatedBy: adminUserName,
      }).unwrap();
      toast.success("Testimonial deleted.");
      if (testimonialEditID === t.id) resetTestimonialForm();
      refetchNGOTestimonial();
      notifyAdminOfSectionUpdate(
        "NGO Other Data / Testimonials",
        `Testimonial "${t.name}" deleted`,
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete testimonial.");
    }
  };

  const handleToggleTestimonialStatus = async (item) => {
    const t = normalizeTestimonialItem(item);
    const nextStatus = t.activeStatus === 1 ? 0 : 1;
    const confirmed = window.confirm(
      `Do you want to update the status to ${nextStatus === 1 ? "Active" : "Inactive"}?`,
    );
    if (!confirmed) return;
    try {
      const payload = {
        ngoid: parseInt(ngoID),
        ngoID: parseInt(ngoID),
        ngoTestimonialID: t.id,
        NGOTestimonialID: t.id,
        ngoTestimonialType: t.type || "Testimonials",
        NGOTestimonialType: t.type || "Testimonials",
        ngoTestimonialName: t.name,
        NGOTestimonialName: t.name,
        ngoTestimonialNameURL: t.nameURL,
        NGOTestimonialNameURL: t.nameURL,
        ngoTestimonialCityName: t.city,
        NGOTestimonialCityName: t.city,
        ngoTestimonialDescription: t.description,
        NGOTestimonialDescription: t.description,
        ngoTestimonialImage: t.image,
        NGOTestimonialImage: t.image,
        displayOrder: t.displayOrder,
        DisplayOrder: t.displayOrder,
        activeStatus: nextStatus,
        ActiveStatus: nextStatus,
        updatedBy: adminUserName,
        UpdatedBy: adminUserName,
      };
      await updateNGOTestimonial(payload).unwrap();
      toast.success("Status updated.");
      refetchNGOTestimonial();
      notifyAdminOfSectionUpdate(
        "NGO Other Data / Testimonials",
        `Testimonial "${t.name}" status changed to ${nextStatus === 1 ? "Active" : "Inactive"}`,
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update status.");
    }
  };

  useEffect(() => {
    const list = Array.isArray(ngoTestimonialResponse?.data)
      ? ngoTestimonialResponse.data
      : [];
    if (list.length > 0) {
      setTestimonialRows(
        list.map((d) => {
          const img = d.NGOTestimonialImage || d.ngoTestimonialImage || "";
          return {
            ngoTestimonialID: d.NGOTestimonialID || d.ngoTestimonialID || null,
            ngoTestimonialType:
              d.NGOTestimonialType || d.ngoTestimonialType || "Testimonials",
            ngoTestimonialName:
              d.NGOTestimonialName || d.ngoTestimonialName || "",
            ngoTestimonialNameURL:
              d.NGOTestimonialNameURL || d.ngoTestimonialNameURL || "",
            ngoTestimonialCityName:
              d.NGOTestimonialCityName || d.ngoTestimonialCityName || "",
            ngoTestimonialDescription:
              d.NGOTestimonialDescription || d.ngoTestimonialDescription || "",
            ngoTestimonialImage: img,
            displayOrder: d.DisplayOrder ?? d.displayOrder ?? 0,
            activeStatus: d.ActiveStatus ?? d.activeStatus ?? 1,
            imageFile: null,
            imagePreview: getTestimonialImageUrl(img),
          };
        }),
      );
    }
  }, [ngoTestimonialResponse]);

  useEffect(() => {
    if (ngoID) triggerGetNGODocuments(ngoID);
  }, [ngoID, triggerGetNGODocuments]);

  useEffect(() => {
    const list = Array.isArray(ngoDocumentsResponse?.data)
      ? ngoDocumentsResponse.data
      : [];
    setNgoDocuments(
      list.map((d) => ({
        id: d.CustomerNGODocumentID,
        type: d.CustomerDocumentType ?? "",
        name: d.CustomerDocumentName ?? "",
        file: d.CustomerDocumentFile ?? "",
        status: Number(d.CustomerDocumentStatus ?? 1),
        createdBy: d.CreatedBy ?? "",
        createdOn: d.CreatedOn ?? "",
        updatedBy: d.UpdatedBy ?? "",
        updatedOn: d.UpdatedOn ?? "",
      })),
    );
  }, [ngoDocumentsResponse]);

  useEffect(() => {
    const list = Array.isArray(ngoCategoryResponse?.data)
      ? ngoCategoryResponse.data
      : [];
    const ids = list
      .map((c) => c.NGOTypeID ?? c.NgoTypeID ?? c.nGOTypeID)
      .filter(Boolean);
    setSelectedCategories(ids);
  }, [ngoCategoryResponse]);

  const handleInput = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleCustomerInput = (field, value) => {
    if (field === "customerMobileNo") {
      value = value.replace(/\D/g, "").slice(0, 10);
    }
    if (field === "customerPanCardNo") {
      value = value.toUpperCase().slice(0, 10);
    }
    if (field === "customerAadharCardNo") {
      value = value.replace(/\D/g, "").slice(0, 12);
    }
    setCustomerData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleBankInput = (field, value) => {
    if (field === "bankAccountHolderMobile") {
      value = value.replace(/\D/g, "").slice(0, 10);
    }
    if (field === "bankAccountNumber") {
      value = value.replace(/\D/g, "").slice(0, 18);
    }
    if (field === "bankIFSCCode") {
      value = value.toUpperCase().slice(0, 11);
    }
    setBankData((prev) => ({ ...prev, [field]: value }));
    if (bankErrors[field]) setBankErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleBankChequeChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const allowedImageTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
    if (!allowedImageTypes.includes(file.type)) {
      toast.error("Only image files (JPG, PNG, WEBP) are allowed for Cancelled Cheque.");
      e.target.value = "";
      return;
    }
    const ext = file.name.split(".").pop();
    const slug = formData.ngoNameURL || generateSlug(formData.ngoName) || "ngo";
    const newFile = new File([file], `${slug}-cheque.${ext}`, {
      type: file.type,
    });
    setBankData((prev) => ({ ...prev, bankCheque: newFile.name }));
    setBankChequeFile(newFile);
    setBankChequePreview(URL.createObjectURL(newFile));
    setBankErrors((prev) => ({ ...prev, bankCheque: "" }));
  };

  const bankValidationRules = {
    bankName: { required: true, requiredMessage: "Bank Name is required." },
    bankAccountHolderName: {
      required: true,
      requiredMessage: "Account Holder Name is required.",
    },
    // bankAccountHolderMobile: {
    //   required: true,
    //   requiredMessage: "Account Holder Mobile is required.",
    // },
    bankAccountNumber: {
      required: true,
      requiredMessage: "Account Number is required.",
    },
    bankIFSCCode: { required: true, requiredMessage: "IFSC Code is required." },
    bankCheque: {
      required: true,
      requiredMessage: "Cancelled Cheque is required.",
    },
  };

  const handleGalleryFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!galleryEditID && (ngoGalleryResponse?.data?.length || 0) >= 10) {
      toast.error("Maximum 10 gallery images allowed.");
      e.target.value = "";
      return;
    }
    const ext = file.name.split(".").pop();
    const slug = formData.ngoNameURL || generateSlug(formData.ngoName) || "ngo";
    const newFile = new File([file], `${slug}-gallery-${Date.now()}.${ext}`, {
      type: file.type,
    });
    setGalleryFile(newFile);
    setGalleryPreview(URL.createObjectURL(newFile));
    if (galleryErrors.ngoGalleryImage)
      setGalleryErrors((prev) => ({ ...prev, ngoGalleryImage: "" }));
  };

  const handleSaveNGOGallery = async () => {
    if (!ngoID) {
      toast.error("Please save the NGO details first.");
      return;
    }
    if (!galleryEditID && (ngoGalleryResponse?.data?.length || 0) >= 10) {
      toast.error("Maximum 10 gallery images allowed.");
      return;
    }
    const errors = {};
    if (!galleryFile && !galleryEditID)
      errors.ngoGalleryImage = "Gallery image is required.";
    if (Object.keys(errors).length > 0) {
      setGalleryErrors(errors);
      return;
    }
    setGalleryErrors({});
    let imageFileName = galleryEditImage || "";
    if (galleryFile) {
      setIsUploadingGallery(true);
      const uploadData = new FormData();
      uploadData.append("file", galleryFile);
      uploadData.append("folder", "uploads/onlineImages/NGOImages");
      uploadData.append("fileName", galleryFile.name);
      try {
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        const uploadResult = await uploadRes.json();
        if (!uploadResult.success) {
          toast.error("Image upload failed.");
          setIsUploadingGallery(false);
          return;
        }
        imageFileName = uploadResult.fileName;
      } catch {
        toast.error("Image upload failed.");
        setIsUploadingGallery(false);
        return;
      }
      setIsUploadingGallery(false);
    }
    try {
      if (galleryEditID) {
        const payload = {
          ngoGalleryID: galleryEditID,
          ngoid: parseInt(ngoID),
          ngoGalleryImage: imageFileName,
          displayOrder: parseInt(galleryDisplayOrder) || 0,
          updatedBy: adminUserName,
        };
        const res = await updateNGOGallery(payload).unwrap();
        if (res.success !== false) {
          toast.success(res.message || "Gallery item updated.");
          resetGalleryForm();
          refetchNGOGallery();
          notifyAdminOfSectionUpdate("NGO Gallery", "Gallery image updated");
        } else {
          toast.error(res.message || "Update failed.");
        }
      } else {
        const payload = {
          ngoid: parseInt(ngoID),
          ngoGalleryImage: imageFileName,
          displayOrder: parseInt(galleryDisplayOrder) || 0,
          updatedBy: adminUserName,
        };
        const res = await saveNGOGallery(payload).unwrap();
        if (res.success !== false) {
          toast.success(res.message || "Gallery item added.");
          resetGalleryForm();
          refetchNGOGallery();
          notifyAdminOfSectionUpdate(
            "NGO Gallery",
            "New gallery image uploaded",
          );
        } else {
          toast.error(res.message || "Save failed.");
        }
      }
    } catch (err) {
      toast.error(err?.data?.message || "Operation failed.");
    }
  };

  const normalizeGalleryItem = (item) => ({
    id:
      item?.NGOGalleryID ??
      item?.ngoGalleryID ??
      item?.NgoGalleryID ??
      item?.id ??
      null,
    image:
      item?.NGOGalleryImage ??
      item?.ngoGalleryImage ??
      item?.NgoGalleryImage ??
      "",
    displayOrder: item?.DisplayOrder ?? item?.displayOrder ?? 0,
    activeStatus: item?.ActiveStatus ?? item?.activeStatus ?? 1,
  });

  const handleEditGalleryClick = (item) => {
    const g = normalizeGalleryItem(item);
    setGalleryEditID(g.id);
    setGalleryEditImage(g.image);
    setGalleryDisplayOrder(g.displayOrder);
    setGalleryPreview(
      g.image ? `/uploads/onlineImages/NGOImages/${g.image}` : null,
    );
    setGalleryFile(null);
    setGalleryErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleGalleryStatus = async (item) => {
    const g = normalizeGalleryItem(item);
    if (!g.id) {
      toast.error("Cannot update status: missing gallery item ID.");
      return;
    }
    const nextStatusLabel = g.activeStatus === 1 ? "Inactive" : "Active";
    const confirmed = window.confirm(
      `Do you want to update the status to ${nextStatusLabel}?`,
    );
    if (!confirmed) return;

    try {
      const res = await updateNGOGalleryStatusByID(g.id).unwrap();
      if (res.success !== false) {
        toast.success(res.message || "Gallery status updated.");
        refetchNGOGallery();
        notifyAdminOfSectionUpdate(
          "NGO Gallery",
          `Gallery image status changed to ${nextStatusLabel}`,
        );
      } else {
        toast.error(res.message || "Failed to update status.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update gallery status.");
    }
  };

  const handleDeleteGalleryItem = async (item) => {
    const g = normalizeGalleryItem(item);
    if (!g.id) {
      toast.error("Cannot delete: missing gallery item ID.");
      return;
    }
    if (!window.confirm("Delete this gallery item?")) return;
    try {
      await deleteNGOGalleryByID(g.id).unwrap();
      toast.success("Gallery item deleted.");
      if (galleryEditID === g.id) resetGalleryForm();
      refetchNGOGallery();
      notifyAdminOfSectionUpdate("NGO Gallery", "Gallery image deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete gallery item.");
    }
  };

  const handleSaveBankDetails = async () => {
    if (!ngoID) {
      toast.error("Please save the NGO details first.");
      return;
    }
    const errors = validateFields(bankData, bankValidationRules);
    // if (
    //   bankData.bankAccountHolderMobile &&
    //   !REGEX.MOBILE.test(bankData.bankAccountHolderMobile.trim())
    // ) {
    //   errors.bankAccountHolderMobile = REGEX_MESSAGES.MOBILE;
    // }
    if (
      bankData.bankAccountNumber &&
      !REGEX.ACCOUNT_NUMBER.test(bankData.bankAccountNumber.trim())
    ) {
      errors.bankAccountNumber = REGEX_MESSAGES.ACCOUNT_NUMBER;
    }
    if (
      bankData.bankIFSCCode &&
      !REGEX.IFSC.test(bankData.bankIFSCCode.trim())
    ) {
      errors.bankIFSCCode = REGEX_MESSAGES.IFSC;
    }
    if (Object.keys(errors).length > 0) {
      setBankErrors(errors);
      toast.error("Please fill all required bank fields correctly.");
      return;
    }
    setBankErrors({});
    let finalChequeName = bankData.bankCheque;
    if (bankChequeFile) {
      const uploadData = new FormData();
      uploadData.append("file", bankChequeFile);
      uploadData.append("folder", "uploads/onlineImages/NGOImages");
      uploadData.append("fileName", bankChequeFile.name);
      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        const result = await res.json();
        if (!result.success) {
          toast.error("Upload failed for cancelled cheque.");
          return;
        }
        finalChequeName = result.fileName;
      } catch {
        toast.error("Error uploading cancelled cheque.");
        return;
      }
    }
    try {
      const payload = {
        customerID: ngoResponse?.data?.CustomerID || 0,
        bankName: bankData.bankName.trim(),
        bankAccountHolderName: bankData.bankAccountHolderName.trim(),
        bankAccountHolderMobile: bankData.bankAccountHolderMobile.trim(),
        bankAccountNumber: bankData.bankAccountNumber.trim(),
        bankIFSCCode: bankData.bankIFSCCode.trim(),
        bankBranchName: bankData.bankBranchName.trim(),
        bankCheque: finalChequeName,
        bankActiveStatus: parseInt(bankData.bankActiveStatus),
        updatedBy: adminUserName,
      };
      const res = await bankNGOCustomer(payload).unwrap();
      if (res.success) {
        toast.success(res.message || "Bank details updated successfully");
        notifyAdminOfSectionUpdate(
          "Bank Details",
          `Bank details updated: ${bankData.bankName} (A/C: ${bankData.bankAccountNumber ? bankData.bankAccountNumber.slice(-4).padStart(bankData.bankAccountNumber.length, "*") : "Updated"})`,
        );
      } else {
        toast.error(res.message || "Failed to update bank details.");
      }
    } catch (err) {
      toast.error(
        err?.data?.message || "Something went wrong while saving bank details.",
      );
    }
  };
  const updateTestimonialRow = (idx, field, val) => {
    setTestimonialRows((prev) => {
      const updated = prev.map((r, i) =>
        i === idx ? { ...r, [field]: val } : r,
      );
      if (field === "ngoTestimonialName") {
        updated[idx].ngoTestimonialNameURL = generateSlug(val);
      }
      return updated;
    });
  };

  const handleTestimonialFileChange = (idx, file) => {
    if (!file) return;
    const ext = file.name.split(".").pop();
    const slug = formData.ngoNameURL || generateSlug(formData.ngoName) || "ngo";
    const newFile = new File([file], `${slug}-testimonial-${idx + 1}.${ext}`, {
      type: file.type,
    });
    setTestimonialRows((prev) =>
      prev.map((r, i) =>
        i === idx
          ? {
            ...r,
            ngoTestimonialImage: newFile.name,
            imageFile: newFile,
            imagePreview: URL.createObjectURL(newFile),
          }
          : r,
      ),
    );
  };

  const addTestimonialRow = () => {
    const last = testimonialRows[testimonialRows.length - 1];
    const isInvalid =
      !last.ngoTestimonialName &&
      !last.ngoTestimonialType &&
      !last.ngoTestimonialDescription;
    if (isInvalid) {
      return toast.error(
        "Please fill type, name, or description in the current row before adding a new one.",
      );
    }
    setTestimonialRows((prev) => [...prev, { ...emptyTestimonialRow }]);
  };

  const removeTestimonialRow = async (idx) => {
    if (idx === 0) return;
    if (!window.confirm("Are you sure you want to remove this row?")) return;
    const row = testimonialRows[idx];
    if (row.ngoTestimonialID) {
      try {
        await deleteNGOTestimonial({
          whereIDData: `NGOTestimonialID IN (${row.ngoTestimonialID})`,
          updatedBy: adminUserName,
        }).unwrap();
      } catch (err) {
        toast.error(err?.data?.message || "Failed to delete testimonial.");
        return;
      }
    }
    setTestimonialRows((prev) => prev.filter((_, i) => i !== idx));
    toast.success("Row removed.");
    notifyAdminOfSectionUpdate(
      "NGO Other Data / Testimonials",
      "Testimonial row removed",
    );
  };

  const handleUpdateTestimonials = async () => {
    if (!ngoID) return toast.error("Please save NGO details first.");
    const validRows = testimonialRows.filter(
      (r) =>
        (r.ngoTestimonialName && r.ngoTestimonialName.trim()) ||
        (r.ngoTestimonialType && r.ngoTestimonialType.trim()) ||
        (r.ngoTestimonialDescription && r.ngoTestimonialDescription.trim()),
    );
    try {
      for (const row of validRows) {
        let imageName = row.ngoTestimonialImage || "";
        if (row.imageFile) {
          const uploadData = new FormData();
          uploadData.append("file", row.imageFile);
          uploadData.append("folder", "uploads/onlineImages/NGOImages");
          uploadData.append("fileName", row.imageFile.name);
          try {
            const uploadRes = await fetch("/api/upload", {
              method: "POST",
              body: uploadData,
            });
            const result = await uploadRes.json();
            if (result.success) imageName = result.fileName;
          } catch (e) {
            console.error("Testimonial image upload failed:", e);
          }
        }
        if (row.ngoTestimonialID) {
          const payload = {
            ngoid: parseInt(ngoID),
            ngoTestimonialID: row.ngoTestimonialID,
            ngoTestimonialType: row.ngoTestimonialType,
            ngoTestimonialName: row.ngoTestimonialName,
            ngoTestimonialNameURL:
              row.ngoTestimonialNameURL || generateSlug(row.ngoTestimonialName),
            ngoTestimonialCityName: row.ngoTestimonialCityName,
            ngoTestimonialDescription: row.ngoTestimonialDescription,
            ngoTestimonialImage: imageName,
            displayOrder: parseInt(row.displayOrder) || 0,
            activeStatus: parseInt(row.activeStatus),
            updatedBy: adminUserName,
          };
          await updateNGOTestimonial(payload).unwrap();
        } else {
          const payload = {
            ngoid: parseInt(ngoID),
            ngoTestimonialType:
              row.ngoTestimonialType ||
              NGO_TESTIMONIAL_TYPE_OPTIONS[0]?.value ||
              "Testimonials",
            ngoTestimonialName: row.ngoTestimonialName,
            ngoTestimonialNameURL:
              row.ngoTestimonialNameURL || generateSlug(row.ngoTestimonialName),
            ngoTestimonialCityName: row.ngoTestimonialCityName,
            ngoTestimonialDescription: row.ngoTestimonialDescription,
            ngoTestimonialImage: imageName,
            displayOrder: parseInt(row.displayOrder) || 0,
            activeStatus:
              row.activeStatus !== undefined ? parseInt(row.activeStatus) : 0,
            createdBy: adminUserName,
          };
          await saveNGOTestimonial(payload).unwrap();
        }
      }
      toast.success("NGO testimonials updated successfully!");
      refetchNGOTestimonial();
      notifyAdminOfSectionUpdate(
        "NGO Other Data / Testimonials",
        "Testimonials list updated",
      );
    } catch (err) {
      toast.error(err?.data?.message || "Error updating testimonials");
    }
  };

  const handleToggleCategory = (typeID) => {
    setSelectedCategories((prev) =>
      prev.includes(typeID)
        ? prev.filter((id) => id !== typeID)
        : [...prev, typeID],
    );
  };

  const handleSaveCategories = async () => {
    if (!ngoID) {
      toast.error("Please save the NGO details first.");
      return;
    }
    if (selectedCategories.length === 0) {
      toast.error("Please select at least one category.");
      return;
    }
    try {
      const payload = {
        ngoid: parseInt(ngoID),
        updatedBy: adminUserName,
        ngoType: selectedCategories.map((id) => ({ ngoTypeID: id })),
      };
      const res = await saveNGOCategories(payload).unwrap();
      if (res.success !== false) {
        toast.success(res.message || "NGO Category saved successfully");
        notifyAdminOfSectionUpdate(
          "NGO Categories",
          `${selectedCategories.length} categor(ies) selected / saved`,
        );
      } else {
        toast.error(res.message || "Failed to save NGO Category.");
      }
    } catch (err) {
      toast.error(
        err?.data?.message || "Something went wrong while saving categories.",
      );
    }
  };

  const generateSlug = (text) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-");

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop();
    const slug = formData.ngoNameURL || generateSlug(formData.ngoName) || "ngo";
    const newFile = new File([file], `${slug}-logo.${ext}`, {
      type: file.type,
    });
    setFormData((prev) => ({ ...prev, ngoLogo: newFile.name }));
    setSelectedFile(newFile);
    setPreviewLogo(URL.createObjectURL(newFile));
  };

  // ---- Documents tab: upload / delete / status handlers ----
  const handleNewDocFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setNewDoc((prev) => ({ ...prev, file }));
    if (docErrors.file) setDocErrors((prev) => ({ ...prev, file: "" }));
  };

  const handleUploadDocument = async () => {
    if (!ngoID) {
      toast.error("Please save the NGO details first.");
      return;
    }
    const errors = validateFields(newDoc, docValidationRules);
    if (Object.keys(errors).length > 0) {
      setDocErrors(errors);
      toast.error("Please fill all required document fields.");
      return;
    }
    setDocErrors({});
    if (!window.confirm("Are you sure you want to upload this document?")) return;
    setIsUploadingDoc(true);
    try {
      const ext = newDoc.file.name.split(".").pop()?.toLowerCase() || "pdf";

      const ngoSlug =
        formData.ngoNameURL ||
        generateSlug(formData.ngoName) ||
        "ngo";

      const docTypeName = newDoc.type === "Other" ? (newDoc.name.trim() || "doc") : newDoc.type;
      const docSlug = generateSlug(docTypeName) || "doc";
      const sameTypeCount = ngoDocuments.filter(d => d.type === newDoc.type).length + 1;

      const renamedFile = new File(
        [newDoc.file],
        `${ngoSlug}-${docSlug}${sameTypeCount}.${ext}`,
        { type: newDoc.file.type }
      );
      const uploadData = new FormData();
      uploadData.append("file", renamedFile);
      uploadData.append("folder", "uploads/onlineImages/NGOImages");
      uploadData.append("fileName", renamedFile.name);
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: uploadData,
      });
      const uploadResult = await uploadRes.json();
      if (!uploadResult.success) {
        toast.error("File upload failed.");
        setIsUploadingDoc(false);
        return;
      }
      const payload = {
        ngoid: parseInt(ngoID),
        customerDocumentType: newDoc.type,
        customerDocumentName:
          newDoc.type === "Other" ? newDoc.name.trim() : newDoc.type,
        customerDocumentFile: uploadResult.fileName,
        createdBy: adminUserName,
      };
      const res = await saveNGODocument(payload).unwrap();
      if (res.success !== false) {
        toast.success(res.message || "Document uploaded successfully");
        setNewDoc({ type: DOCUMENT_TYPE_OPTIONS[0], name: "", file: null });
        triggerGetNGODocuments(ngoID);
        notifyAdminOfSectionUpdate(
          "Documents",
          `Document uploaded: ${newDoc.type} (${newDoc.type === "Other" ? newDoc.name : newDoc.type})`,
        );
      } else {
        toast.error(res.message || "Failed to save document.");
      }
    } catch (err) {
      toast.error(
        err?.data?.message ||
        "Something went wrong while uploading the document.",
      );
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (doc) => {
    if (!doc?.id) {
      toast.error("Cannot delete: missing document ID.");
      return;
    }
    if (!window.confirm(`Delete "${doc.name}"?`)) return;
    try {
      await deleteNGODocument({
        whereIDData: `CustomerNGODocumentID IN (${doc.id})`,
        updatedBy: adminUserName,
      }).unwrap();
      setNgoDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      toast.success("Document deleted.");
      triggerGetNGODocuments(ngoID);
      notifyAdminOfSectionUpdate(
        "Documents",
        `Document deleted: ${doc.name || doc.type}`,
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete document.");
    }
  };

  const toggleStatusMenu = (doc) => {
    if (openStatusMenuID === doc.id) {
      setOpenStatusMenuID(null);
      setPendingStatus(null);
    } else {
      setOpenStatusMenuID(doc.id);
      setPendingStatus(doc.status);
    }
  };

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (openStatusMenuID && !e.target.closest(".doc-kebab-menu")) {
        setOpenStatusMenuID(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [openStatusMenuID]);

  const handleApplyStatus = async (doc) => {
    if (!doc?.id) {
      toast.error("Cannot update status: missing document ID.");
      return;
    }
    if (pendingStatus == null) return;
    setIsUpdatingStatus(true);
    try {
      const now = new Date().toISOString();
      const res = await updateNGODocumentStatus({
        whereIDData: `CustomerNGODocumentID IN (${doc.id})`,
        whereActiveStatus: `CustomerDocumentStatus=pendingStatus,UpdatedBy='{adminUserName}'`,
        updatedBy: adminUserName,
      }).unwrap();
      if (res.success !== false) {
        toast.success(res.message || "Status updated");
        setOpenStatusMenuID(null);
        triggerGetNGODocuments(ngoID);
        notifyAdminOfSectionUpdate(
          "Documents",
          `Document "${doc.name || doc.type}" status updated to ${NGO_DOC_STATUS[pendingStatus]?.label || pendingStatus}`,
        );
      } else {
        toast.error(res.message || "Failed to update status.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update status.");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const validationRules = {
    ngoName: { required: true, requiredMessage: "NGO Name is required." },
    ngoNameURL: { required: true, requiredMessage: "NGO URL is required." },
    locationPinCode: {
      required: true,
      requiredMessage: "Please enter a PIN Code.",
      regex: /^\d{6}$/,
      regexMessage: "Please enter a valid 6-digit PIN Code.",
    },
    ngoFullAddress: {
      required: true,
      requiredMessage: "Registered Address is required.",
    },
    stateID: { required: true, requiredMessage: "Please select a State." },
    cityID: { required: true, requiredMessage: "Please select a City." },
    ngoLogo: { required: !ngoID, requiredMessage: "Logo is required." },
    ngoLegalStructure: {
      required: true,
      requiredMessage: "NGO Legal Structure is required.",
    },
    NGODateOfRegistratation: {
      required: true,
      requiredMessage: "NGO Date of Registration is required.",
    },
    ngoAuthorityOfRegistration: {
      required: true,
      requiredMessage: "NGO Authority of Registration is required.",
    },
    ngoLogo: { required: !ngoID, requiredMessage: "Logo is required." },
    ngoRegistrationID: {
      required: true,
      requiredMessage: "Registration Number is required.",
    },
  };

  const customerValidationRules = {
    customerName: { required: true, requiredMessage: "Full Name is required." },
    customerDesignation: {
      required: true,
      requiredMessage: "Designation is required.",
    },
    customerMobileNo: {
      required: true,
      requiredMessage: "Mobile Number is required.",
    },
    customerEmailID: {
      required: true,
      requiredMessage: "Email ID is required.",
    },
    customerDOB: { required: false }, // field is hidden, so it should not block submit
    ngoName: {
      required: true,
      requiredMessage: "NGO Name (Customer) is required.",
    },
    // nitiNo: { required: true, requiredMessage: "NITI No is required." },
  };

  const handleSubmit = async () => {
    if (!promotionalConsent) {
      toast.error(
        "Please consent to the use of the NGO's promotional materials before continuing.",
      );
      setActiveTab("tab-main");
      return;
    }

    const resolvedCustomerData = {
      ...customerData,
      ngoName: formData.ngoName.trim(),
    };
    const customerErrors = validateFields(
      resolvedCustomerData,
      customerValidationRules,
    );
    const ngoErrors = validateFields(formData, validationRules);
    const formatErrors = {};
    const hasLogo = !!selectedFile || !!String(formData.ngoLogo || "").trim();

    if (!hasLogo) {
      formatErrors.ngoLogo = "NGO Logo is required.";
    }
    if (
      resolvedCustomerData.customerMobileNo &&
      !REGEX.MOBILE.test(resolvedCustomerData.customerMobileNo.trim())
    ) {
      formatErrors.customerMobileNo = REGEX_MESSAGES.MOBILE;
    }
    if (
      resolvedCustomerData.customerPanCardNo &&
      !REGEX.PAN.test(resolvedCustomerData.customerPanCardNo.trim())
    ) {
      formatErrors.customerPanCardNo = REGEX_MESSAGES.PAN;
    }
    if (
      resolvedCustomerData.customerAadharCardNo &&
      !REGEX.AADHAR.test(resolvedCustomerData.customerAadharCardNo.trim())
    ) {
      formatErrors.customerAadharCardNo = REGEX_MESSAGES.AADHAR;
    }
    if (
      resolvedCustomerData.customerName &&
      !EXTRA_REGEX.NAME.test(resolvedCustomerData.customerName.trim())
    ) {
      formatErrors.customerName = "Enter a valid Full Name (letters only).";
    }
    if (
      resolvedCustomerData.customerDesignation &&
      resolvedCustomerData.customerDesignation.trim().length < 2
    ) {
      formatErrors.customerDesignation = "Enter a valid Designation.";
    }
    if (
      resolvedCustomerData.customerEmailID &&
      !EXTRA_REGEX.EMAIL.test(resolvedCustomerData.customerEmailID.trim())
    ) {
      formatErrors.customerEmailID = "Enter a valid Email ID.";
    }
    if (!String(formData.ngoRegistrationID || "").trim()) {
      formatErrors.ngoRegistrationID = "Registration Number is required.";
    }
    if (
      formData.NGODateOfRegistratation &&
      formData.NGODateOfRegistratation > todayISO
    ) {
      formatErrors.NGODateOfRegistratation =
        "Date of Registration cannot be in the future.";
    }

    // PIN: no format check here. Only reuse the error the PIN handler already
    // set, or tell the user the lookup has not finished.
    const pinErrors = {};
    if (formData.locationPinCode && !Number(formData.locationID)) {
      pinErrors.locationPinCode =
        formErrors.locationPinCode ||
        (isLoadingLocation
          ? "Still verifying the PIN Code. Please wait a moment and submit again."
          : "PIN Code location is not verified yet. Please wait for State and City to fill.");
    }

    const allErrors = {
      ...customerErrors,
      ...ngoErrors,
      ...formatErrors,
      ...pinErrors,
    };

    if (Object.keys(allErrors).length > 0) {
      setFormErrors(allErrors); // all errors are shown together
      toast.error("Please fill all required fields correctly.");
      setActiveTab("tab-main");

      // PIN is complete but location was not fetched -> retry the lookup
      if (
        pinErrors.locationPinCode &&
        /^\d{6}$/.test(formData.locationPinCode) &&
        !isLoadingLocation
      ) {
        handlePincodeChange(formData.locationPinCode);
      }
      return;
    }
    setFormErrors({});

    let finalCustomerID = ngoResponse?.data?.CustomerID || 0;
    if (!ngoID) {
      try {
        const customerPayload = {
          customerName: resolvedCustomerData.customerName.trim(),
          CustomerName: resolvedCustomerData.customerName.trim(),
          customerMobileNo: resolvedCustomerData.customerMobileNo.trim(),
          CustomerMobileNo: resolvedCustomerData.customerMobileNo.trim(),
          customerEmailID: resolvedCustomerData.customerEmailID.trim(),
          CustomerEmailID: resolvedCustomerData.customerEmailID.trim(),
          customerDesignation: (
            resolvedCustomerData.customerDesignation || ""
          ).trim(),
          CustomerDesignation: (
            resolvedCustomerData.customerDesignation || ""
          ).trim(),
          customerDOB: resolvedCustomerData.customerDOB,
          CustomerDOB: resolvedCustomerData.customerDOB,
          ngoName: resolvedCustomerData.ngoName.trim(),
          NgoName: resolvedCustomerData.ngoName.trim(),
          nitiNo: (resolvedCustomerData.nitiNo || "").trim(),
          NitiNo: (resolvedCustomerData.nitiNo || "").trim(),
          customerPanCardNo: (
            resolvedCustomerData.customerPanCardNo || ""
          ).trim(),
          CustomerPanCardNo: (
            resolvedCustomerData.customerPanCardNo || ""
          ).trim(),
          customerAadharCardNo: (
            resolvedCustomerData.customerAadharCardNo || ""
          ).trim(),
          CustomerAadharCardNo: (
            resolvedCustomerData.customerAadharCardNo || ""
          ).trim(),
          ActiveStatus: 1,
          createdBy: adminUserName,
          CreatedBy: adminUserName,
        };
        const resCust = await saveCustomer(customerPayload).unwrap();
        if (resCust.success) {
          finalCustomerID =
            resCust.CustomerID ||
            resCust.customerID ||
            resCust.data?.CustomerID ||
            0;
        } else {
          toast.error(resCust.message || "Failed to create Customer.");
          return;
        }
      } catch (err) {
        toast.error(
          err?.data?.message || "Error occurred while saving Customer details.",
        );
        return;
      }
    } else {
      try {
        const customerUpdatePayload = {
          customerID: finalCustomerID,
          CustomerID: finalCustomerID,
          customerName: resolvedCustomerData.customerName.trim(),
          CustomerName: resolvedCustomerData.customerName.trim(),
          customerMobileNo: resolvedCustomerData.customerMobileNo.trim(),
          CustomerMobileNo: resolvedCustomerData.customerMobileNo.trim(),
          customerEmailID: resolvedCustomerData.customerEmailID.trim(),
          CustomerEmailID: resolvedCustomerData.customerEmailID.trim(),
          customerDesignation: (
            resolvedCustomerData.customerDesignation || ""
          ).trim(),
          CustomerDesignation: (
            resolvedCustomerData.customerDesignation || ""
          ).trim(),
          customerDOB: resolvedCustomerData.customerDOB,
          CustomerDOB: resolvedCustomerData.customerDOB,
          ngoName: resolvedCustomerData.ngoName.trim(),
          NgoName: resolvedCustomerData.ngoName.trim(),
          nitiNo: (resolvedCustomerData.nitiNo || "").trim(),
          NitiNo: (resolvedCustomerData.nitiNo || "").trim(),
          customerPanCardNo: (
            resolvedCustomerData.customerPanCardNo || ""
          ).trim(),
          CustomerPanCardNo: (
            resolvedCustomerData.customerPanCardNo || ""
          ).trim(),
          customerAadharCardNo: (
            resolvedCustomerData.customerAadharCardNo || ""
          ).trim(),
          CustomerAadharCardNo: (
            resolvedCustomerData.customerAadharCardNo || ""
          ).trim(),
          updatedBy: adminUserName,
          UpdatedBy: adminUserName,
        };
        const resCust = await updateNGOCustomer(customerUpdatePayload).unwrap();
        if (!resCust.success) {
          toast.error(resCust.message || "Failed to update Customer.");
          return;
        }
      } catch (err) {
        toast.error(
          err?.data?.message ||
          "Error occurred while updating Customer details.",
        );
        return;
      }
    }

    let finalLogoName = formData.ngoLogo;
    if (selectedFile) {
      setIsUploading(true);
      const uploadData = new FormData();
      uploadData.append("file", selectedFile);
      uploadData.append("folder", "uploads/onlineImages/NGOImages");
      uploadData.append("fileName", selectedFile.name);
      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        const result = await res.json();
        if (!result.success) {
          toast.error(`Upload failed for NGO logo`);
          setIsUploading(false);
          return;
        }
        finalLogoName = result.fileName;
      } catch {
        toast.error(`Error uploading NGO logo`);
        setIsUploading(false);
        return;
      }
      setIsUploading(false);
    }

    try {
      const payload = {
        CustomerID: finalCustomerID,
        CountryID: 1,
        LocationID: Number(formData.locationID),
        LocationPinCode: formData.locationPinCode,
        StateID: parseInt(formData.stateID),
        CityID: parseInt(formData.cityID),
        NGOName: formData.ngoName.trim(),
        NGONameURL: formData.ngoNameURL.trim(),
        NGORegistrationID: (formData.ngoRegistrationID || "").trim(),
        NGOLogo: finalLogoName,
        NGOEstablished: formData.ngoEstablished,
        NGOFullAddress: formData.ngoFullAddress,
        NGOLegalStructure: formData.ngoLegalStructure,
        NGODateOfRegistratation: formData.NGODateOfRegistratation || null,
        NGOAuthorityOfRegistration: (
          formData.ngoAuthorityOfRegistration || ""
        ).trim(),
        NGOFeedback: formData.ngoFeedback,
        NGOtagline: formData.ngoTagline,
        ExclusivityArrangement: Number(formData.exclusivityArrangement),
        NGOOnBoardingCharges: parseInt(formData.ngoOnBoardingCharges) || 0,
        NGOPlatformFee: parseInt(formData.ngoPlatformFee) || 0,
        NGODiscription: formData.ngoDiscription,
        DisplayOrder: parseInt(formData.displayOrder) || 0,
        ActiveStatus: 1,
        DisplayOnHome: parseInt(formData.displayOnHome),
        DisplayOnEnrollNGOPage: parseInt(formData.displayOnEnrollNGOPage),
        MetaTitle: formData.metaTitle,
        MetaKeywords: formData.metaKeywords,
        MetaDescriptions: formData.metaDescriptions,
        MetaSchema: formData.metaSchema,
      };
      let res;
      if (ngoID) {
        res = await updateNGO({
          ...payload,
          NGOID: parseInt(ngoID),
          UpdatedBy: adminUserName,
        }).unwrap();
      } else {
        res = await saveNGO({ ...payload, CreatedBy: adminUserName }).unwrap();
      }
      if (res.success) {
        toast.success(res.message || "Saved successfully");
        notifyAdminOfSectionUpdate(
          "NGO Details",
          ngoID
            ? `NGO details & profile updated: ${formData.ngoName}`
            : `New NGO profile created: ${formData.ngoName}`,
        );
        if (ngoID) {
          await handleUpdateNGOOtherDetails({ silent: true });
        }
        // router.push("/donify-admin/manage-ngo");
      } else {
        toast.error(res.message || "Failed.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong");
    }
  };

  if (isFetching) return <div className="container p-5">Loading...</div>;

  const availableTabs = TAB_LIST.filter((t) => {
    if (t.id === "tab-agreement") return showAgreementTab;
    return !(TABS_REQUIRE_EXISTING_NGO.includes(t.id) && !ngoID);
  });
  const handleTabChange = (id) => {
    if (activeTab === "tab-main" && id !== "tab-main" && !promotionalConsent) {
      toast.error(
        "Please accept the NGO promotional materials consent before moving to another tab.",
      );
      return false;
    }
    setActiveTab(id);
    return true;
  };

  const TabNavigation = () => {
    const currentIdx = availableTabs.findIndex((t) => t.id === activeTab);
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "flex-start",
          gap: "10px",
          marginTop: "20px",
        }}
      >
        {currentIdx > 0 && (
          <button
            type="button"
            className="back-btn"
            onClick={() => {
              if (handleTabChange(availableTabs[currentIdx - 1].id)) {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
          >
            Previous
          </button>
        )}
        {currentIdx < availableTabs.length - 1 && (
          <button
            type="button"
            className="submit-btn"
            style={{ width: "auto", margin: "0" }}
            onClick={() => {
              if (handleTabChange(availableTabs[currentIdx + 1].id)) {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
          >
            Next
          </button>
        )}
        <button
          type="button"
          className="submit-btn"
          onClick={handleSubmit}
          disabled={
            isSaving ||
            isUpdating ||
            isUploading ||
            isSavingCustomer ||
            isUpdatingCustomer ||
            isUpdatingNGOCustomer ||
            isUpdatingNGOOtherDetail
          }
        >
          {isSaving ||
            isUpdating ||
            isUploading ||
            isSavingCustomer ||
            isUpdatingCustomer ||
            isUpdatingNGOCustomer ||
            isUpdatingNGOOtherDetail
            ? "Saving..."
            : "Submit"}
        </button>
      </div>
    );
  };

  return (
    <main className="add_update container">
      <h1 className="sec_title">{ngoID ? "Update" : "Add"} NGO</h1>
      <div className="form-box">
        <div className="tabbing_sec">
          <div className="upper_sec">
            <ul className="tab-nav">
              {availableTabs.map((t) => (
                <li
                  key={t.id}
                  onClick={() => handleTabChange(t.id)}
                  className={activeTab === t.id ? "active" : ""}
                >
                  {t.label}
                </li>
              ))}
            </ul>
            {/* <div className="submit-back-container btn_wrap"> */}
            {/* <button
                type="button"
                className="back-btn"
                onClick={() => router.push("/donify-admin/manage-ngo")}
              >
                Back
              </button> */}
            {/* </div> */}
          </div>
          <div className="tab-nav-content">
            {/* ---------------- TAB: NGO Details ---------------- */}
            <div className={`tabs ${activeTab === "tab-main" ? "active" : ""}`}>
              <h2>Authorised Signatory Information</h2>
              <hr />
              <div
                className="form-group-row"
                style={{ display: "flex", gap: "20px", marginTop: "15px" }}
              >
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Full Name*</label>
                  <input
                    type="text"
                    placeholder="e.g. Rajesh Kumar Sharma"
                    value={customerData.customerName}
                    onChange={(e) =>
                      handleCustomerInput("customerName", e.target.value)
                    }
                  />
                  {formErrors.customerName && (
                    <p className="error">{formErrors.customerName}</p>
                  )}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Designation*</label>
                  <input
                    type="text"
                    placeholder="e.g. Founder / Managing Trustee"
                    value={customerData.customerDesignation}
                    onChange={(e) =>
                      handleCustomerInput("customerDesignation", e.target.value)
                    }
                  />
                  {formErrors.customerDesignation && (
                    <p className="error">{formErrors.customerDesignation}</p>
                  )}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Mobile Number*</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    value={customerData.customerMobileNo}
                    onChange={(e) =>
                      handleCustomerInput("customerMobileNo", e.target.value)
                    }
                  />
                  {formErrors.customerMobileNo && (
                    <p className="error">{formErrors.customerMobileNo}</p>
                  )}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Email ID*</label>
                  <input
                    type="email"
                    placeholder="e.g. rajesh.kumar@gmail.com"
                    value={customerData.customerEmailID}
                    onChange={(e) =>
                      handleCustomerInput("customerEmailID", e.target.value)
                    }
                  />
                  {formErrors.customerEmailID && (
                    <p className="error">{formErrors.customerEmailID}</p>
                  )}
                </div>
                <div className="form-group" style={{ display: "none" }}>
                  <label>NGO Name*</label>
                  <input type="text" readOnly value={formData.ngoName} />
                </div>
              </div>

              <h2>NGO Details</h2>
              <hr />
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "20px",
                  marginTop: "15px",
                  marginBottom: "25px",
                }}
              >
                {/* 1. NGO Name */}
                <div className="form-group">
                  <label>NGO Name*</label>
                  <input
                    type="text"
                    placeholder="e.g. Helping Hands Foundation"
                    value={formData.ngoName}
                    onChange={(e) => {
                      const val = e.target.value;
                      handleInput("ngoName", val);
                      if (!ngoID) {
                        handleInput("ngoNameURL", generateSlug(val));
                        handleInput(
                          "metaTitle",
                          val ? `${val} | Support NGO and Empower Lives` : "",
                        );
                      }
                    }}
                  />
                  {formErrors.ngoName && (
                    <p className="error">{formErrors.ngoName}</p>
                  )}
                </div>

                {/* 2. Registered Address */}
                <div className="form-group">
                  <label>Registered Address*</label>
                  <input
                    type="text"
                    placeholder="e.g. 12, Gandhi Nagar, Andheri East, Mumbai"
                    value={formData.ngoFullAddress}
                    onChange={(e) =>
                      handleInput("ngoFullAddress", e.target.value)
                    }
                  />
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "20px",
                  marginTop: "15px",
                  marginBottom: "25px",
                }}
              >
                {/* 3. PIN Code */}
                <div className="form-group">
                  <label>PIN Code*</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={formData.locationPinCode}
                    onChange={(e) => handlePincodeChange(e.target.value)}
                  />
                  {isLoadingLocation && (
                    <small style={{ display: "block", marginTop: "4px" }}>
                      Getting location...
                    </small>
                  )}
                  {formErrors.locationPinCode && (
                    <p className="error">{formErrors.locationPinCode}</p>
                  )}
                  {formErrors.locationID && (
                    <p className="error">{formErrors.locationID}</p>
                  )}
                </div>

                {/* 4. State */}
                <div className="form-group">
                  <label>State*</label>
                  <input
                    type="text"
                    disabled
                    readOnly
                    value={
                      formData.stateName ||
                      stateDropdown?.data?.find(
                        (s) => String(s.StateID) === String(formData.stateID),
                      )?.StateName ||
                      ""
                    }
                  />
                  {formErrors.stateID && (
                    <p className="error">{formErrors.stateID}</p>
                  )}
                </div>

                {/* 5. City */}
                <div className="form-group">
                  <label>City*</label>
                  <input
                    type="text"
                    disabled
                    readOnly
                    value={
                      formData.cityName ||
                      cityDropdown?.data?.find(
                        (c) => String(c.CityID) === String(formData.cityID),
                      )?.CityName ||
                      ""
                    }
                  />
                  {formErrors.cityID && (
                    <p className="error">{formErrors.cityID}</p>
                  )}
                </div>

                {/* 6. Legal Structure */}
                <div className="form-group">
                  <label>Legal Structure*</label>
                  <select
                    value={formData.ngoLegalStructure}
                    onChange={(e) =>
                      handleInput("ngoLegalStructure", e.target.value)
                    }
                  >
                    <option value="">Select Legal Structure</option>
                    {LEGAL_STRUCTURE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {formErrors.ngoLegalStructure && (
                    <p className="error">{formErrors.ngoLegalStructure}</p>
                  )}
                </div>

                {/* 7. Date of Registration */}
                <div className="form-group">
                  <label>Date of Registration*</label>
                  <input
                    type="date"
                    max={todayISO}
                    value={formData.NGODateOfRegistratation}
                    onChange={(e) =>
                      handleInput("NGODateOfRegistratation", e.target.value)
                    }
                  />
                  {formErrors.NGODateOfRegistratation && (
                    <p className="error">
                      {formErrors.NGODateOfRegistratation}
                    </p>
                  )}
                </div>

                {/* 8. Authority of Registration */}
                <div className="form-group">
                  <label>Authority of Registration*</label>
                  <input
                    type="text"
                    placeholder="e.g. Registrar of Societies, Mumbai"
                    value={formData.ngoAuthorityOfRegistration}
                    onChange={(e) =>
                      handleInput("ngoAuthorityOfRegistration", e.target.value)
                    }
                  />
                  {formErrors.ngoAuthorityOfRegistration && (
                    <p className="error">
                      {formErrors.ngoAuthorityOfRegistration}
                    </p>
                  )}
                </div>

                {/* 9. Registration Number */}
                <div className="form-group">
                  <label>Registration Number*</label>
                  <input
                    type="text"
                    placeholder="Enter Registration Number"
                    value={formData.ngoRegistrationID}
                    onChange={(e) =>
                      handleInput("ngoRegistrationID", e.target.value)
                    }
                  />
                  {formErrors.ngoRegistrationID && (
                    <p className="error">{formErrors.ngoRegistrationID}</p>
                  )}
                </div>

                {/* 10. NGO Logo */}
                <div className="form-group">
                  <label>NGO Logo*</label>
                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                    }}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      style={{ flex: 1, minWidth: "120px" }}
                    />
                    {previewLogo && (
                      <div style={{ flex: "0 0 40px" }}>
                        <a
                          data-fancybox="ngo-logo"
                          data-type="image"
                          href={previewLogo}
                        >
                          <img
                            src={previewLogo}
                            alt="Logo"
                            height={35}
                            style={{
                              borderRadius: "4px",
                              border: "1px solid #ddd",
                              display: "block",
                              cursor: "zoom-in",
                            }}
                          />
                        </a>
                      </div>
                    )}
                  </div>
                  <span className="hint-text">
                    (Image Size 88 x 88 Recommended)
                  </span>
                  {formErrors.ngoLogo && (
                    <p className="error">{formErrors.ngoLogo}</p>
                  )}
                </div>

                {/* Hidden (unchanged) */}
                <div className="form-group" style={{ display: "none" }}>
                  <label>NGO URL*</label>
                  <input
                    type="text"
                    value={formData.ngoNameURL}
                    onChange={(e) => handleInput("ngoNameURL", e.target.value)}
                  />
                  {formErrors.ngoNameURL && (
                    <p className="error">{formErrors.ngoNameURL}</p>
                  )}
                </div>
                <div className="form-group" style={{ display: "none" }}>
                  <label>Date of Birth*</label>
                  <input
                    type="date"
                    max={todayISO}
                    value={customerData.customerDOB}
                    onChange={(e) =>
                      handleCustomerInput("customerDOB", e.target.value)
                    }
                  />
                </div>
                <div className="form-group" style={{ display: "none" }}>
                  <label>Customer Aadhar Card No</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={customerData.customerAadharCardNo}
                    onChange={(e) =>
                      handleCustomerInput(
                        "customerAadharCardNo",
                        e.target.value,
                      )
                    }
                  />
                  {formErrors.customerAadharCardNo && (
                    <p className="error">{formErrors.customerAadharCardNo}</p>
                  )}
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "20px",
                  marginTop: "15px",
                  marginBottom: "25px",
                }}
              >
                {/* 11. NGO Tagline */}
                <div className="form-group">
                  <label>NGO Tagline</label>
                  <input
                    type="text"
                    placeholder="e.g. Empowering Lives, Building Futures"
                    value={formData.ngoTagline}
                    onChange={(e) => handleInput("ngoTagline", e.target.value)}
                  />
                </div>
              </div>
              <h2>Other details</h2>
              <hr />
              <div
                className="form-group"
                style={{ margin: "15px 0 20px", maxWidth: "50px" }}
              >
                <label htmlFor="exclusivityArrangement">
                  Exclusivity Arrangement
                </label>
                <select
                  id="exclusivityArrangement"
                  value={formData.exclusivityArrangement}
                  onChange={(e) =>
                    handleInput(
                      "exclusivityArrangement",
                      Number(e.target.value),
                    )
                  }
                >
                  <option value={1}>Yes</option>
                  <option value={0}>No</option>
                </select>
              </div>
              <div className="form-group" style={{ margin: "15px 0 20px" }}>
                <strong style={{ display: "block", marginBottom: "8px" }}>
                  Promotional Materials Consent
                </strong>
                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "10px",
                    lineHeight: 1.5,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={promotionalConsent}
                    onChange={(e) => setPromotionalConsent(e.target.checked)}
                    style={{ marginTop: "4px" }}
                  />
                  <span>
                    Consent for use of NGO&apos;s name, logo, trademarks,
                    photographs, videos and other promotional materials for
                    Platform promotion and marketing*
                  </span>
                </label>
              </div>
              <div
                className="form-group"
                style={{ marginBottom: "20px", marginTop: "15px" }}
              >
                <label style={{ marginBottom: "0px" }}>NGO description</label>
                <p style={{ marginBottom: "13px", fontSize: "13px" }}>
                  Share your NGO’s mission and vision to inspire people and make
                  a meaningful difference in the community.
                </p>
                <SunEditor
                  value={formData.ngoDiscription || ""}
                  height="128px"
                  onChange={(v) => handleInput("ngoDiscription", v)}
                />
              </div>
              {!isFrontend && (
                <div
                  className="form-group-row statusac"
                  style={{
                    display: "flex",
                    gap: "30px",
                    alignItems: "center",
                    marginTop: "10px",
                  }}
                >
                  {ngoID && (
                    <div className="form-group displayorder">
                      <label>Display Order</label>
                      <input
                        type="number"
                        placeholder="e.g. 1"
                        min="0"
                        value={formData.displayOrder}
                        onChange={(e) =>
                          handleInput("displayOrder", e.target.value)
                        }
                      />
                    </div>
                  )}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <input
                      type="checkbox"
                      id="chkActiveStatus"
                      checked={formData.activeStatus === 1}
                      onChange={(e) =>
                        handleInput("activeStatus", e.target.checked ? 1 : 0)
                      }
                    />
                    <label htmlFor="chkActiveStatus">
                      Status (Active/Inactive)
                    </label>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <input
                      type="checkbox"
                      id="chkDisplayOnHome"
                      checked={formData.displayOnHome === 1}
                      onChange={(e) =>
                        handleInput("displayOnHome", e.target.checked ? 1 : 0)
                      }
                    />
                    <label htmlFor="chkDisplayOnHome">
                      Display On Home Page
                    </label>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <input
                      type="checkbox"
                      id="chkDisplayOnEnrollNGOPage"
                      checked={formData.displayOnEnrollNGOPage === 1}
                      onChange={(e) =>
                        handleInput(
                          "displayOnEnrollNGOPage",
                          e.target.checked ? 1 : 0,
                        )
                      }
                    />
                    <label htmlFor="chkDisplayOnEnrollNGOPage">
                      Display On Enroll NGO Page
                    </label>
                  </div>
                </div>
              )}

              {!isFrontend && (
                <>
                  <h2 style={{ marginTop: "25px" }}>Only for SEO Purpose</h2>
                  <hr />
                  {[
                    {
                      field: "metaTitle",
                      label: "Meta Title",
                      placeholder:
                        "e.g. Helping Hands Foundation | Support NGO and Empower Lives",
                    },
                    {
                      field: "metaKeywords",
                      label: "Meta Keywords",
                      placeholder:
                        "e.g. donate, NGO, charity, helpinghandsfindia",
                    },
                    {
                      field: "metaDescriptions",
                      label: "Meta Descriptions",
                      placeholder:
                        "e.g. Helping Hands Foundation works for the upliftment of underprivileged communities across India.",
                    },
                    {
                      field: "metaSchema",
                      label: "Meta Schema",
                      placeholder:
                        'e.g. {"@context": "https://schema.org", "@type": "NGO"}',
                    },
                  ].map(({ field, label, placeholder }) => (
                    <div className="form-group" key={field}>
                      <label className="block-label">{label}</label>
                      <input
                        type="text"
                        placeholder={placeholder}
                        value={formData[field]}
                        onChange={(e) => handleInput(field, e.target.value)}
                      />
                    </div>
                  ))}
                </>
              )}

              <TabNavigation />
            </div>

            {/* ---------------- TAB: NGO Registration Details ---------------- */}
            <div
              className={`tabs ${activeTab === "tab-registration" ? "active" : ""}`}
            >
              <h2>NGO Registration Details</h2>
              <hr />
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "14px",
                  marginTop: "15px",
                }}
              >
                {NGO_OTHER_DETAIL_FIELDS.map(
                  ({ key, label, type = "text", required }) => {
                    const verification =
                      key === "ngogstRegistrationNo"
                        ? gstVerification
                        : key === "ngoPanCardNo"
                          ? panVerification
                          : null;
                    const isPanField = key === "ngoPanCardNo";
                    const messageColor =
                      verification?.status === "verified"
                        ? "#0a7a34" // green
                        : verification?.status === "pending"
                          ? "#666"
                          : "#d93025"; // red

                    return (
                      <div className="form-group" key={key}>
                        <div>
                          <label>
                            {label}
                            {required ? "*" : ""}
                          </label>{" "}
                          {isPanField && (
                            <button
                              type="button"
                              onClick={handleVerifyPAN}
                              disabled={
                                panVerification.status === "pending" ||
                                panVerification.status === "verified"
                              }
                              style={{
                                padding: "0 16px",
                                height: "22px",
                                background:
                                  panVerification.status === "verified"
                                    ? "#0a7a34"
                                    : "#f36e2a",
                                color: "#fff",
                                border: "none",
                                borderRadius: "4px",
                                cursor:
                                  panVerification.status === "pending" ||
                                    panVerification.status === "verified"
                                    ? "not-allowed"
                                    : "pointer",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {panVerification.status === "pending"
                                ? "Verifying..."
                                : panVerification.status === "verified"
                                  ? "✓ Verified"
                                  : "Verify"}
                            </button>
                          )}
                        </div>

                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            alignItems: "center",
                          }}
                        >
                          <input
                            type={type}
                            style={{ flex: 1 }}
                            value={ngoOtherDetails[key]}
                            maxLength={
                              key === "ngogstRegistrationNo"
                                ? 15
                                : key === "ngoPanCardNo"
                                  ? 10
                                  : key === "ngoDarpanID"
                                    ? 15
                                    : undefined
                            }
                            onChange={(e) => {
                              if (ngoOtherErrors[key])
                                setNgoOtherErrors((prev) => ({
                                  ...prev,
                                  [key]: "",
                                }));
                              setNgoOtherDetails((prev) => ({
                                ...prev,
                                [key]:
                                  verification || key === "ngoDarpanID"
                                    ? e.target.value.toUpperCase()
                                    : e.target.value,
                              }));
                            }}
                          />
                        </div>

                        {ngoOtherErrors[key] && (
                          <p className="error">{ngoOtherErrors[key]}</p>
                        )}

                        {verification?.message && (
                          <p
                            role="status"
                            aria-live="polite"
                            style={{
                              color: messageColor,
                              fontSize: "13px",
                              marginTop: "4px",
                            }}
                          >
                            {verification.message}
                          </p>
                        )}
                      </div>
                    );
                  },
                )}
              </div>
              {/* <div style={{ display: "flex", justifyContent: "end" }}>
                <button
                  type="button"
                  className="btn secondary-btn"
                  onClick={handleUpdateNGOOtherDetails}
                  disabled={isUpdatingNGOOtherDetail}
                  style={{ marginTop: "14px", width: "fit-content" }}
                >
                  {isUpdatingNGOOtherDetail
                    ? "Updating..."
                    : "Update Registration Details"}
                </button>
              </div> */}
              <TabNavigation />
            </div>

            {/* ---------------- TAB: NGO Charges ---------------- */}
            <div
              className={`tabs ${activeTab === "tab-charges" ? "active" : ""}`}
            >
              <h2>NGO Charges</h2>
              <hr />
              {(() => {
                const isLocked =
                  Number(ngoResponse?.data?.IsNGOAgreement) === 1;
                const lockedStyle = isLocked
                  ? {
                    backgroundColor: "#f5f5f5",
                    cursor: "not-allowed",
                    opacity: 0.7,
                  }
                  : undefined;
                return (
                  <div
                    className="form-group-row"
                    style={{
                      display: "flex",
                      gap: "20px",
                      marginTop: "15px",
                    }}
                  >
                    <div className="form-group" style={{ flex: 1 }}>
                      <label>NGO Onboarding Charges</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="e.g. 1000"
                        value={formData.ngoOnBoardingCharges}
                        onChange={(e) =>
                          handleInput("ngoOnBoardingCharges", e.target.value)
                        }
                        disabled
                        style={lockedStyle}
                      />
                    </div>
                    <div className="form-group" style={{ flex: 1 }}>
                      <label>NGO Platform Fee (%)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="e.g. 5"
                        value={formData.ngoPlatformFee}
                        onChange={(e) =>
                          handleInput("ngoPlatformFee", e.target.value)
                        }
                        disabled
                        style={lockedStyle}
                      />
                    </div>
                  </div>
                );
              })()}
              <TabNavigation />
            </div>

            {/* ---------------- TAB: NGO Agreement ---------------- */}
            {showAgreementTab && (
              <div
                className={`tabs ${activeTab === "tab-agreement" ? "active" : ""}`}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "10px",
                    flexWrap: "wrap",
                    gap: "10px",
                  }}
                >
                  <h2 style={{ margin: 0 }}>NGO Agreement</h2>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      flexWrap: "wrap",
                    }}
                  >
                    {Number(ngoResponse?.data?.IsNGOAgreement) === 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadNGOInvoicePdf(
                            "hidden-ngo-onboarding-invoice",
                            formData.ngoName || customerData.ngoName || "NGO",
                          )
                        }
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          background: "#f36e2a",
                          color: "#fff",
                          padding: "7px 16px",
                          borderRadius: "20px",
                          border: "none",
                          fontWeight: "600",
                          fontSize: "13px",
                          cursor: "pointer",
                          boxShadow: "0 2px 6px rgba(243, 110, 42, 0.3)",
                          transition: "all 0.2s ease",
                        }}
                        onMouseOver={(e) =>
                          (e.currentTarget.style.opacity = "0.9")
                        }
                        onMouseOut={(e) =>
                          (e.currentTarget.style.opacity = "1")
                        }
                      >
                        <svg
                          width="15"
                          height="15"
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
                        Download Onboarding Invoice
                      </button>
                    )}

                    {Number(ngoResponse?.data?.IsNGOVerified) === 1 ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          background: "#ecfdf5",
                          color: "#047857",
                          padding: "6px 14px",
                          borderRadius: "20px",
                          fontWeight: "600",
                          fontSize: "13px",
                          border: "1px solid #a7f3d0",
                        }}
                      >
                        <span>✓ Agreement Verified &amp; Signed</span>
                        {ngoResponse?.data?.IsNGOVerifiedDate && (
                          <span style={{ fontSize: "12px", color: "#065f46" }}>
                            (
                            {new Date(
                              ngoResponse.data.IsNGOVerifiedDate,
                            ).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                            )
                          </span>
                        )}
                      </div>
                    ) : (
                      <div
                        style={{
                          background: "#fffbeb",
                          color: "#b45309",
                          padding: "6px 14px",
                          borderRadius: "20px",
                          fontWeight: "600",
                          fontSize: "13px",
                          border: "1px solid #fde68a",
                        }}
                      >
                        ⚠️ Verification Pending
                      </div>
                    )}
                  </div>
                </div>
                <hr />

                {/* Verification card if not yet verified */}
                {Number(ngoResponse?.data?.IsNGOVerified) !== 1 && (
                  <div
                    style={{
                      marginTop: "16px",
                      marginBottom: "16px",
                      padding: "16px 20px",
                      background: "#f8fafc",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "14px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                      }}
                    >
                      <input
                        type="checkbox"
                        id="ngoAgreementConsent"
                        checked={agreementConsent}
                        onChange={(e) => setAgreementConsent(e.target.checked)}
                        style={{
                          marginTop: "4px",
                          width: "18px",
                          height: "18px",
                          cursor: "pointer",
                        }}
                      />
                      <label
                        htmlFor="ngoAgreementConsent"
                        style={{
                          fontSize: "14px",
                          color: "#334155",
                          cursor: "pointer",
                          lineHeight: "1.5",
                        }}
                      >
                        I have read, understood, and accept all the terms and
                        conditions of the{" "}
                        <strong>
                          Master NGO Platform Participation Agreement
                        </strong>{" "}
                        on behalf of{" "}
                        <strong>
                          {formData.ngoName ||
                            customerData.ngoName ||
                            "our organization"}
                        </strong>
                        .
                      </label>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "15px",
                      }}
                    >
                      <button
                        type="button"
                        className="btn secondary-btn"
                        disabled={!agreementConsent || isVerifyingAgreement}
                        onClick={handleVerifyAgreement}
                        style={{
                          background:
                            agreementConsent && !isVerifyingAgreement
                              ? "#16a34a"
                              : "#94a3b8",
                          color: "#fff",
                          border: "none",
                          padding: "10px 24px",
                          borderRadius: "6px",
                          fontWeight: "600",
                          cursor:
                            agreementConsent && !isVerifyingAgreement
                              ? "pointer"
                              : "not-allowed",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        {isVerifyingAgreement
                          ? "Verifying & Generating Agreement..."
                          : "Verify & Sign Agreement"}
                      </button>
                      {agreementProgress && (
                        <span
                          style={{
                            fontSize: "13px",
                            color: "#64748b",
                            fontStyle: "italic",
                          }}
                        >
                          {agreementProgress}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div
                  style={{
                    marginTop: "15px",
                    padding: "16px",
                    border: "1px solid #e5e5e5",
                    borderRadius: "8px",
                    background: "#fff",
                  }}
                >
                  <iframe
                    src={getAgreementPdfUrl(agreementPDF)}
                    title="NGO Agreement"
                    style={{
                      width: "100%",
                      height: "600px",
                      border: "1px solid #ddd",
                      borderRadius: "6px",
                    }}
                  />
                </div>
                <TabNavigation />
              </div>
            )}
            {/* ---------------- TAB: Bank Details ---------------- */}
            <div className={`tabs ${activeTab === "tab-bank" ? "active" : ""}`}>
              <h2>Bank Details (Domestic account only)</h2>
              <hr />
              <div
                className="form-group-row"
                style={{ display: "flex", gap: "20px", marginTop: "15px" }}
              >
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Bank Name*</label>
                  <input
                    type="text"
                    placeholder="e.g. State Bank of India"
                    value={bankData.bankName}
                    onChange={(e) =>
                      handleBankInput("bankName", e.target.value)
                    }
                  />
                  {bankErrors.bankName && (
                    <p className="error">{bankErrors.bankName}</p>
                  )}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Account Holder Name*</label>
                  <input
                    type="text"
                    placeholder="e.g. Helping Hands Foundation"
                    value={bankData.bankAccountHolderName}
                    onChange={(e) =>
                      handleBankInput("bankAccountHolderName", e.target.value)
                    }
                  />
                  {bankErrors.bankAccountHolderName && (
                    <p className="error">{bankErrors.bankAccountHolderName}</p>
                  )}
                </div>
                <div
                  className="form-group"
                  style={{ flex: 1, display: "none" }}
                >
                  <label>Account Holder Mobile*</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    value={bankData.bankAccountHolderMobile}
                    onChange={(e) =>
                      handleBankInput("bankAccountHolderMobile", e.target.value)
                    }
                  />
                  {bankErrors.bankAccountHolderMobile && (
                    <p className="error">
                      {bankErrors.bankAccountHolderMobile}
                    </p>
                  )}
                </div>
              </div>

              <div
                className="form-group-row"
                style={{ display: "flex", gap: "20px", marginTop: "15px" }}
              >
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Account Number*</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={18}
                    placeholder="e.g. 000123456789"
                    value={bankData.bankAccountNumber}
                    onChange={(e) =>
                      handleBankInput("bankAccountNumber", e.target.value)
                    }
                  />
                  {bankErrors.bankAccountNumber && (
                    <p className="error">{bankErrors.bankAccountNumber}</p>
                  )}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>IFSC Code*</label>
                  <input
                    type="text"
                    maxLength={11}
                    placeholder="e.g. SBIN0001234"
                    value={bankData.bankIFSCCode}
                    onChange={(e) =>
                      handleBankInput("bankIFSCCode", e.target.value)
                    }
                  />
                  {bankErrors.bankIFSCCode && (
                    <p className="error">{bankErrors.bankIFSCCode}</p>
                  )}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Branch Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Andheri East Branch"
                    value={bankData.bankBranchName}
                    onChange={(e) =>
                      handleBankInput("bankBranchName", e.target.value)
                    }
                  />
                </div>
              </div>
              <div
                className="form-group-row"
                style={{ display: "flex", gap: "20px", marginTop: "15px" }}
              >
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Cancelled Cheque*</label>
                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                    }}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBankChequeChange}
                      style={{ flex: 1, minWidth: "120px" }}
                    />
                    {bankChequePreview && (
                      <div style={{ flex: "0 0 40px" }}>
                        <a
                          data-fancybox="ngo-cheque"
                          data-type="image"
                          href={bankChequePreview}
                        >
                          <img
                            src={bankChequePreview}
                            alt="Cheque"
                            height={35}
                            style={{
                              borderRadius: "4px",
                              border: "1px solid #ddd",
                              display: "block",
                              cursor: "zoom-in",
                            }}
                          />
                        </a>
                      </div>
                    )}
                  </div>
                  <span className="hint-text">
                    (Image Only*)
                  </span>
                  {bankErrors.bankCheque && (
                    <p className="error">{bankErrors.bankCheque}</p>
                  )}
                </div>
                {!isFrontend && (
                  <div
                    className="form-group-row statusac"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: 1,
                    }}
                  >
                    <input
                      type="checkbox"
                      id="chkBankActiveStatus"
                      checked={bankData.bankActiveStatus === 1}
                      onChange={(e) =>
                        handleBankInput(
                          "bankActiveStatus",
                          e.target.checked ? 1 : 0,
                        )
                      }
                    />
                    <label htmlFor="chkBankActiveStatus">
                      Bank Details Active
                    </label>
                  </div>
                )}
                <div style={{ flex: 1 }}></div>
              </div>

              {Number(bankData.bankActiveStatus) !== 1 && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginTop: "15px",
                    marginBottom: "15px",
                  }}
                >
                  <button
                    type="button"
                    onClick={handleSaveBankDetails}
                    disabled={isSavingBank}
                    style={{
                      padding: "6px 14px",
                      background: "#f36e2a",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                    }}
                  >
                    {isSavingBank ? "Updating..." : "Update Bank Details"}
                  </button>
                </div>
              )}

              <TabNavigation />
            </div>

            {/* ---------------- TAB: Documents ---------------- */}
            <div
              className={`tabs ${activeTab === "tab-documents" ? "active" : ""}`}
            >
              <h2>Documents</h2>
              <hr />

              {false && (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fill, minmax(320px, 1fr))",
                      gap: "16px",
                      marginTop: "15px",
                      marginBottom: "20px",
                    }}
                  >
                    {DOC_FIELD_CONFIG.map(({ key, statusKey, label }) => {
                      const fileName = ngoDocFields[key];
                      const statusValue = Number(ngoDocFields[statusKey]) || 0;
                      const status = NGO_DOC_STATUS[statusValue];
                      const preview = ngoDocPreviews[key];
                      const hasFile = !!fileName;
                      const isDisabled = hasFile && statusValue !== 3;

                      return (
                        <div
                          key={key}
                          style={{
                            border: "1px solid #e5e5e5",
                            borderRadius: "8px",
                            padding: "14px",
                            background: "#fff",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              marginBottom: "8px",
                            }}
                          >
                            <FileIcon />
                            {preview && (
                              <a
                                href={preview}
                                target="_blank"
                                rel="noreferrer"
                                title="View"
                                style={{ color: "#444", display: "flex" }}
                              >
                                <EyeIcon />
                              </a>
                            )}
                          </div>

                          <div
                            style={{
                              fontWeight: 600,
                              fontSize: "14px",
                              color: "#222",
                              marginBottom: "6px",
                            }}
                          >
                            {label}
                          </div>
                          {status && (
                            <span
                              style={{
                                display: "inline-block",
                                marginBottom: "10px",
                                padding: "3px 10px",
                                borderRadius: "4px",
                                fontSize: "12px",
                                fontWeight: 600,
                                color: status.color,
                                background: status.bg,
                              }}
                            >
                              {status.label}
                            </span>
                          )}
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.webp"
                            onChange={(e) =>
                              handleNGODocFileChange(key, statusKey, e)
                            }
                            disabled={isDisabled}
                            style={{
                              width: "100%",
                              marginTop: "6px",
                              opacity: isDisabled ? 0.5 : 1,
                              cursor: isDisabled ? "not-allowed" : "pointer",
                            }}
                          />
                          {isDisabled && (
                            <p
                              style={{
                                fontSize: "11px",
                                color: "#888",
                                marginTop: "6px",
                              }}
                            >
                              File already uploaded. Re-upload is only allowed
                              if this document is Rejected.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "flex-end",
                      marginBottom: "15px",
                    }}
                  >
                    <button
                      type="button"
                      onClick={handleUpdateNGODocuments}
                      disabled={isUpdatingNGODocuments || isUploadingNGODocs}
                      style={{
                        padding: "8px 20px",
                        background: "#f36e2a",
                        color: "#fff",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                      }}
                    >
                      {isUpdatingNGODocuments || isUploadingNGODocs
                        ? "Updating..."
                        : "Update Documents"}
                    </button>
                  </div>
                </>
              )}
              <div>
                <div
                  style={{
                    display: "flex",
                    gap: "20px",
                    alignItems: "center",
                    flexWrap: "wrap",
                    marginTop: "15px",
                    marginBottom: "20px",
                  }}
                >
                  <div className="form-group" style={{ minWidth: "180px" }}>
                    <label
                      style={{
                        fontSize: "12px",
                        textTransform: "uppercase",
                        color: "#777",
                      }}
                    >
                      Legal Structure
                    </label>
                    <select
                      value={newDoc.type}
                      onChange={(e) => {
                        setNewDoc((prev) => ({
                          ...prev,
                          type: e.target.value,
                        }));
                        if (docErrors.type)
                          setDocErrors((prev) => ({ ...prev, type: "" }));
                      }}
                      style={{ width: "100%", height: "38px" }}
                    >
                      {DOCUMENT_TYPE_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    {docErrors.type && (
                      <p className="error">{docErrors.type}</p>
                    )}
                  </div>
                  <div className="form-group" style={{ minWidth: "220px" }}>
                    <label
                      style={{
                        fontSize: "12px",
                        textTransform: "uppercase",
                        color: "#777",
                      }}
                    >
                      Upload Docs
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={handleNewDocFileChange}
                      style={{ width: "100%" }}
                    />
                    {docErrors.file && (
                      <p className="error">{docErrors.file}</p>
                    )}
                  </div>
                  {newDoc.type === "Other" && (
                    <div
                      className="form-group"
                      style={{ minWidth: "220px", flex: 1 }}
                    >
                      <label
                        style={{
                          fontSize: "12px",
                          textTransform: "uppercase",
                          color: "#777",
                        }}
                      >
                        Enter Document Name
                      </label>
                      <input
                        type="text"
                        list="ngo-doc-name-suggestions-add-ngo-frontend"
                        placeholder="Enter Document Name"
                        value={newDoc.name}
                        onChange={(e) => {
                          setNewDoc((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }));
                          if (docErrors.name)
                            setDocErrors((prev) => ({ ...prev, name: "" }));
                        }}
                        style={{
                          width: "100%",
                          height: "38px",
                          padding: "4px 10px",
                        }}
                      />
                      <datalist id="ngo-doc-name-suggestions-add-ngo-frontend">
                        {[
                          ...new Set(
                            ngoDocuments.map((doc) => doc.name).filter(Boolean),
                          ),
                        ].map((name) => (
                          <option key={name} value={name} />
                        ))}
                      </datalist>
                      {docErrors.name && (
                        <p className="error">{docErrors.name}</p>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleUploadDocument}
                    disabled={isUploadingDoc}
                    style={{
                      height: "38px",
                      padding: "0 20px",
                      background: "#101828",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                    }}
                  >
                    {isUploadingDoc ? "Uploading..." : "Upload"}
                  </button>
                </div>

                {ngoDocuments.length === 0 ? (
                  <p style={{ color: "#888", textAlign: "center" }}>
                    No documents uploaded yet.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fill, minmax(280px, 0fr))",
                      gap: "16px",
                      marginBottom: "20px",
                    }}
                  >
                    {ngoDocuments.map((doc) => {
                      const status =
                        DOCUMENT_STATUS[doc.status] || DOCUMENT_STATUS[1];
                      const fileUrl = getDocUrl(doc.file);
                      return (
                        <div
                          key={doc.id}
                          style={{
                            border: "1px solid #e5e5e5",
                            borderRadius: "8px",
                            padding: "14px",
                            position: "relative",
                            background: "#fff",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                            }}
                          >
                            <FileIcon />
                            <div
                              style={{
                                display: "flex",
                                gap: "10px",
                                alignItems: "center",
                              }}
                            >
                              {fileUrl && (
                                <button
                                  type="button"
                                  onClick={() => setDocumentPreviewUrl(fileUrl)}
                                  title="View document"
                                  aria-label="View document"
                                  style={{
                                    background: "none",
                                    border: "none",
                                    padding: 0,
                                    cursor: "pointer",
                                    display: "flex",
                                  }}
                                >
                                  <EyeIcon />
                                </button>
                              )}
                              {(Number(doc.status) === 4 || Number(doc.status) === 5) && (
                                <div
                                  className="doc-kebab-menu"
                                  style={{ position: "relative" }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => toggleStatusMenu(doc)}
                                    title="Options"
                                    style={{
                                      background: "none",
                                      border: "none",
                                      cursor: "pointer",
                                      color: "#444",
                                      display: "flex",
                                      padding: "2px",
                                    }}
                                  >
                                    <KebabIcon />
                                  </button>
                                  {openStatusMenuID === doc.id && (
                                    <div
                                      style={{
                                        position: "absolute",
                                        right: 0,
                                        top: "24px",
                                        background: "#fff",
                                        border: "1px solid #ddd",
                                        borderRadius: "6px",
                                        boxShadow:
                                          "0 4px 12px rgba(0,0,0,0.12)",
                                        padding: "6px",
                                        zIndex: 10,
                                        width: "110px",
                                      }}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenStatusMenuID(null);
                                          handleDeleteDocument(doc);
                                        }}
                                        style={{
                                          width: "100%",
                                          padding: "6px 10px",
                                          background: "#fdd8d6",
                                          color: "#b3261e",
                                          border: "none",
                                          borderRadius: "4px",
                                          cursor: "pointer",
                                          fontSize: "12px",
                                          fontWeight: 600,
                                          textAlign: "center",
                                        }}
                                        title="Delete document"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                          <div style={{ marginTop: "10px", fontWeight: 600 }}>
                            {doc.name || doc.type}
                          </div>
                          <div style={{ marginTop: "10px", fontWeight: 600, fontSize: "13px", color: "#555" }}>
                            {doc.file || doc.type}
                          </div>
                          <div
                            style={{
                              fontSize: "12px",
                              color: "#888",
                              marginTop: "4px",
                            }}
                          >
                            Created On: {formatDocDate(doc.createdOn)} By{" "}
                            {doc.createdBy || "-"}
                          </div>
                          {doc.updatedOn && (
                            <div style={{ fontSize: "12px", color: "#888" }}>
                              Updated On: {formatDocDate(doc.updatedOn)} By{" "}
                              {doc.updatedBy || "-"}
                            </div>
                          )}
                          <span
                            style={{
                              display: "inline-block",
                              marginTop: "10px",
                              padding: "3px 10px",
                              borderRadius: "4px",
                              fontSize: "12px",
                              fontWeight: 600,
                              color: status.color,
                              background: status.bg,
                            }}
                          >
                            {status.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <TabNavigation />
            </div>
            {/* ---------------- TAB: NGO Category ---------------- */}
            <div
              className={`ngo-category tabs ${activeTab === "tab-category" ? "active" : ""}`}
            >
              <h2>NGO Category</h2>
              <hr />
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                  gap: "12px",
                  marginTop: "15px",
                  marginBottom: "20px",
                }}
              >
                {(ngoTypeDropdown?.data || []).map((t) => {
                  const typeID = t.NGOTypeID;
                  const checked = selectedCategories.includes(typeID);
                  return (
                    <label key={typeID}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleCategory(typeID)}
                      />
                      {t.NGOTypeName}
                    </label>
                  );
                })}
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: "15px",
                  marginBottom: "15px",
                }}
              >
                <button
                  type="button"
                  onClick={handleSaveCategories}
                  disabled={isSavingCategories}
                  style={{
                    padding: "6px 14px",
                    background: "#f36e2a",
                    color: "#fff",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                  }}
                >
                  {isSavingCategories ? "Saving..." : "Save Category"}
                </button>
              </div>
              <TabNavigation />
            </div>
            {/* ---------------- TAB: NGO Gallery ---------------- */}
            <div
              className={`tabs ${activeTab === "tab-gallery" ? "active" : ""}`}
            >
              <h2>NGO Gallery</h2>
              <p
                style={{
                  fontSize: "13px",
                  color: "#666",
                  marginTop: "4px",
                  marginBottom: "12px",
                }}
              >
                <strong>Note:</strong> Maximum 10 images allowed. (
                {ngoGalleryResponse?.data?.length || 0}/10 uploaded)
              </p>
              <hr />
              <div
                style={{
                  marginBottom: "20px",
                  padding: "15px",
                  border: "1px solid #e5e5e5",
                  borderRadius: "6px",
                  background: "#fafafa",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    className="form-group"
                    style={{ flex: 2, maxWidth: "400px" }}
                  >
                    <label>Gallery Image{!galleryEditID ? "*" : ""}</label>
                    <input
                      type="file"
                      ref={galleryFileInputRef}
                      accept="image/*"
                      onChange={handleGalleryFileChange}
                      disabled={
                        !galleryEditID &&
                        (ngoGalleryResponse?.data?.length || 0) >= 10
                      }
                      style={{ width: "100%" }}
                    />
                    <span class="hint-text">(Image Size 401 × 244 )</span>
                    {galleryErrors.ngoGalleryImage && (
                      <p className="error">{galleryErrors.ngoGalleryImage}</p>
                    )}
                  </div>
                  {galleryEditID && (
                    <div className="form-group" style={{ flex: "0 0 120px" }}>
                      <label>Display Order</label>
                      <input
                        type="number"
                        min="0"
                        value={galleryDisplayOrder}
                        onChange={(e) => setGalleryDisplayOrder(e.target.value)}
                        style={{
                          width: "100%",
                          height: "38px",
                          padding: "4px 8px",
                        }}
                      />
                    </div>
                  )}

                  {galleryPreview && (
                    <div style={{ flex: "0 0 60px" }}>
                      <img
                        src={galleryPreview}
                        alt="Preview"
                        height={45}
                        style={{
                          borderRadius: "4px",
                          border: "1px solid #ddd",
                          display: "block",
                        }}
                      />
                    </div>
                  )}
                  <div
                    style={{ flex: "0 0 180px", display: "flex", gap: "8px" }}
                  >
                    <button
                      type="button"
                      className="submit-btn"
                      onClick={handleSaveNGOGallery}
                      disabled={
                        isSavingGallery ||
                        isUpdatingGallery ||
                        isUploadingGallery ||
                        (!galleryEditID &&
                          (ngoGalleryResponse?.data?.length || 0) >= 10)
                      }
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        fontSize: "13px",
                        margin: 0,
                        marginTop: "10px",
                      }}
                    >
                      {isSavingGallery ||
                        isUpdatingGallery ||
                        isUploadingGallery
                        ? "Saving..."
                        : galleryEditID
                          ? "Update Item"
                          : "+ Add Item"}
                    </button>
                    {galleryEditID && (
                      <button
                        type="button"
                        onClick={resetGalleryForm}
                        style={{
                          padding: "8px 10px",
                          fontSize: "13px",
                          background: "#eee",
                          border: "none",
                          borderRadius: "4px",
                          cursor: "pointer",
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
              {ngoGalleryResponse?.data?.length > 0 && (
                <table style={{ width: "50%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      {["#", "Preview", "Display Order"].map((h) => (
                        <th
                          key={h}
                          style={{
                            padding: "8px",
                            border: "1px solid #ddd",
                            background: "#f1f1f1",
                            textAlign: "center",
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ngoGalleryResponse.data.map((rawItem, i) => {
                      const item = normalizeGalleryItem(rawItem);
                      return (
                        <tr key={item.id ?? i}>
                          <td style={tdStyle}>{i + 1}</td>
                          <td style={tdStyle}>
                            <a
                              data-fancybox="ngo-gallery"
                              href={`/uploads/onlineImages/NGOImages/${item.image}`}
                            >
                              <img
                                src={`/uploads/onlineImages/NGOImages/${item.image}`}
                                alt="gallery"
                                width={60}
                                height={45}
                                style={{
                                  borderRadius: "4px",
                                  objectFit: "cover",
                                }}
                                onError={(e) => {
                                  e.target.src = "";
                                }}
                              />
                            </a>
                          </td>
                          <td style={tdStyle}>{item.displayOrder ?? "-"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
              <TabNavigation />
            </div>
            {/* ---------------- TAB: NGO Other Data ---------------- */}
            <div
              className={`tabs ${activeTab === "tab-other" ? "active" : ""}`}
            >
              <h2>NGO Other Data</h2>
              <p
                style={{
                  fontSize: "13px",
                  color: "#666",
                  marginTop: "4px",
                  marginBottom: "12px",
                }}
              >
                <strong>Note:</strong> Maximum 10 items allowed. (
                {ngoTestimonialResponse?.data?.length || 0}/10 added)
              </p>
              <hr />

              <div
                className="form-group-row"
                style={{
                  display: "flex",
                  gap: "20px",
                  marginTop: "15px",
                  justifyContent: "left",
                  alignItems: "center",
                }}
              >
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Type*</label>
                  <select
                    value={testimonialForm.ngoTestimonialType || "Testimonials"}
                    onChange={(e) =>
                      handleTestimonialInput(
                        "ngoTestimonialType",
                        e.target.value || "Testimonials",
                      )
                    }
                  >
                    {NGO_TESTIMONIAL_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {testimonialErrors.ngoTestimonialType && (
                    <p className="error">
                      {testimonialErrors.ngoTestimonialType}
                    </p>
                  )}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Name*</label>
                  <input
                    type="text"
                    placeholder="e.g. Rajesh Kumar"
                    value={testimonialForm.ngoTestimonialName}
                    onChange={(e) =>
                      handleTestimonialInput(
                        "ngoTestimonialName",
                        e.target.value,
                      )
                    }
                  />
                  {testimonialErrors.ngoTestimonialName && (
                    <p className="error">
                      {testimonialErrors.ngoTestimonialName}
                    </p>
                  )}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>City</label>
                  <input
                    type="text"
                    placeholder="e.g. Mumbai"
                    value={testimonialForm.ngoTestimonialCityName}
                    onChange={(e) =>
                      handleTestimonialInput(
                        "ngoTestimonialCityName",
                        e.target.value,
                      )
                    }
                  />
                </div>
                <div
                  className="form-group"
                  style={{ flex: 2, maxWidth: "400px" }}
                >
                  <label>Image</label>
                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      <input
                        type="file"
                        ref={testimonialFileInputRef}
                        accept="image/*"
                        onChange={handleTestimonialImageChange}
                        style={{ flex: 1 }}
                      />
                      <span class="hint-text">(Image Size 70 × 70)</span>
                    </div>
                    {testimonialImagePreview && (
                      <img
                        src={testimonialImagePreview}
                        alt="Preview"
                        height={40}
                        style={{
                          borderRadius: "4px",
                          border: "1px solid #ddd",
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>

              <div
                className="form-group-row"
                style={{ display: "flex", gap: "20px", marginTop: "15px" }}
              >
                <div className="form-group" style={{ flex: 2 }}>
                  <label>Description</label>
                  <input
                    type="text"
                    placeholder="e.g. Great experience donating through this NGO"
                    value={testimonialForm.ngoTestimonialDescription}
                    onChange={(e) =>
                      handleTestimonialInput(
                        "ngoTestimonialDescription",
                        e.target.value,
                      )
                    }
                  />
                </div>
                <div className="form-group displayorder" style={{ flex: 1 }}>
                  <label>Display Order</label>
                  <input
                    type="number"
                    min="0"
                    value={testimonialForm.displayOrder}
                    onChange={(e) =>
                      handleTestimonialInput("displayOrder", e.target.value)
                    }
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: "15px",
                  marginBottom: "20px",
                  gap: "8px",
                }}
              >
                <button
                  type="button"
                  onClick={handleSaveTestimonial}
                  disabled={
                    isSavingTestimonialForm ||
                    (!testimonialEditID &&
                      (ngoTestimonialResponse?.data?.length || 0) >= 10)
                  }
                  style={{
                    padding: "8px 16px",
                    background: testimonialEditID ? "#f36e2a" : "#f36e2a",
                    color: "#fff",
                    border: "none",
                    borderRadius: "4px",
                    cursor:
                      !testimonialEditID &&
                        (ngoTestimonialResponse?.data?.length || 0) >= 10
                        ? "not-allowed"
                        : "pointer",
                    opacity:
                      !testimonialEditID &&
                        (ngoTestimonialResponse?.data?.length || 0) >= 10
                        ? 0.5
                        : 1,
                  }}
                >
                  {isSavingTestimonialForm
                    ? "Saving..."
                    : testimonialEditID
                      ? "Update Item"
                      : "+ Add Item"}
                </button>
                {testimonialEditID && (
                  <button
                    type="button"
                    onClick={resetTestimonialForm}
                    style={{
                      padding: "8px 16px",
                      background: "#eee",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>

              {ngoTestimonialResponse?.data?.length > 0 && (
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      {[
                        "#",
                        "Type",
                        "Name",
                        "City",
                        "Description",
                        "Display Order",
                        "Image",
                      ].map((h) => (
                        <th key={h} style={thStyle}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ngoTestimonialResponse.data.map((rawItem, i) => {
                      const t = normalizeTestimonialItem(rawItem);
                      return (
                        <tr key={t.id ?? i}>
                          <td style={tdStyle}>{i + 1}</td>
                          <td style={tdStyle}>{t.type}</td>
                          <td style={tdStyle}>{t.name}</td>
                          <td style={tdStyle}>{t.city}</td>
                          <td style={tdStyle}>{t.description}</td>
                          <td style={tdStyle}>{t.displayOrder}</td>
                          <td style={tdStyle}>
                            {t.image && (
                              <img
                                src={getTestimonialImageUrl(t.image)}
                                alt="testimonial"
                                width={50}
                                height={40}
                                style={{
                                  borderRadius: "4px",
                                  objectFit: "cover",
                                }}
                                onError={(e) => {
                                  e.target.src = "";
                                }}
                              />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
              <TabNavigation />
            </div>
            <div
              className={`tabs ${activeTab === "tab-feedback" ? "active" : ""}`}
            >
              <h2>NGO Feedback</h2>
              <hr />
              <div className="form-group" style={{ margin: "15px 0 20px" }}>
                <label htmlFor="ngoFeedback">NGO Feedback</label>
                <textarea
                  id="ngoFeedback"
                  rows={6}
                  placeholder="Enter NGO feedback"
                  value={formData.ngoFeedback}
                  onChange={(e) => handleInput("ngoFeedback", e.target.value)}
                  style={{ width: "100%", resize: "vertical" }}
                />
              </div>
              <TabNavigation />
            </div>
          </div>
        </div>
      </div>
      {documentPreviewUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Document preview"
          onClick={() => setDocumentPreviewUrl("")}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            background: "rgba(0, 0, 0, 0.65)",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(100%, 1000px)",
              height: "min(85vh, 760px)",
              background: "#fff",
              borderRadius: "6px",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                padding: "8px",
              }}
            >
              <button
                type="button"
                onClick={() => setDocumentPreviewUrl("")}
                aria-label="Close document preview"
                style={{
                  border: 0,
                  background: "none",
                  fontSize: "24px",
                  cursor: "pointer",
                }}
              >
                &times;
              </button>
            </div>
            <iframe
              src={documentPreviewUrl}
              title="NGO document preview"
              style={{ width: "100%", flex: 1, border: 0 }}
            />
          </div>
        </div>
      )}

      {isVerifyingAgreement && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0, 0, 0, 0.6)",
            zIndex: 999999,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            color: "#ffffff",
          }}
        >
          <div
            style={{
              width: "50px",
              height: "50px",
              border: "5px solid rgba(255, 255, 255, 0.3)",
              borderTopColor: "#f36e2a",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              marginBottom: "16px",
            }}
          />
          <style>{`
            @keyframes spin {
              to { transform: rotate(360deg); }
            }
          `}</style>
          <p
            style={{
              fontSize: "18px",
              fontWeight: "600",
              margin: "0 0 8px 0",
            }}
          >
            Verifying &amp; Signing Agreement...
          </p>
          <p style={{ fontSize: "14px", opacity: 0.85, margin: 0 }}>
            {agreementProgress ||
              "Please wait while your document is being signed and generated."}
          </p>
        </div>
      )}
      <NGOInvoiceHiddenTemplate
        elementId="hidden-ngo-onboarding-invoice"
        ngoData={{
          ...formData,
          ...ngoResponse?.data,
          ngoID,
        }}
        customerData={{
          ...customerData,
          ...customerResponse?.data,
        }}
      />
    </main>
  );
}
