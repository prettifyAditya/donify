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
import NGOAgreementDocument from "@/app/(admin)/donify-admin/agreement/page";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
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
import { useEmailSender } from "@/utils/email";

const TAB_LIST = [
  { id: "tab-main", label: "NGO Details" },
  { id: "tab-registration", label: "NGO Registration Details" },
  { id: "tab-charges", label: "NGO Charges" },
  { id: "tab-agreement", label: "NGO Agreement" },
  { id: "tab-bank", label: "Bank Details" },
  { id: "tab-documents", label: "Documents" },
  { id: "tab-category", label: "NGO Category" },
  { id: "tab-gallery", label: "NGO Gallery" },
  { id: "tab-other", label: "NGO Other Data" },
  { id: "tab-feedback", label: "NGO Feedback" },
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
  //NITI: "Enter a valid NITI No (e.g. MH/2015/0123456).",
  IFSC: "Enter a valid IFSC code (e.g. SBIN0001234).",
  ACCOUNT_NUMBER: "Enter a valid bank account number.",
};
const EXTRA_REGEX = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  GST: /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}Z[A-Z\d]{1}$/,
  NAME: /^[A-Za-z][A-Za-z\s.'-]{1,}$/,
  DARPAN: /^[A-Z]{2}\/\d{4}\/\d{7}$/,
};
const MIN_AGE_YEARS = 18;
const MAX_AGE_YEARS = 120;

const isFlagOn = (value) => value === 1 || value === "1" || value === true;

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
  // if (!dobString) {
  //   return "Customer Date of Birth is required.";
  // }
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
  "tab-agreement",
  "tab-bank",
  "tab-documents",
  "tab-category",
  "tab-gallery",
  "tab-other",
];

const LEGAL_STRUCTURE_OPTIONS = ["Trust", "Society", "Section 8 Company"];

const YES_NO_OPTIONS = [
  { value: "1", label: "Yes" },
  { value: "0", label: "No" },
];
const tdStyle = { padding: "6px", border: "1px solid #ddd" };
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

// Pending-1, Approved-2, Review-3, Wrong Uploaded-4, Reject-5
const DOCUMENT_STATUS = {
  1: { label: "Pending", color: "#8a6d00", bg: "#fff3c4" },
  2: { label: "Approved", color: "#0a7a34", bg: "#d7f5df" },
  3: { label: "Review", color: "#0a5fc2", bg: "#dbeeff" },
  4: { label: "Wrong Uploaded", color: "#a15c00", bg: "#ffe6c2" },
  5: { label: "Reject", color: "#b3261e", bg: "#fdd8d6" },
};
const STATUS_OPTIONS = [1, 2, 3, 4, 5];

// Uploaded-1, Under Review-2, Reject-3, Wrong Upload-4, Approved-5
const NGO_DOC_STATUS = {
  1: { label: "Uploaded", color: "#0a5fc2", bg: "#dbeeff" },
  2: { label: "Under Review", color: "#8a6d00", bg: "#fff3c4" },
  3: { label: "Reject", color: "#b3261e", bg: "#fdd8d6" },
  4: { label: "Wrong Upload", color: "#a15c00", bg: "#ffe6c2" },
  5: { label: "Approved", color: "#0a7a34", bg: "#d7f5df" },
};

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

// NGO Agreement PDFs live under this folder — update if the backend stores them elsewhere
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

export default function AddUpdNGO({ ngoIDProp, typeProp } = {}) {
  const router = useRouter();
  const { sendEmail } = useEmailSender();
  const searchParams = useSearchParams();
  const ngoID = ngoIDProp || searchParams.get("ID");
  const type = typeProp || searchParams.get("type");
  const isFrontend = type === "frontend";
  const adminUserName =
    useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";
  const todayISO = new Date().toISOString().split("T")[0];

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

  const { data: customerResponse, isSuccess: isCustomerSuccess } =
    useGetCustomerByIDQuery(ngoResponse?.data?.CustomerID, {
      skip: !ngoResponse?.data?.CustomerID,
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
  const [updateNGOStatus, { isLoading: isUpdatingNGOStatus }] =
    useUpdateNGOStatusMutation();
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
  const [saveNewCustomerPushNotification] =
    useSaveNewCustomerPushNotificationMutation();

  const sendCustomerPushNotification = async (title, message, pageRoute) => {
    const custId = parseInt(
      customerData?.customerID ||
      customerData?.CustomerID ||
      ngoResponse?.data?.CustomerID ||
      customerResponse?.data?.CustomerID ||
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

  const notifyUserOfSectionUpdate = async (
    sectionName,
    actionDetails = "Updated",
    status = "",
  ) => {
    const ngoEmail =
      customerResponse?.data?.CustomerEmailID ||
      customerData.customerEmailID ||
      formData.ngoEmailID ||
      ngoResponse?.data?.NGOEmailID ||
      ngoResponse?.data?.EmailID ||
      "";

    const currentNgoName =
      formData.ngoName ||
      customerData.ngoName ||
      ngoResponse?.data?.NGOName ||
      customerResponse?.data?.CustomerName ||
      "NGO Partner";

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
    // 1. Send push notification
    try {
      await sendCustomerPushNotification(
        `${sectionName} Updated`,
        `Your NGO's ${sectionName} has been updated: ${actionDetails}.`,
      );
    } catch (pushErr) {
      console.error(
        `Failed to send push notification for ${sectionName}:`,
        pushErr,
      );
    }

    // 2. Send notification email
    if (!ngoEmail) return;

    try {
      await sendEmail("ngo_user_section_updated", ngoEmail, {
        NGOName: currentNgoName,
        CustomerName:
          customerData.customerName ||
          customerResponse?.data?.CustomerName ||
          "",
        NGOID: ngoID || "-",
        SectionName: sectionName,
        ActionDetails: actionDetails,
        Status: status,
        UpdatedOn: updatedOn,
      });
    } catch (err) {
      console.error(
        `Failed to send user notification email for ${sectionName}:`,
        err,
      );
    }
  };

  // ── NGO Agreement tab state ──────────────────────────────────────────────
  const [agreementData, setAgreementData] = useState({
    IsNGOAgreement: 0,
    IsNGOShow: 0,
    IsNGOVerified: null,
    IsNGOVerifiedDate: null,
    NGOAgreementPDF: null,
  });
  const [isGeneratingAgreement, setIsGeneratingAgreement] = useState(false);
  const [agreementProgress, setAgreementProgress] = useState("");

  useEffect(() => {
    if (isSuccess && ngoResponse?.data) {
      const d = ngoResponse.data;
      setAgreementData({
        IsNGOAgreement: d.IsNGOAgreement ?? 0,
        IsNGOShow: d.IsNGOShow ?? 0,
        IsNGOVerified: d.IsNGOVerified ?? null,
        IsNGOVerifiedDate: d.IsNGOVerifiedDate || null,
        NGOAgreementPDF: d.NGOAgreementPDF || null,
      });
    }
  }, [isSuccess, ngoResponse]);

  const handleGenerateAgreement = async (overrideAgreementActive) => {
    if (!ngoID) {
      toast.error("Please save the NGO details first.");
      return;
    }
    const onboardingCharges = parseFloat(formData.ngoOnBoardingCharges) || 0;
    const platformFee = parseFloat(formData.ngoPlatformFee) || 0;
    if (onboardingCharges <= 0 || platformFee <= 0) {
      toast.error(
        "NGO Onboarding Charges and NGO Platform Fee must be greater than 0 before generating the agreement.",
      );
      return;
    }

    const formatRegistrationWithValidity = (registrationNumber, validity) =>
      [registrationNumber, validity ? `Valid until ${validity}` : ""]
        .filter(Boolean)
        .join(" | ");

    let latestNgo = ngoResponse?.data;
    try {
      const refreshed = await refetchNGO();
      latestNgo = refreshed?.data?.data || latestNgo;
    } catch {
      // Keep in-memory NGO data if refetch fails; verified flag still read below.
    }

    const isAgreementActiveVal =
      overrideAgreementActive !== undefined
        ? overrideAgreementActive
        : isFlagOn(latestNgo?.IsNGOAgreement) ||
          isFlagOn(agreementData.IsNGOAgreement)
          ? 1
          : 0;

    const isNGOVerifiedVal =
      isFlagOn(latestNgo?.IsNGOVerified) ||
        isFlagOn(agreementData.IsNGOVerified)
        ? 1
        : 0;

    const verifiedDateTime =
      latestNgo?.IsNGOVerifiedDate || agreementData.IsNGOVerifiedDate || "";

    const agreementPdfValues = {
      ngo: {
        name: formData.ngoName || customerData.ngoName || "",
        address: formData.ngoFullAddress || "",
        legalStructure:
          formData.ngoLegalStructure || latestNgo?.NGOLegalStructure || "",
        registrationDate:
          formData.NGODateOfRegistratation ||
          (latestNgo?.NGODateOfRegistratation || "").split("T")[0] ||
          "",
        registrationAuthority:
          formData.ngoAuthorityOfRegistration ||
          latestNgo?.NGOAuthorityOfRegistration ||
          "",
        registrationNumber: formData.ngoRegistrationID || "",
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
        noticeAddress: formData.ngoFullAddress || "",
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
      isNGOVerified: isNGOVerifiedVal,
      isNGOAgreement: isAgreementActiveVal,
      verifiedDateTime,
      verifiedDate: verifiedDateTime,
      approvedDateTime:
        isAgreementActiveVal === 1 ? new Date().toISOString() : "",
    };

    setIsGeneratingAgreement(true);
    setAgreementProgress("Preparing document...");
    // Off-screen iframe must be a real page size. Width 0 fires the agreement
    // CSS zoom: 0.75 media query, and html2canvas then paints overlapping text.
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

    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      iframe.remove();
      setIsGeneratingAgreement(false);
      toast.error("Unable to open hidden export iframe.");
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
      if (!pageElements.length) {
        toast.error("Agreement content not found.");
        return;
      }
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
      const pdfFileName = `${slug}-agreement-${Date.now()}.pdf`;
      const pdfFile = new File([pdfBlob], pdfFileName, {
        type: "application/pdf",
      });

      const downloadUrl = URL.createObjectURL(pdfBlob);
      const downloadLink = document.createElement("a");
      downloadLink.href = downloadUrl;
      downloadLink.download = pdfFileName;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);

      setAgreementProgress("Uploading PDF...");
      const uploadData = new FormData();
      uploadData.append("file", pdfFile);
      uploadData.append("folder", "uploads/onlineImages/NGOImages");
      uploadData.append("fileName", pdfFile.name);
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: uploadData,
      });
      const uploadResult = await uploadRes.json();
      if (!uploadResult.success) {
        toast.error("Agreement PDF upload failed.");
        return;
      }
      const finalFileName = uploadResult.fileName;

      const res = await updateNGOStatus({
        whereIDData: `NGOID=${ngoID}`,
        whereActiveStatus: ` NGOAgreementPDF='${finalFileName}'`,
        updatedBy: adminUserName,
      }).unwrap();

      if (res.success !== false) {
        toast.success("NGO Agreement generated successfully.");
        setAgreementData((prev) => ({
          ...prev,
          IsNGOAgreement: isAgreementActiveVal === 1 ? 1 : prev.IsNGOAgreement,
          IsNGOVerified: isNGOVerifiedVal === 1 ? 1 : prev.IsNGOVerified,
          IsNGOVerifiedDate: verifiedDateTime || prev.IsNGOVerifiedDate,
          NGOAgreementPDF: finalFileName,
        }));
        refetchNGO();
      } else {
        toast.error(res.message || "Failed to save NGO Agreement.");
      }
    } catch (err) {
      console.error(err);
      toast.error(
        err?.data?.message ||
        "Something went wrong while generating the agreement.",
      );
    } finally {
      root.unmount();
      iframe.remove();
      setIsGeneratingAgreement(false);
      setAgreementProgress("");
    }
  };

  // Toggling one of the flags in the checklist patches the same endpoint.
  const handleToggleAgreementFlag = async (field, checked) => {
    const nextValue = checked ? 1 : 0;
    setAgreementData((prev) => ({ ...prev, [field]: nextValue }));
    try {
      const res = await updateNGOStatus({
        whereIDData: `NGOID=${ngoID}`,
        whereActiveStatus: `${field}=${nextValue}`,
        updatedBy: adminUserName,
      }).unwrap();
      if (res.success === false) {
        toast.error(res.message || `Failed to update ${field}.`);
        setAgreementData((prev) => ({ ...prev, [field]: checked ? 0 : 1 })); // revert
      } else {
        toast.success(res.message || "Updated successfully.");
        refetchNGO();

        // When NGO Agreement is activated, regenerate the PDF with both
        // "Approved by Donify Foundation Trust" and the NGO "Executed by" signature.
        if (field === "IsNGOAgreement" && nextValue === 1) {
          await handleGenerateAgreement(1);
          sendCustomerPushNotification(
            "NGO Agreement Active",
            `Your NGO agreement is now active and approved by Donify Foundation Trust.`,
          );
        }

        if (field === "IsNGOVerified" && nextValue === 1) {
          sendCustomerPushNotification(
            "NGO Agreement Verified",
            `Your NGO partnership agreement has been verified successfully.`,
          );
        }

        // When Show NGO (Publicly Listed) is enabled, notify the NGO user
        if (field === "IsNGOShow" && nextValue === 1) {
          const ngoEmail =
            customerResponse?.data?.CustomerEmailID ||
            formData.ngoEmailID ||
            customerData.customerEmailID ||
            ngoResponse?.data?.NGOEmailID;
          const ngoName =
            formData.ngoName ||
            customerData.ngoName ||
            ngoResponse?.data?.NGOName ||
            customerResponse?.data?.CustomerName;

          sendCustomerPushNotification(
            "NGO Listed Publicly",
            `Your NGO (${ngoName || "Partner"}) is now live and listed publicly on Donify!`,
          );

          if (ngoEmail) {
            try {
              await sendEmail("ngo_publicly_listed", ngoEmail, {
                NGOName: ngoName,
                NGOID: ngoID,
                CustomerName:
                  customerData.customerName ||
                  customerResponse?.data?.CustomerName ||
                  ngoName,
              });
            } catch (emailErr) {
              console.error("Failed to send NGO listed email:", emailErr);
            }
          }
        }
      }
    } catch (err) {
      toast.error(err?.data?.message || `Failed to update ${field}.`);
      setAgreementData((prev) => ({ ...prev, [field]: checked ? 0 : 1 })); // revert
    }
  };

  // "Remove" the agreement entirely — clears the PDF + all three flags so the
  // Generate button reappears.
  const handleRemoveAgreement = async () => {
    if (
      !window.confirm(
        "Remove the NGO Agreement? This will clear the generated PDF and reset its status.",
      )
    )
      return;
    try {
      const res = await updateNGOStatus({
        whereIDData: `NGOID=${ngoID}`,
        whereActiveStatus: `IsNGOAgreement=0, IsNGOShow=0, IsNGOVerified=NULL, NGOAgreementPDF=NULL`,
        updatedBy: adminUserName,
      }).unwrap();
      if (res.success !== false) {
        toast.success(res.message || "NGO Agreement removed.");
        setAgreementData({
          IsNGOAgreement: 0,
          IsNGOShow: 0,
          IsNGOVerified: null,
          NGOAgreementPDF: null,
        });
        refetchNGO();
      } else {
        toast.error(res.message || "Failed to remove NGO Agreement.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to remove NGO Agreement.");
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
    displayOrder: 0,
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
  const [ngoDocFiles, setNgoDocFiles] = useState({});
  const [ngoDocPreviews, setNgoDocPreviews] = useState({});
  const [isUploadingNGODocs, setIsUploadingNGODocs] = useState(false);
  const [openDocMenuKey, setOpenDocMenuKey] = useState(null);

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
    activeStatus: 1,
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

  useEffect(() => {
    if (!isFrontend && isAuthCheckSuccess && !checkData?.loggedIn)
      router.push("/donify-admin/login");
  }, [isFrontend, isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (!isFrontend && isPermissionsReady && !pagePermission.isLoading) {
      const requiredPermission = ngoID
        ? pagePermission.CanWrite
        : pagePermission.CanAdd;
      if (requiredPermission !== 1) {
        toast.error(
          `You do not have permission to ${ngoID ? "update" : "add"} records.`,
        );
        router.push("/donify-admin/dashboard");
      }
    }
  }, [isFrontend, isPermissionsReady, pagePermission, ngoID, router]);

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
        ngoDarpanID: d.NGODarpanID || d.ngoDarpanID || "",
        isNGODarpanID:
          d.IsNGODarpanID === null || d.IsNGODarpanID === undefined
            ? d.isNGODarpanID === null || d.isNGODarpanID === undefined
              ? ""
              : String(Number(isFlagOn(d.isNGODarpanID)))
            : String(Number(isFlagOn(d.IsNGODarpanID))),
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
      });
      setNgoDocPreviews({
        ngoTrustDeed: getDocUrl(d.NGOTrustDeed),
        ngoMemorandum: getDocUrl(d.NGOMemorandum),
        ngoByeLaws: getDocUrl(d.NGOByeLaws),
        ngoCertificateOfRegistration: getDocUrl(d.NGOCertificateOfRegistration),
      });
    }
  }, [isSuccess, ngoResponse]);

  useEffect(() => {
    if (isCustomerSuccess && customerResponse?.data) {
      const c = customerResponse.data;
      setCustomerData({
        customerName: c.CustomerName || "",
        customerMobileNo: c.CustomerMobileNo || "",
        customerDesignation:
          c.CustomerDesignation || c.customerDesignation || "",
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

  // ---- Documents tab: fetch existing docs once we have an NGOID ----
  const docValidationRules = {
    type: { required: true, requiredMessage: "Please select a document type." },
    file: {
      required: true,
      requiredMessage: "Please choose a file to upload.",
    },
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
            activeStatus: d.ActiveStatus ?? d.activeStatus ?? 0,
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
  };

  const handleGalleryFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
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
          notifyUserOfSectionUpdate("NGO Gallery", "Gallery image updated");
        } else {
          toast.error(res.message || "Update failed.");
        }
      } else {
        const payload = {
          ngoid: parseInt(ngoID),
          ngoGalleryImage: imageFileName,
          displayOrder: parseInt(galleryDisplayOrder) || 0, // NEW: send on add too
          updatedBy: adminUserName,
        };
        const res = await saveNGOGallery(payload).unwrap();
        if (res.success !== false) {
          toast.success(res.message || "Gallery item added.");
          resetGalleryForm();
          refetchNGOGallery();
          notifyUserOfSectionUpdate("NGO Gallery", "New gallery image added");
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
        notifyUserOfSectionUpdate(
          "NGO Gallery",
          `Gallery image status changed to ${nextStatusLabel}`,
          nextStatusLabel,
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
      notifyUserOfSectionUpdate("NGO Gallery", "Gallery image deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete gallery item.");
    }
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

  const handleNGODocStatusChange = (statusKey, value) => {
    setNgoDocFields((prev) => ({
      ...prev,
      [statusKey]: parseInt(value, 10) || 0,
    }));
  };
  const validateNGORegistration = () => {
    const d = ngoOtherDetails;
    const errors = {};

    // PAN Number - Mandatory
    // const pan = String(d.ngoPanCardNo || "").trim().toUpperCase();
    // if (!pan) errors.ngoPanCardNo = "PAN Number is required.";
    // else if (!REGEX.PAN.test(pan)) errors.ngoPanCardNo = REGEX_MESSAGES.PAN;

    // 332/12A, 354/80G, FCRA: Registration No. and Validity must go together
    const pairs = [
      [
        "ngO332Or12ARegistrationNo",
        "ngO332Or12ARegistrationNoValidity",
        "332/12A",
      ],
      [
        "ngO354Or80GRegistrationNo",
        "ngO354Or80GRegistrationNoValidity",
        "354/80G",
      ],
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

    // GST - optional, format check only if filled
    const gst = String(d.ngogstRegistrationNo || "")
      .trim()
      .toUpperCase();
    if (gst && !EXTRA_REGEX.GST.test(gst)) {
      errors.ngogstRegistrationNo = "Enter a valid 15-character GST number.";
    }

    // Darpan ID - Mandatory
    const darpan = String(d.ngoDarpanID || "")
      .trim()
      .toUpperCase();
    if (!darpan) errors.ngoDarpanID = "Darpan ID is required.";
    else if (!EXTRA_REGEX.DARPAN.test(darpan))
      errors.ngoDarpanID = "Enter a valid Darpan ID (e.g. MH/2015/0123456).";

    return errors;
  };

  // Shared by the "Update Registration Details" button and by Submit
  const saveNGORegistrationDetails = async (
    targetNgoID,
    { silent = false } = {},
  ) => {
    if (!targetNgoID) return false;
    try {
      const { ngoPanCardNo, ...otherRegistrationDetails } = ngoOtherDetails;
      const res = await updateNGOOtherDetail({
        ngoid: parseInt(targetNgoID),
        ...otherRegistrationDetails,
        NGOPanCardNo: String(ngoPanCardNo || "")
          .trim()
          .toUpperCase(),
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
        refetchNGO();
        notifyUserOfSectionUpdate(
          "Registration Details",
          "12A / 80G / FCRA / CSR-1 / GST registration details updated",
        );
      }
      return true;
    } catch (err) {
      toast.error(
        err?.data?.message || "Failed to update registration details.",
      );
      return false;
    }
  };

  const handleUpdateNGOOtherDetails = async () => {
    // 1. NGO must already exist
    if (!ngoID) {
      toast.error(
        "Please submit the NGO details first, then update registration details.",
      );
      return;
    }

    // 2. Validate only the registration fields (PAN, Darpan, 12A, 80G, FCRA, GST)
    const regErrors = validateNGORegistration();
    if (Object.keys(regErrors).length > 0) {
      setNgoOtherErrors(regErrors);
      toast.error("Please fix the registration detail errors.");
      return;
    }
    setNgoOtherErrors({});

    // 3. Save
    await saveNGORegistrationDetails(ngoID);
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
        refetchNGO();
        notifyUserOfSectionUpdate(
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
        notifyUserOfSectionUpdate(
          "Bank Details",
          `Bank details updated: ${bankData.bankName} (A/C: ${bankData.bankAccountNumber ? bankData.bankAccountNumber.slice(-4).padStart(bankData.bankAccountNumber.length, "*") : "Updated"})`,
          bankData.bankActiveStatus == 1 ? "Active / Approved" : "Pending",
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
    const newFile = new File(
      [file],
      `${slug}-testimonial-${Date.now()}.${ext}`,
      { type: file.type },
    );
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
        notifyUserOfSectionUpdate(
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
        notifyUserOfSectionUpdate(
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
      notifyUserOfSectionUpdate(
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
      notifyUserOfSectionUpdate(
        "NGO Other Data / Testimonials",
        `Testimonial "${t.name}" status changed to ${nextStatus === 1 ? "Active" : "Inactive"}`,
        nextStatus === 1 ? "Active" : "Inactive",
      );
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update status.");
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
        notifyUserOfSectionUpdate(
          "NGO Categories",
          `${selectedCategories.length} categor(ies) saved`,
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
        notifyUserOfSectionUpdate(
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
      notifyUserOfSectionUpdate(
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
        whereActiveStatus: `CustomerDocumentStatus=${pendingStatus}, UpdatedBy='${adminUserName}'`,
        updatedBy: adminUserName,
      }).unwrap();
      if (res.success !== false) {
        toast.success(res.message || "Status updated");
        setOpenStatusMenuID(null);
        triggerGetNGODocuments(ngoID);
        notifyUserOfSectionUpdate(
          "Documents",
          `Document "${doc.name || doc.type}" status updated to ${NGO_DOC_STATUS[pendingStatus]?.label || pendingStatus}`,
          NGO_DOC_STATUS[pendingStatus]?.label || pendingStatus,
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
    ngoName: {
      required: true,
      requiredMessage: "NGO Name is required.",
      regex: /^.{3,}$/,
      regexMessage: "NGO Name must be at least 3 characters.",
    },
    ngoNameURL: { required: true, requiredMessage: "NGO URL is required." },
    ngoFullAddress: {
      required: true,
      requiredMessage: "Registered Address is required.",
    },
    locationPinCode: {
      required: true,
      requiredMessage: "Please enter a PIN Code.",
      regex: /^\d{6}$/,
      regexMessage: "Please enter a valid 6-digit PIN Code.",
    },
    stateID: { required: true, requiredMessage: "Please select a State." },
    cityID: { required: true, requiredMessage: "Please select a City." },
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
    ngoRegistrationID: {
      required: true,
      requiredMessage: "Registration Number is required.",
    },
    // ngoTagline: { required: true, requiredMessage: "NGO Tagline is required." },
    ngoLogo: { required: !ngoID, requiredMessage: "Logo is required." },
  };

  const customerValidationRules = {
    customerName: {
      required: true,
      requiredMessage: "Full Name is required.",
    },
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
    ngoName: {
      required: true,
      requiredMessage: "NGO Name (Customer) is required.",
    },
    // nitiNo removed: there is no input for it in the form, so it always blocked submit
  };

  const handleSubmit = async () => {
    // 1. Collect ALL field errors first
    const resolvedCustomerData = {
      ...customerData,
      ngoName: formData.ngoName.trim(),
    };
    const customerDOB = resolvedCustomerData.customerDOB || "";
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
    if (
      formData.NGODateOfRegistratation &&
      formData.NGODateOfRegistratation > todayISO
    ) {
      formatErrors.NGODateOfRegistratation =
        "Date of Registration cannot be in the future.";
    }

    // const regErrors = validateNGORegistration();
    // const allFormErrors = { ...customerErrors, ...ngoErrors, ...formatErrors };

    // if (
    //   Object.keys(allFormErrors).length > 0 ||
    //   Object.keys(regErrors).length > 0
    // ) {
    //   setFormErrors(allFormErrors);
    //   setNgoOtherErrors(regErrors);
    //   toast.error("Please fill all required fields correctly.");
    //   setActiveTab("tab-main");
    //   return;
    // }
    // setFormErrors({});
    // setNgoOtherErrors({});

    const allFormErrors = { ...customerErrors, ...ngoErrors, ...formatErrors };

    if (Object.keys(allFormErrors).length > 0) {
      setFormErrors(allFormErrors);
      toast.error("Please fill all required fields correctly.");
      setActiveTab("tab-main");
      return;
    }
    setFormErrors({});

    // 2. Consent
    if (!promotionalConsent) {
      toast.error(
        "Please accept the NGO promotional materials consent before submitting.",
      );
      setActiveTab("tab-main");
      return;
    }

    // 3. PIN is 6 digits but location lookup hasn't completed
    if (!Number(formData.locationID)) {
      await handlePincodeChange(formData.locationPinCode);
      toast.error(
        "PIN Code location is being verified. Please submit again after the State and City are filled.",
      );
      return;
    }

    // 4. Customer save / update
    let finalCustomerID = ngoResponse?.data?.CustomerID || 0;
    if (!ngoID) {
      try {
        const customerPayload = {
          customerName: resolvedCustomerData.customerName.trim(),
          customerMobileNo: resolvedCustomerData.customerMobileNo.trim(),
          customerEmailID: resolvedCustomerData.customerEmailID.trim(),
          customerDOB: customerDOB,
          ngoName: resolvedCustomerData.ngoName.trim(),
          nitiNo: (resolvedCustomerData.nitiNo || "").trim(),
          customerPanCardNo: (
            resolvedCustomerData.customerPanCardNo || ""
          ).trim(),
          customerAadharCardNo: (
            resolvedCustomerData.customerAadharCardNo || ""
          ).trim(),
          customerDesignation: resolvedCustomerData.customerDesignation.trim(),
          createdBy: adminUserName,
          activeStatus: 1,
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
          customerDesignation: (
            resolvedCustomerData.customerDesignation || ""
          ).trim(),
          CustomerDesignation: (
            resolvedCustomerData.customerDesignation || ""
          ).trim(),
          customerEmailID: resolvedCustomerData.customerEmailID.trim(),
          CustomerEmailID: resolvedCustomerData.customerEmailID.trim(),
          customerDOB,
          CustomerDOB: customerDOB,
          ngoName: resolvedCustomerData.ngoName.trim(),
          NgoName: resolvedCustomerData.ngoName.trim(),
          nitiNo: resolvedCustomerData.nitiNo.trim(),
          NitiNo: resolvedCustomerData.nitiNo.trim(),
          customerPanCardNo: resolvedCustomerData.customerPanCardNo.trim(),
          CustomerPanCardNo: resolvedCustomerData.customerPanCardNo.trim(),
          customerAadharCardNo:
            resolvedCustomerData.customerAadharCardNo.trim(),
          CustomerAadharCardNo:
            resolvedCustomerData.customerAadharCardNo.trim(),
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

    // 5. Logo upload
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

    // 6. Save NGO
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
        NGORegistrationID: formData.ngoRegistrationID.trim(),
        NGOLogo: finalLogoName,
        NGOEstablished: formData.ngoEstablished,
        NGOFullAddress: formData.ngoFullAddress,
        NGOFeedback: formData.ngoFeedback,
        NGOtagline: formData.ngoTagline,
        ExclusivityArrangement: Number(formData.exclusivityArrangement),
        NGOOnBoardingCharges: parseInt(formData.ngoOnBoardingCharges) || 0,
        NGOPlatformFee: parseInt(formData.ngoPlatformFee) || 0,
        NGODiscription: formData.ngoDiscription,
        DisplayOrder: parseInt(formData.displayOrder) || 0,
        ActiveStatus: parseInt(formData.activeStatus),
        DisplayOnHome: parseInt(formData.displayOnHome),
        DisplayOnEnrollNGOPage: parseInt(formData.displayOnEnrollNGOPage),
        NGOLegalStructure: formData.ngoLegalStructure,
        NGODateOfRegistratation: formData.NGODateOfRegistratation || null,
        NGOAuthorityOfRegistration: formData.ngoAuthorityOfRegistration.trim(),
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

        notifyUserOfSectionUpdate(
          "NGO Details",
          ngoID
            ? `NGO details & profile updated: ${formData.ngoName}`
            : `New NGO profile registered: ${formData.ngoName}`,
        );

        const previousStatus = Number(ngoResponse?.data?.ActiveStatus);
        const nextStatus = Number(formData.activeStatus);
        if (
          ngoID &&
          [0, 1].includes(previousStatus) &&
          [0, 1].includes(nextStatus) &&
          previousStatus !== nextStatus
        ) {
          const ngoEmail =
            resolvedCustomerData.customerEmailID ||
            customerResponse?.data?.CustomerEmailID ||
            customerResponse?.data?.customerEmailID ||
            customerData?.customerEmailID ||
            "";
          const ngoPassword =
            resolvedCustomerData.customerPassword ||
            customerResponse?.data?.CustomerPassword ||
            customerResponse?.data?.customerPassword ||
            customerData?.customerPassword ||
            "";
          if (ngoEmail) {
            const emailType =
              nextStatus === 1
                ? "ngo_registration_approved"
                : "ngo_registration_rejected";
            const registrationID =
              res.NGORegistrationID ||
              res.ngoRegistrationID ||
              ngoResponse?.data?.NGORegistrationID ||
              formData.ngoRegistrationID ||
              ngoID;
            const emailResult = await sendEmail(emailType, ngoEmail, {
              NGOName: formData.ngoName.trim(),
              NGOID: registrationID,
              NGORegistrationID: registrationID,
              NGOEmailID: ngoEmail,
              Email: ngoEmail,
              NGOPassword: ngoPassword,
              CustomerPassword: ngoPassword,
            });
            if (!emailResult.success) {
              console.error("NGO status email failed:", emailResult.error);
            }
          }
        }
        router.push("/donify-admin/manage-ngo");
      } else {
        toast.error(res.message || "Failed.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong");
    }
  };

  if (isFetching) return <div className="container p-5">Loading...</div>;

  const availableTabs = TAB_LIST.filter(
    (t) => !(TABS_REQUIRE_EXISTING_NGO.includes(t.id) && !ngoID),
  );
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
      </div>
    );
  };

  return (
    <main className="add_update container" style={{ padding: "24px" }}>
      {/* <NGOAgreementDocument /> */}

      {/* ── Full-screen loader overlay while generating / uploading agreement ── */}
      {isGeneratingAgreement && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(0,0,0,0.55)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "16px",
          }}
        >
          <div
            style={{
              width: "48px",
              height: "48px",
              border: "4px solid rgba(255,255,255,0.3)",
              borderTopColor: "#d56a0f",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <p
            style={{
              color: "#fff",
              fontSize: "16px",
              fontWeight: 600,
              margin: 0,
              textAlign: "center",
            }}
          >
            {agreementProgress || "Generating Agreement..."}
          </p>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      )}

      <div className="form-box">
        <h1>{ngoID ? "Update" : "Add"} NGO</h1>
        <div className="tabbing_sec">
          <div style={{ display: "flex" }}>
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
            <ul
              className="tab-nav"
              style={{ width: "250px", marginLeft: "auto" }}
            >
              <div
                className="submit-back-container"
                style={{ display: "flex", gap: "10px" }}
              >
                <button
                  type="button"
                  className="back-btn"
                  onClick={() => router.push("/donify-admin/manage-ngo")}
                  style={{ padding: "10px 15px", marginTop: "0px" }}
                >
                  Back
                </button>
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
                    isUpdatingNGOCustomer
                  }
                  style={{ padding: "10px 15px", marginTop: "0px" }}
                >
                  {isSaving ||
                    isUpdating ||
                    isUploading ||
                    isSavingCustomer ||
                    isUpdatingCustomer ||
                    isUpdatingNGOCustomer
                    ? "Saving..."
                    : "Submit"}
                </button>
              </div>
            </ul>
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
                  <input
                    type="text"
                    readOnly
                    style={{ background: "#f5f5f5", cursor: "not-allowed" }}
                    placeholder="Auto-filled from NGO Name below"
                    value={formData.ngoName}
                  />
                  {formErrors.ngoName && (
                    <p className="error">{formErrors.ngoName}</p>
                  )}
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
                  {formErrors.ngoFullAddress && (
                    <p className="error">{formErrors.ngoFullAddress}</p>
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
                    value={
                      formData.stateName ||
                      stateDropdown?.data?.find(
                        (state) =>
                          String(state.StateID) === String(formData.stateID),
                      )?.StateName ||
                      ""
                    }
                    readOnly
                    disabled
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
                    value={
                      formData.cityName ||
                      cityDropdown?.data?.find(
                        (city) =>
                          String(city.CityID) === String(formData.cityID),
                      )?.CityName ||
                      ""
                    }
                    readOnly
                    disabled
                  />
                  {formErrors.cityID && (
                    <p className="error">{formErrors.cityID}</p>
                  )}
                </div>

                {/* 6. Legal Structure */}
                <div className="form-group">
                  <label> Legal Structure*</label>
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
                  <label> Date of Registration*</label>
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
                  <label> Authority of Registration*</label>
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
                        <img
                          src={previewLogo}
                          alt="Logo"
                          height={35}
                          style={{
                            borderRadius: "4px",
                            border: "1px solid #ddd",
                            display: "block",
                          }}
                        />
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

                {/* 12. Not in your list, so it goes last: old Date & Authority field */}
                {/* <div className="form-group">
                  <label>Date & Authority of Registration (Old)</label>
                  <input
                    type="date"
                    value={formData.ngoEstablished}
                    onChange={(e) => handleInput("ngoEstablished", e.target.value)}
                  />
                </div> */}

                {/* Hidden fields (unchanged) */}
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
                  <label>Customer Date of Birth*</label>
                  <input
                    type="date"
                    max={todayISO}
                    value={customerData.customerDOB || ""}
                    onChange={(e) =>
                      handleCustomerInput("customerDOB", e.target.value)
                    }
                    onBlur={() => {
                      const dobError = validateDOB(customerData.customerDOB);
                      setFormErrors((prev) => ({
                        ...prev,
                        customerDOB: dobError || "",
                      }));
                    }}
                  />
                  {formErrors.customerDOB && (
                    <p className="error">{formErrors.customerDOB}</p>
                  )}
                </div>

                <div className="form-group" style={{ display: "none" }}>
                  <label>Customer PAN Card No</label>
                  <input
                    type="text"
                    maxLength={10}
                    value={customerData.customerPanCardNo}
                    onChange={(e) =>
                      handleCustomerInput("customerPanCardNo", e.target.value)
                    }
                  />
                  {formErrors.customerPanCardNo && (
                    <p className="error">{formErrors.customerPanCardNo}</p>
                  )}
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
              {/* 11. NGO Tagline */}
              <div className="form-group">
                <label>NGO Tagline</label>
                <input
                  type="text"
                  placeholder="e.g. Empowering Lives, Building Futures"
                  value={formData.ngoTagline}
                  onChange={(e) => handleInput("ngoTagline", e.target.value)}
                />
                {formErrors.ngoTagline && (
                  <p className="error">{formErrors.ngoTagline}</p>
                )}
              </div>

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
                    style={{ marginTop: "4px", maxWidth: "10px" }}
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
                <label>Description</label>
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
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: "14px",
                  marginTop: "15px",
                }}
              >
                {NGO_OTHER_DETAIL_FIELDS.map(
                  ({ key, label, type = "text", required }) => (
                    <div className="form-group" key={key}>
                      <label>
                        {label}
                        {required ? "*" : ""}
                      </label>
                      <input
                        type={type}
                        value={ngoOtherDetails[key]}
                        maxLength={key === "ngoPanCardNo" ? 10 : undefined}
                        onChange={(e) => {
                          if (ngoOtherErrors[key])
                            setNgoOtherErrors((prev) => ({
                              ...prev,
                              [key]: "",
                            }));
                          setNgoOtherDetails((prev) => ({
                            ...prev,
                            [key]:
                              key === "ngoPanCardNo" ||
                                key === "ngogstRegistrationNo" ||
                                key === "ngoDarpanID"
                                ? e.target.value.toUpperCase()
                                : e.target.value,
                          }));
                        }}
                      />
                      {ngoOtherErrors[key] && (
                        <p className="error">{ngoOtherErrors[key]}</p>
                      )}
                    </div>
                  ),
                )}
              </div>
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
              <TabNavigation />
            </div>

            {/* ---------------- TAB: NGO Charges ---------------- */}
            <div
              className={`tabs ${activeTab === "tab-charges" ? "active" : ""}`}
            >
              <h2>NGO Charges</h2>
              <hr />
              {(() => {
                const isLocked = Number(agreementData.IsNGOAgreement) === 1;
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
                        // disabled={isLocked}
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
                        // disabled={isLocked}
                        style={lockedStyle}
                      />
                    </div>
                  </div>
                );
              })()}
              <TabNavigation />
            </div>

            {/* ---------------- TAB: NGO Agreement ---------------- */}
            <div
              className={`tabs ${activeTab === "tab-agreement" ? "active" : ""}`}
            >
              <h2>NGO Agreement</h2>
              <hr />

              {!agreementData.NGOAgreementPDF ? (
                <div style={{ marginTop: "15px" }}>
                  <div
                    style={{
                      padding: "20px",
                      border: "1px dashed #cbd5e1",
                      borderRadius: "8px",
                      textAlign: "center",
                      background: "#f8fafc",
                    }}
                  >
                    <p style={{ margin: "0 0 12px", color: "#475569" }}>
                      No agreement has been generated for this NGO yet.
                    </p>
                    <button
                      type="button"
                      onClick={handleGenerateAgreement}
                      disabled={isGeneratingAgreement || isUpdatingNGOStatus}
                      style={{
                        padding: "8px 18px",
                        background: "#d56a0f",
                        color: "#fff",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontWeight: 600,
                      }}
                    >
                      {isGeneratingAgreement || isUpdatingNGOStatus
                        ? "Generating PDF..."
                        : "Generate NGO Agreement"}
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    marginTop: "15px",
                    padding: "16px",
                    border: "1px solid #e5e5e5",
                    borderRadius: "8px",
                    background: "#fff",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "20px",
                      flexWrap: "wrap",
                    }}
                  >
                    <a
                      href={getAgreementPdfUrl(agreementData.NGOAgreementPDF)}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        padding: "8px 18px",
                        background: "#101828",
                        color: "#fff",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontWeight: 600,
                        textDecoration: "none",
                        display: "inline-block",
                      }}
                    >
                      View Agreement PDF
                    </a>

                    <button
                      type="button"
                      onClick={handleRemoveAgreement}
                      style={{
                        padding: "8px 16px",
                        background: "#fdd8d6",
                        color: "#b3261e",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontWeight: 600,
                      }}
                    >
                      Remove Agreement
                    </button>

                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={agreementData.IsNGOAgreement === 1}
                        onChange={(e) =>
                          handleToggleAgreementFlag(
                            "IsNGOAgreement",
                            e.target.checked,
                          )
                        }
                      />
                      Is NGO Agreement Active
                    </label>

                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={agreementData.IsNGOShow === 1}
                        onChange={(e) =>
                          handleToggleAgreementFlag(
                            "IsNGOShow",
                            e.target.checked,
                          )
                        }
                      />
                      Show NGO (Publicly Listed)
                    </label>

                    {/* <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={agreementData.IsNGOVerified === 1}
                        onChange={(e) =>
                          handleToggleAgreementFlag(
                            "IsNGOVerified",
                            e.target.checked,
                          )
                        }
                      />
                      Is NGO Verified
                    </label> */}
                  </div>
                </div>
              )}

              <TabNavigation />
            </div>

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
                  <label>Cancelled Cheque</label>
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
                        <img
                          src={bankChequePreview}
                          alt="Cheque"
                          height={35}
                          style={{
                            borderRadius: "4px",
                            border: "1px solid #ddd",
                            display: "block",
                          }}
                        />
                      </div>
                    )}
                  </div>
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
                            <div
                              style={{
                                display: "flex",
                                gap: "8px",
                                alignItems: "center",
                              }}
                            >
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
                              <div style={{ position: "relative" }}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenDocMenuKey(
                                      openDocMenuKey === key ? null : key,
                                    )
                                  }
                                  title="Change Status"
                                  style={{
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer",
                                    color: "#444",
                                    display: "flex",
                                    alignItems: "center",
                                    padding: "2px",
                                  }}
                                >
                                  <KebabIcon />
                                </button>
                                {openDocMenuKey === key && (
                                  <div
                                    style={{
                                      position: "absolute",
                                      right: 0,
                                      top: "24px",
                                      background: "#fff",
                                      border: "1px solid #ddd",
                                      borderRadius: "6px",
                                      boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                                      padding: "8px",
                                      zIndex: 20,
                                      width: "160px",
                                    }}
                                  >
                                    <div
                                      style={{
                                        fontSize: "11px",
                                        fontWeight: 700,
                                        color: "#888",
                                        marginBottom: "6px",
                                        textTransform: "uppercase",
                                      }}
                                    >
                                      Change Status
                                    </div>
                                    {Object.entries(NGO_DOC_STATUS).map(
                                      ([val, item]) => (
                                        <div
                                          key={val}
                                          onClick={() => {
                                            handleNGODocStatusChange(
                                              statusKey,
                                              val,
                                            );
                                            setOpenDocMenuKey(null);
                                          }}
                                          style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "8px",
                                            padding: "6px 8px",
                                            borderRadius: "4px",
                                            cursor: "pointer",
                                            fontSize: "13px",
                                            fontWeight:
                                              statusValue === Number(val)
                                                ? 700
                                                : 500,
                                            background:
                                              statusValue === Number(val)
                                                ? item.bg
                                                : "transparent",
                                            color: item.color,
                                          }}
                                        >
                                          <span
                                            style={{
                                              width: "8px",
                                              height: "8px",
                                              borderRadius: "50%",
                                              background: item.color,
                                              display: "inline-block",
                                            }}
                                          />
                                          {item.label}
                                        </div>
                                      ),
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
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
                        list="ngo-doc-name-suggestions-add-ngo"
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
                      <datalist id="ngo-doc-name-suggestions-add-ngo">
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
                                <a
                                  href={fileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="View document"
                                >
                                  <EyeIcon />
                                </a>
                              )}
                              <div style={{ position: "relative" }}>
                                <button
                                  type="button"
                                  onClick={() => toggleStatusMenu(doc)}
                                  title="More"
                                  style={{
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer",
                                    color: "#444",
                                    display: "flex",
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
                                      boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
                                      padding: "10px",
                                      zIndex: 10,
                                      width: "170px",
                                    }}
                                  >
                                    {STATUS_OPTIONS.map((value) => (
                                      <label
                                        key={value}
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "8px",
                                          padding: "4px 2px",
                                          cursor: "pointer",
                                          fontSize: "13px",
                                        }}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={pendingStatus === value}
                                          onChange={() =>
                                            setPendingStatus(value)
                                          }
                                        />
                                        {DOCUMENT_STATUS[value].label}
                                      </label>
                                    ))}
                                    <div
                                      style={{
                                        display: "flex",
                                        gap: "8px",
                                        marginTop: "8px",
                                      }}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => handleApplyStatus(doc)}
                                        disabled={isUpdatingStatus}
                                        style={{
                                          flex: 1,
                                          padding: "6px 0",
                                          background: "#101828",
                                          color: "#fff",
                                          border: "none",
                                          borderRadius: "4px",
                                          cursor: "pointer",
                                          fontSize: "12px",
                                        }}
                                      >
                                        {isUpdatingStatus ? "..." : "Apply"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDeleteDocument(doc)
                                        }
                                        style={{
                                          padding: "6px 10px",
                                          background: "#fdd8d6",
                                          color: "#b3261e",
                                          border: "none",
                                          borderRadius: "4px",
                                          cursor: "pointer",
                                          fontSize: "12px",
                                        }}
                                        title="Delete document"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          <div style={{ marginTop: "10px", fontWeight: 600 }}>
                            {doc.name || doc.type}
                          </div>
                          <div style={{ marginTop: "10px", fontWeight: 600 }}>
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

            {/* ---------------- TAB: NGO Category (dummy) ---------------- */}
            <div
              className={`tabs ${activeTab === "tab-category" ? "active" : ""}`}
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
                    <label
                      key={typeID}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        border: "1px solid #e5e5e5",
                        borderRadius: "6px",
                        padding: "10px 12px",
                        cursor: "pointer",
                      }}
                    >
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

            {/* ---------------- TAB: NGO Gallery (dummy) ---------------- */}
            <div
              className={`tabs ${activeTab === "tab-gallery" ? "active" : ""}`}
            >
              <h2>NGO Gallery</h2>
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
                    <div>
                      <input
                        type="file"
                        ref={galleryFileInputRef}
                        accept="image/*"
                        onChange={handleGalleryFileChange}
                        style={{ width: "100%" }}
                      />
                      <span class="hint-text">(Image Size 401 × 244 )</span>
                    </div>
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
                        isUploadingGallery
                      }
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        fontSize: "13px",
                        margin: 0,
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
                      {[
                        "#",
                        "Preview",
                        "Display Order",
                        "Active",
                        "Actions",
                      ].map((h) => (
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
                          <td
                            style={{ padding: "6px", border: "1px solid #ddd" }}
                          >
                            {i + 1}
                          </td>
                          <td
                            style={{ padding: "6px", border: "1px solid #ddd" }}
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
                          </td>
                          <td
                            style={{ padding: "6px", border: "1px solid #ddd" }}
                          >
                            {item.displayOrder ?? "-"}
                          </td>
                          <td
                            style={{
                              padding: "6px",
                              border: "1px solid #ddd",
                              textAlign: "center",
                            }}
                          >
                            <label
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                cursor: "pointer",
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={item.activeStatus === 1}
                                disabled={isTogglingGalleryStatus}
                                onChange={() =>
                                  handleToggleGalleryStatus(rawItem)
                                }
                              />
                            </label>
                          </td>
                          <td
                            style={{ padding: "6px", border: "1px solid #ddd" }}
                          >
                            <div style={{ display: "flex", gap: "8px" }}>
                              <button
                                type="button"
                                onClick={() => handleEditGalleryClick(rawItem)}
                                style={{
                                  padding: "4px 10px",
                                  background: "#101828",
                                  color: "#fff",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontSize: "12px",
                                }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteGalleryItem(rawItem)}
                                disabled={isDeletingGallery}
                                style={{
                                  padding: "4px 10px",
                                  background: "#fdd8d6",
                                  color: "#b3261e",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontSize: "12px",
                                }}
                              >
                                Delete
                              </button>
                            </div>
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
              className={`tabs ${activeTab === "tab-other" ? "active" : ""}`}
            >
              <h2>NGO Other Data</h2>
              <hr />

              <div
                className="form-group-row"
                style={{
                  display: "flex",
                  gap: "20px",
                  marginTop: "15px",
                  justifyContent: "center",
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
                    <div>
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
                <div
                  style={{ display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <input
                    type="checkbox"
                    id="chkTestimonialActive"
                    checked={testimonialForm.activeStatus === 1}
                    onChange={(e) =>
                      handleTestimonialInput(
                        "activeStatus",
                        e.target.checked ? 1 : 0,
                      )
                    }
                  />
                  <label htmlFor="chkTestimonialActive">
                    Status (Active/Inactive)
                  </label>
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
                  disabled={isSavingTestimonialForm}
                  style={{
                    padding: "8px 16px",
                    background: testimonialEditID ? "#f36e2a" : "#d56a0f",
                    color: "#fff",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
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
                <table style={{ width: "60%", borderCollapse: "collapse" }}>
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
                        "Active",
                        "Action",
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
                          <td style={{ ...tdStyle, textAlign: "center" }}>
                            <input
                              type="checkbox"
                              checked={t.activeStatus === 1}
                              onChange={() =>
                                handleToggleTestimonialStatus(rawItem)
                              }
                            />
                          </td>
                          <td style={{ ...tdStyle, textAlign: "center" }}>
                            <div
                              style={{
                                display: "flex",
                                gap: "8px",
                                justifyContent: "center",
                              }}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  handleEditTestimonialClick(rawItem)
                                }
                                style={{
                                  padding: "4px 10px",
                                  background: "#101828",
                                  color: "#fff",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontSize: "12px",
                                }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteTestimonialItem(rawItem)
                                }
                                style={{
                                  padding: "4px 10px",
                                  background: "#fdd8d6",
                                  color: "#b3261e",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontSize: "12px",
                                }}
                              >
                                Delete
                              </button>
                            </div>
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
    </main>
  );
}
