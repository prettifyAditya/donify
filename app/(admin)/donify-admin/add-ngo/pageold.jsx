'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import { useSelector } from "react-redux";
import SunEditor from "@/components/backendcomponents/SunEditor";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import { useGetNGOByIDQuery, useSaveNGOMutation, useUpdateNGOMutation } from "@/store/backendSlice/ngoAPISlice";
import { useGetAllNGOTypeForDropdownQuery, useGetNGOCategoryByIDQuery, useSaveNGOCategoriesMutation } from "@/store/backendSlice/ngoTypeAPISlice";
import { useGetNGOGalleryQuery, useSaveNGOGalleryMutation, useUpdateNGOGalleryMutation, useDeleteNGOGalleryByIDMutation, useUpdateNGOGalleryStatusByIDMutation, } from "@/store/backendSlice/ngoGalleryAPISlice";
import { useGetAllNGOTestimonialListQuery, useSaveNGOTestimonialMutation, useUpdateNGOTestimonialMutation, useDeleteNGOTestimonialMutation, } from "@/store/backendSlice/ngoTestimonialAPISlice";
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
} from "@/store/backendSlice/customerAPISlice";
import { useGetAllStateForDropdownQuery } from "@/store/backendSlice/stateAPISlice";
import { useGetAllCityForDropdownQuery } from "@/store/backendSlice/cityAPISlice";
import { validateFields } from "@/utils/validateFields";

const TAB_LIST = [
  { id: "tab-main", label: "NGO Details" },
  { id: "tab-bank", label: "Bank Details" },
  { id: "tab-documents", label: "Documents" },
  { id: "tab-category", label: "NGO Category" },
  { id: "tab-gallery", label: "NGO Gallery" },
  { id: "tab-other", label: "NGO Other Data" },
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
  { value: "Utilise Funds", label: "Utilise Funds" }
];

const TABS_REQUIRE_EXISTING_NGO = ["tab-bank", "tab-documents", "tab-category", "tab-gallery", "tab-other"];
const tdStyle = { padding: "6px", border: "1px solid #ddd" };
const thStyle = { padding: "8px", border: "1px solid #ddd", background: "#f1f1f1", textAlign: "left" };
const addRowBtnStyle = { marginBottom: "15px", padding: "6px 14px", background: "#d56a0f", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" };
const updateBtnStyle = { marginBottom: "15px", padding: "6px 14px", background: "#008e96", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" };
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
  if (fileName.startsWith("blob:") || fileName.startsWith("data:") || fileName.startsWith("http://") || fileName.startsWith("https://")) {
    return fileName;
  }
  return `/uploads/onlineImages/NGOImages/${fileName}`;
};

const isImageFile = (fileName) => /\.(jpe?g|png|gif|webp|svg)$/i.test(fileName || "");

const formatDocDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

// Small inline icons so we don't need to add an icon-library dependency
const EyeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="1.6">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
  </svg>
);

export default function AddUpdNGO({ ngoIDProp, typeProp } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ngoID = ngoIDProp || searchParams.get("ID");
  const type = typeProp || searchParams.get("type");
  const isFrontend = type === "frontend";
  const adminUserName = useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";
  const todayISO = new Date().toISOString().split("T")[0];

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
    skip: isFrontend,
    refetchOnMountOrArgChange: true,
    pollingInterval: 10000,
  });

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = !isFrontend && isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const { data: ngoResponse, isSuccess, isLoading: isFetching } = useGetNGOByIDQuery(ngoID, {
    skip: !ngoID,
    refetchOnMountOrArgChange: true,
  });
  const { data: customerResponse, isSuccess: isCustomerSuccess } = useGetCustomerByIDQuery(
    ngoResponse?.data?.CustomerID,
    { skip: !ngoResponse?.data?.CustomerID, refetchOnMountOrArgChange: true }
  );

  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace("#", "");
      if (TAB_LIST.some(t => t.id === hash)) return hash;
    }
    return "tab-main";
  });

  const [saveNGO, { isLoading: isSaving }] = useSaveNGOMutation();
  const [updateNGO, { isLoading: isUpdating }] = useUpdateNGOMutation();
  const [saveCustomer, { isLoading: isSavingCustomer }] = useSaveCustomerMutation();
  const [updateCustomer, { isLoading: isUpdatingCustomer }] = useUpdateCustomerMutation();
  const [updateNGOCustomer, { isLoading: isUpdatingNGOCustomer }] = useUpdateNGOCustomerMutation();
  const [bankNGOCustomer, { isLoading: isSavingBank }] = useBankNGOCustomerMutation();

  const { data: ngoGalleryResponse, refetch: refetchNGOGallery } = useGetNGOGalleryQuery(ngoID, { skip: !ngoID, refetchOnMountOrArgChange: true });
  const [saveNGOGallery, { isLoading: isSavingGallery }] = useSaveNGOGalleryMutation();
  const [updateNGOGallery, { isLoading: isUpdatingGallery }] = useUpdateNGOGalleryMutation();
  const [deleteNGOGalleryByID, { isLoading: isDeletingGallery }] = useDeleteNGOGalleryByIDMutation();
  const [updateNGOGalleryStatusByID, { isLoading: isTogglingGalleryStatus }] = useUpdateNGOGalleryStatusByIDMutation();
  const emptyTestimonialRow = {
    ngoTestimonialID: null,
    ngoTestimonialType: NGO_TESTIMONIAL_TYPE_OPTIONS[0]?.value || "Testimonials",
    ngoTestimonialName: "",
    ngoTestimonialNameURL: "",
    ngoTestimonialCityName: "",
    ngoTestimonialDescription: "",
    ngoTestimonialImage: "",
    DisplayOrder: 0,
    activeStatus: 1,
    imageFile: null,
    imagePreview: null,
  };

  const getTestimonialImageUrl = (fileName) => {
    if (!fileName) return null;
    if (fileName.startsWith("blob:") || fileName.startsWith("data:") || fileName.startsWith("http://") || fileName.startsWith("https://")) {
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


  const { data: ngoTestimonialResponse, refetch: refetchNGOTestimonial } = useGetAllNGOTestimonialListQuery(
    { pageSize: 100, pageIndex: 1, whereCondition: ngoID ? `AND NGOID IN (${ngoID})` : "" },
    { skip: !ngoID, refetchOnMountOrArgChange: true }
  );

  const [saveNGOTestimonial, { isLoading: isSavingTestimonial }] = useSaveNGOTestimonialMutation();
  const [updateNGOTestimonial, { isLoading: isUpdatingTestimonial }] = useUpdateNGOTestimonialMutation();
  const [deleteNGOTestimonial] = useDeleteNGOTestimonialMutation();

  const [testimonialRows, setTestimonialRows] = useState([{ ...emptyTestimonialRow }]);
  // ---- Documents tab: data + mutations ----
  const [triggerGetNGODocuments, { data: ngoDocumentsResponse }] = useLazyGetAllNGODocumentsQuery();
  const [saveNGODocument] = useSaveNGODocumentMutation();
  const [deleteNGODocument] = useDeleteNGODocumentMutation();
  const [updateNGODocumentStatus] = useUpdateNGODocumentStatusMutation();

  const [ngoDocuments, setNgoDocuments] = useState([]);
  const [newDoc, setNewDoc] = useState({ type: DOCUMENT_TYPE_OPTIONS[0], name: "", file: null });
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [openStatusMenuID, setOpenStatusMenuID] = useState(null);
  const [pendingStatus, setPendingStatus] = useState(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // ngo type
  const { data: ngoTypeDropdown } = useGetAllNGOTypeForDropdownQuery();
  const { data: ngoCategoryResponse } = useGetNGOCategoryByIDQuery(ngoID, { skip: !ngoID, refetchOnMountOrArgChange: true });
  const [saveNGOCategories, { isLoading: isSavingCategories }] = useSaveNGOCategoriesMutation();

  const [selectedCategories, setSelectedCategories] = useState([]);

  const [customerData, setCustomerData] = useState({
    customerName: "",
    customerMobileNo: "",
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

  const [formData, setFormData] = useState({
    stateID: "",
    cityID: "",
    ngoName: "",
    ngoNameURL: "",
    ngoLogo: "",
    ngoEstablished: "",
    ngoFullAddress: "",
    ngoFeedback: "",
    ngoTagline: "",
    displayOrder: 0,
    ngoDiscription: "",
    activeStatus: 1,
    displayOnHome: 0,
    displayOnEnrollNGOPage: 0,
    metaTitle: "",
    metaKeywords: "",
    metaDescriptions: "",
    metaSchema: "",
  });

  const [formErrors, setFormErrors] = useState({});
  const [previewLogo, setPreviewLogo] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const { data: stateDropdown } = useGetAllStateForDropdownQuery(1);

  const { data: cityDropdown } = useGetAllCityForDropdownQuery(
    { countryID: 1, stateID: parseInt(formData.stateID) || 0 },
    { skip: !formData.stateID }
  );

  useEffect(() => {
    if (!isFrontend && isAuthCheckSuccess && !checkData?.loggedIn) router.push("/donify-admin/login");
  }, [isFrontend, isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (!isFrontend && isPermissionsReady && !pagePermission.isLoading) {
      const requiredPermission = ngoID ? pagePermission.CanWrite : pagePermission.CanAdd;
      if (requiredPermission !== 1) {
        toast.error(`You do not have permission to ${ngoID ? "update" : "add"} records.`);
        router.push("/donify-admin/dashboard");
      }
    }
  }, [isFrontend, isPermissionsReady, pagePermission, ngoID, router]);

  useEffect(() => {
    if (isSuccess && ngoResponse?.data) {
      const d = ngoResponse.data;
      setFormData({
        stateID: d.StateID || "",
        cityID: d.CityID || "",
        ngoName: d.NGOName || "",
        ngoNameURL: d.NGONameURL || "",
        ngoLogo: d.NGOLogo || "",
        ngoEstablished: d.NGOEstablished ? d.NGOEstablished.split("T")[0] : "",
        ngoFullAddress: d.NGOFullAddress || "",
        ngoTagline: d.NGOtagline || "",
        ngoDiscription: d.NGODiscription || "",
        ngoFeedback: d.NGOFeedback || "",
        displayOrder: d.DisplayOrder ?? 0,
        activeStatus: d.ActiveStatus ?? 1,
        displayOnHome: d.DisplayOnHome ?? 0,
        displayOnEnrollNGOPage: d.DisplayOnEnrollNGOPage ?? 0,
        metaTitle: d.MetaTitle || "",
        metaKeywords: d.MetaKeywords || "",
        metaDescriptions: d.MetaDescriptions || "",
        metaSchema: d.MetaSchema || "",
      });
      setPreviewLogo(d.NGOLogo ? `/uploads/onlineImages/NGOImages/${d.NGOLogo}` : null);
    }
  }, [isSuccess, ngoResponse]);

  useEffect(() => {
    if (isCustomerSuccess && customerResponse?.data) {
      const c = customerResponse.data;
      setCustomerData({
        customerName: c.CustomerName || "",
        customerMobileNo: c.CustomerMobileNo || "",
        customerEmailID: c.CustomerEmailID || "",
        customerDOB: c.CustomerDOB ? c.CustomerDOB.split("T")[0] : "",
        ngoName: c.NgoName || c.ngoName || "",
        nitiNo: c.CustomerGSTNo || c.CustomerGSTNo || "",
        customerPanCardNo: c.CustomerPanCardNo || "",
        customerAadharCardNo: c.CustomerAadharCardNo || "",
      });

      const cheque = c.BankCheque || c.bankCheque || "";
      setBankData({
        bankName: c.BankName || c.bankName || "",
        bankAccountHolderName: c.BankAccountHolderName || c.bankAccountHolderName || "",
        bankAccountHolderMobile: c.BankAccountHolderMobile || c.bankAccountHolderMobile || "",
        bankAccountNumber: c.BankAccountNumber || c.bankAccountNumber || "",
        bankIFSCCode: c.BankIFSCCode || c.bankIFSCCode || "",
        bankBranchName: c.BankBranchName || c.bankBranchName || "",
        bankCheque: cheque,
        bankActiveStatus: isFrontend ? 0 : (c.BankActiveStatus ?? 1),
      });
      setBankChequePreview(cheque ? `/uploads/onlineImages/NGOImages/${cheque}` : null);
    }
  }, [isCustomerSuccess, customerResponse]);

  // ---- Documents tab: fetch existing docs once we have an NGOID ----
  const docValidationRules = {
    type: { required: true, requiredMessage: "Please select a document type." },
    file: { required: true, requiredMessage: "Please choose a file to upload." },
  };

  useEffect(() => {
    const list = Array.isArray(ngoTestimonialResponse?.data) ? ngoTestimonialResponse.data : [];
    if (list.length > 0) {
      setTestimonialRows(
        list.map((d) => {
          const img = d.NGOTestimonialImage || d.ngoTestimonialImage || "";
          return {
            ngoTestimonialID: d.NGOTestimonialID || d.ngoTestimonialID || null,
            ngoTestimonialType: d.NGOTestimonialType || d.ngoTestimonialType || "",
            ngoTestimonialName: d.NGOTestimonialName || d.ngoTestimonialName || "",
            ngoTestimonialNameURL: d.NGOTestimonialNameURL || d.ngoTestimonialNameURL || "",
            ngoTestimonialCityName: d.NGOTestimonialCityName || d.ngoTestimonialCityName || "",
            ngoTestimonialDescription: d.NGOTestimonialDescription || d.ngoTestimonialDescription || "",
            ngoTestimonialImage: img,
            displayOrder: d.DisplayOrder ?? d.displayOrder ?? 0,
            activeStatus: d.ActiveStatus ?? d.activeStatus ?? 1,
            imageFile: null,
            imagePreview: getTestimonialImageUrl(img),
          };
        })
      );
    }
  }, [ngoTestimonialResponse]);

  useEffect(() => {
    if (ngoID) triggerGetNGODocuments(ngoID);
  }, [ngoID, triggerGetNGODocuments]);

  useEffect(() => {
    const list = Array.isArray(ngoDocumentsResponse?.data) ? ngoDocumentsResponse.data : [];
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
      }))
    );
  }, [ngoDocumentsResponse]);

  useEffect(() => {
    const list = Array.isArray(ngoCategoryResponse?.data) ? ngoCategoryResponse.data : [];
    const ids = list.map((c) => c.NGOTypeID ?? c.NgoTypeID ?? c.nGOTypeID).filter(Boolean);
    setSelectedCategories(ids);
  }, [ngoCategoryResponse]);

  const handleInput = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors(prev => ({ ...prev, [field]: "" }));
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
    setCustomerData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors(prev => ({ ...prev, [field]: "" }));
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
    setBankData(prev => ({ ...prev, [field]: value }));
    if (bankErrors[field]) setBankErrors(prev => ({ ...prev, [field]: "" }));
  };

  const handleBankChequeChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split('.').pop();
    const slug = formData.ngoNameURL || generateSlug(formData.ngoName) || 'ngo';
    const newFile = new File([file], `${slug}-cheque.${ext}`, { type: file.type });
    setBankData(prev => ({ ...prev, bankCheque: newFile.name }));
    setBankChequeFile(newFile);
    setBankChequePreview(URL.createObjectURL(newFile));
  };

  const bankValidationRules = {
    bankName: { required: true, requiredMessage: "Bank Name is required." },
    bankAccountHolderName: { required: true, requiredMessage: "Account Holder Name is required." },
    bankAccountHolderMobile: { required: true, requiredMessage: "Account Holder Mobile is required." },
    bankAccountNumber: { required: true, requiredMessage: "Account Number is required." },
    bankIFSCCode: { required: true, requiredMessage: "IFSC Code is required." },
  };

  const handleGalleryFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split('.').pop();
    const slug = formData.ngoNameURL || generateSlug(formData.ngoName) || 'ngo';
    const newFile = new File([file], `${slug}-gallery-${Date.now()}.${ext}`, { type: file.type });
    setGalleryFile(newFile);
    setGalleryPreview(URL.createObjectURL(newFile));
    if (galleryErrors.ngoGalleryImage) setGalleryErrors(prev => ({ ...prev, ngoGalleryImage: "" }));
  };

  const handleSaveNGOGallery = async () => {
    if (!ngoID) {
      toast.error("Please save the NGO details first.");
      return;
    }
    const errors = {};
    if (!galleryFile && !galleryEditID) errors.ngoGalleryImage = "Gallery image is required.";
    if (Object.keys(errors).length > 0) {
      setGalleryErrors(errors);
      return;
    }
    setGalleryErrors({});
    let imageFileName = galleryEditImage || "";
    if (galleryFile) {
      setIsUploadingGallery(true);
      const uploadData = new FormData();
      uploadData.append('file', galleryFile);
      uploadData.append('folder', 'uploads/onlineImages/NGOImages');
      uploadData.append('fileName', galleryFile.name);
      try {
        const uploadRes = await fetch('/api/upload', { method: 'POST', body: uploadData });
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
        } else {
          toast.error(res.message || "Save failed.");
        }
      }
    } catch (err) {
      toast.error(err?.data?.message || "Operation failed.");
    }
  };

  const normalizeGalleryItem = (item) => ({
    id: item?.NGOGalleryID ?? item?.ngoGalleryID ?? item?.NgoGalleryID ?? item?.id ?? null,
    image: item?.NGOGalleryImage ?? item?.ngoGalleryImage ?? item?.NgoGalleryImage ?? "",
    displayOrder: item?.DisplayOrder ?? item?.displayOrder ?? 0,
    activeStatus: item?.ActiveStatus ?? item?.activeStatus ?? 1,
  });

  const handleEditGalleryClick = (item) => {
    const g = normalizeGalleryItem(item);
    setGalleryEditID(g.id);
    setGalleryEditImage(g.image);
    setGalleryDisplayOrder(g.displayOrder);
    setGalleryPreview(g.image ? `/uploads/onlineImages/NGOImages/${g.image}` : null);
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
    const confirmed = window.confirm(`Do you want to update the status to ${nextStatusLabel}?`);
    if (!confirmed) return;

    try {
      const res = await updateNGOGalleryStatusByID(g.id).unwrap();
      if (res.success !== false) {
        toast.success(res.message || "Gallery status updated.");
        refetchNGOGallery();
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
    if (bankData.bankAccountHolderMobile && !REGEX.MOBILE.test(bankData.bankAccountHolderMobile.trim())) {
      errors.bankAccountHolderMobile = REGEX_MESSAGES.MOBILE;
    }
    if (bankData.bankAccountNumber && !REGEX.ACCOUNT_NUMBER.test(bankData.bankAccountNumber.trim())) {
      errors.bankAccountNumber = REGEX_MESSAGES.ACCOUNT_NUMBER;
    }
    if (bankData.bankIFSCCode && !REGEX.IFSC.test(bankData.bankIFSCCode.trim())) {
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
      uploadData.append('file', bankChequeFile);
      uploadData.append('folder', 'uploads/onlineImages/NGOImages');
      uploadData.append('fileName', bankChequeFile.name);
      try {
        const res = await fetch('/api/upload', { method: 'POST', body: uploadData });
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
      } else {
        toast.error(res.message || "Failed to update bank details.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong while saving bank details.");
    }
  };
  const emptyTestimonialForm = {
    ngoTestimonialType: NGO_TESTIMONIAL_TYPE_OPTIONS[0]?.value || "Testimonials",
    ngoTestimonialName: "",
    ngoTestimonialNameURL: "",
    ngoTestimonialCityName: "",
    ngoTestimonialDescription: "",
    ngoTestimonialImage: "",
    displayOrder: 0,
    activeStatus: 1,
  };

  const [testimonialForm, setTestimonialForm] = useState({ ...emptyTestimonialForm });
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
    if (testimonialFileInputRef.current) testimonialFileInputRef.current.value = "";
  };

  const handleTestimonialInput = (field, value) => {
    setTestimonialForm((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === "ngoTestimonialName") updated.ngoTestimonialNameURL = generateSlug(value);
      return updated;
    });
    if (testimonialErrors[field]) setTestimonialErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleTestimonialImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop();
    const slug = formData.ngoNameURL || generateSlug(formData.ngoName) || "ngo";
    const newFile = new File([file], `${slug}-testimonial-${Date.now()}.${ext}`, { type: file.type });
    setTestimonialImageFile(newFile);
    setTestimonialImagePreview(URL.createObjectURL(newFile));
    if (testimonialErrors.ngoTestimonialImage) setTestimonialErrors((prev) => ({ ...prev, ngoTestimonialImage: "" }));
  };

  const handleSaveTestimonial = async () => {
    if (!ngoID) {
      toast.error("Please save the NGO details first.");
      return;
    }
    const errors = {};
    if (!testimonialForm.ngoTestimonialName.trim()) errors.ngoTestimonialName = "Name is required.";
    if (!testimonialForm.ngoTestimonialType) errors.ngoTestimonialType = "Type is required.";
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
        const uploadRes = await fetch("/api/upload", { method: "POST", body: uploadData });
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
          ngoTestimonialID: testimonialEditID,
          ngoTestimonialType: testimonialForm.ngoTestimonialType,
          ngoTestimonialName: testimonialForm.ngoTestimonialName,
          ngoTestimonialNameURL: testimonialForm.ngoTestimonialNameURL || generateSlug(testimonialForm.ngoTestimonialName),
          ngoTestimonialCityName: testimonialForm.ngoTestimonialCityName,
          ngoTestimonialDescription: testimonialForm.ngoTestimonialDescription,
          ngoTestimonialImage: imageName,
          displayOrder: parseInt(testimonialForm.displayOrder) || 0,
          activeStatus: parseInt(testimonialForm.activeStatus),
          updatedBy: adminUserName,
        };
        const res = await updateNGOTestimonial(payload).unwrap();
        toast.success(res?.message || "Testimonial updated.");
      } else {
        const payload = {
          ngoid: parseInt(ngoID),
          ngoTestimonialType: testimonialForm.ngoTestimonialType,
          ngoTestimonialName: testimonialForm.ngoTestimonialName,
          ngoTestimonialNameURL: testimonialForm.ngoTestimonialNameURL || generateSlug(testimonialForm.ngoTestimonialName),
          ngoTestimonialCityName: testimonialForm.ngoTestimonialCityName,
          ngoTestimonialDescription: testimonialForm.ngoTestimonialDescription,
          ngoTestimonialImage: imageName,
          displayOrder: parseInt(testimonialForm.displayOrder) || 0,
          activeStatus: parseInt(testimonialForm.activeStatus),
          createdBy: adminUserName,
        };
        const res = await saveNGOTestimonial(payload).unwrap();
        toast.success(res?.message || "Testimonial added.");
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
    type: item?.NGOTestimonialType ?? item?.ngoTestimonialType ?? "",
    name: item?.NGOTestimonialName ?? item?.ngoTestimonialName ?? "",
    nameURL: item?.NGOTestimonialNameURL ?? item?.ngoTestimonialNameURL ?? "",
    city: item?.NGOTestimonialCityName ?? item?.ngoTestimonialCityName ?? "",
    description: item?.NGOTestimonialDescription ?? item?.ngoTestimonialDescription ?? "",
    image: item?.NGOTestimonialImage ?? item?.ngoTestimonialImage ?? "",
    displayOrder: item?.DisplayOrder ?? item?.displayOrder ?? 0,
    activeStatus: item?.ActiveStatus ?? item?.activeStatus ?? 1,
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
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete testimonial.");
    }
  };

  const handleToggleTestimonialStatus = async (item) => {
    const t = normalizeTestimonialItem(item);
    const nextStatus = t.activeStatus === 1 ? 0 : 1;
    const confirmed = window.confirm(`Do you want to update the status to ${nextStatus === 1 ? "Active" : "Inactive"}?`);
    if (!confirmed) return;
    try {
      const payload = {
        ngoid: parseInt(ngoID),
        ngoTestimonialID: t.id,
        ngoTestimonialType: t.type,
        ngoTestimonialName: t.name,
        ngoTestimonialNameURL: t.nameURL,
        ngoTestimonialCityName: t.city,
        ngoTestimonialDescription: t.description,
        ngoTestimonialImage: t.image,
        displayOrder: t.displayOrder,
        activeStatus: nextStatus,
        updatedBy: adminUserName,
      };
      await updateNGOTestimonial(payload).unwrap();
      toast.success("Status updated.");
      refetchNGOTestimonial();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update status.");
    }
  };

  const handleToggleCategory = (typeID) => {
    setSelectedCategories((prev) =>
      prev.includes(typeID) ? prev.filter((id) => id !== typeID) : [...prev, typeID]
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
      } else {
        toast.error(res.message || "Failed to save NGO Category.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong while saving categories.");
    }
  };

  const generateSlug = (text) => text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split('.').pop();
    const slug = formData.ngoNameURL || generateSlug(formData.ngoName) || 'ngo';
    const newFile = new File([file], `${slug}-logo.${ext}`, { type: file.type });
    setFormData(prev => ({ ...prev, ngoLogo: newFile.name }));
    setSelectedFile(newFile);
    setPreviewLogo(URL.createObjectURL(newFile));
  };

  // ---- Documents tab: upload / delete / status handlers ----
  const handleNewDocFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setNewDoc(prev => ({ ...prev, file }));
    if (docErrors.file) setDocErrors(prev => ({ ...prev, file: "" }));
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
    setIsUploadingDoc(true);
    try {
      const ext = newDoc.file.name.split('.').pop();
      const slug = formData.ngoNameURL || generateSlug(formData.ngoName) || 'ngo';
      const renamedFile = new File(
        [newDoc.file],
        `${slug}-${generateSlug(newDoc.name) || 'doc'}.${ext}`,
        { type: newDoc.file.type }
      );
      const uploadData = new FormData();
      uploadData.append('file', renamedFile);
      uploadData.append('folder', 'uploads/onlineImages/NGOImages');
      uploadData.append('fileName', renamedFile.name);
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: uploadData });
      const uploadResult = await uploadRes.json();
      if (!uploadResult.success) {
        toast.error("File upload failed.");
        setIsUploadingDoc(false);
        return;
      }
      const payload = {
        ngoid: parseInt(ngoID),
        customerDocumentType: newDoc.type,
        customerDocumentName: newDoc.type === "Other" ? newDoc.name.trim() : newDoc.type,
        customerDocumentFile: uploadResult.fileName,
        createdBy: adminUserName,
      };
      const res = await saveNGODocument(payload).unwrap();
      if (res.success !== false) {
        toast.success(res.message || "Document uploaded successfully");
        setNewDoc({ type: DOCUMENT_TYPE_OPTIONS[0], name: "", file: null });
        triggerGetNGODocuments(ngoID);
      } else {
        toast.error(res.message || "Failed to save document.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong while uploading the document.");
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
    stateID: { required: true, requiredMessage: "Please select a State." },
    cityID: { required: true, requiredMessage: "Please select a City." },
    ngoLogo: { required: !ngoID, requiredMessage: "Logo is required." },
  };

  const customerValidationRules = {
    customerName: { required: true, requiredMessage: "Customer Name is required." },
    customerMobileNo: { required: true, requiredMessage: "Customer Mobile No is required." },
    customerEmailID: { required: true, requiredMessage: "Customer Email ID is required." },
    customerDOB: { required: true, requiredMessage: "Customer Date of Birth is required." },
    ngoName: { required: true, requiredMessage: "NGO Name (Customer) is required." },
    nitiNo: { required: true, requiredMessage: "NITI No is required." },
  };

  const handleSubmit = async () => {
    const resolvedCustomerData = { ...customerData, ngoName: formData.ngoName.trim() };
    const customerErrors = validateFields(resolvedCustomerData, customerValidationRules);
    const ngoErrors = validateFields(formData, validationRules);
    const formatErrors = {};
    if (resolvedCustomerData.customerMobileNo && !REGEX.MOBILE.test(resolvedCustomerData.customerMobileNo.trim())) {
      formatErrors.customerMobileNo = REGEX_MESSAGES.MOBILE;
    }
    if (resolvedCustomerData.nitiNo && !REGEX.NITI.test(resolvedCustomerData.nitiNo.trim())) {
      formatErrors.nitiNo = REGEX_MESSAGES.NITI;
    }
    if (resolvedCustomerData.customerPanCardNo && !REGEX.PAN.test(resolvedCustomerData.customerPanCardNo.trim())) {
      formatErrors.customerPanCardNo = REGEX_MESSAGES.PAN;
    }
    if (resolvedCustomerData.customerAadharCardNo && !REGEX.AADHAR.test(resolvedCustomerData.customerAadharCardNo.trim())) {
      formatErrors.customerAadharCardNo = REGEX_MESSAGES.AADHAR;
    }
    const dobError = validateDOB(resolvedCustomerData.customerDOB);
    if (dobError) {
      formatErrors.customerDOB = dobError;
    }

    if (Object.keys(customerErrors).length > 0 || Object.keys(ngoErrors).length > 0 || Object.keys(formatErrors).length > 0) {
      setFormErrors({ ...customerErrors, ...ngoErrors, ...formatErrors });
      toast.error("Please fill all required fields correctly.");
      setActiveTab("tab-main");
      return;
    }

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
          customerDOB: resolvedCustomerData.customerDOB,
          CustomerDOB: resolvedCustomerData.customerDOB,
          ngoName: resolvedCustomerData.ngoName.trim(),
          NgoName: resolvedCustomerData.ngoName.trim(),
          nitiNo: resolvedCustomerData.nitiNo.trim(),
          NitiNo: resolvedCustomerData.nitiNo.trim(),
          customerPanCardNo: resolvedCustomerData.customerPanCardNo.trim(),
          CustomerPanCardNo: resolvedCustomerData.customerPanCardNo.trim(),
          customerAadharCardNo: resolvedCustomerData.customerAadharCardNo.trim(),
          CustomerAadharCardNo: resolvedCustomerData.customerAadharCardNo.trim(),
          ActiveStatus: 1,
          createdBy: adminUserName,
          CreatedBy: adminUserName,
        };
        const resCust = await saveCustomer(customerPayload).unwrap();
        if (resCust.success) {
          finalCustomerID = resCust.CustomerID || resCust.customerID || resCust.data?.CustomerID || 0;
        } else {
          toast.error(resCust.message || "Failed to create Customer.");
          return;
        }
      } catch (err) {
        toast.error(err?.data?.message || "Error occurred while saving Customer details.");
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
          customerDOB: resolvedCustomerData.customerDOB,
          CustomerDOB: resolvedCustomerData.customerDOB,
          ngoName: resolvedCustomerData.ngoName.trim(),
          NgoName: resolvedCustomerData.ngoName.trim(),
          nitiNo: resolvedCustomerData.nitiNo.trim(),
          NitiNo: resolvedCustomerData.nitiNo.trim(),
          customerPanCardNo: resolvedCustomerData.customerPanCardNo.trim(),
          CustomerPanCardNo: resolvedCustomerData.customerPanCardNo.trim(),
          customerAadharCardNo: resolvedCustomerData.customerAadharCardNo.trim(),
          CustomerAadharCardNo: resolvedCustomerData.customerAadharCardNo.trim(),
          updatedBy: adminUserName,
          UpdatedBy: adminUserName,
        };
        const resCust = await updateNGOCustomer(customerUpdatePayload).unwrap();
        if (!resCust.success) {
          toast.error(resCust.message || "Failed to update Customer.");
          return;
        }
      } catch (err) {
        toast.error(err?.data?.message || "Error occurred while updating Customer details.");
        return;
      }
    }
    let finalLogoName = formData.ngoLogo;
    if (selectedFile) {
      setIsUploading(true);
      const uploadData = new FormData();
      uploadData.append('file', selectedFile);
      uploadData.append('folder', 'uploads/onlineImages/NGOImages');
      uploadData.append('fileName', selectedFile.name);
      try {
        const res = await fetch('/api/upload', { method: 'POST', body: uploadData });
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
        StateID: parseInt(formData.stateID),
        CityID: parseInt(formData.cityID),
        NGOName: formData.ngoName.trim(),
        NGONameURL: formData.ngoNameURL.trim(),
        NGOLogo: finalLogoName,
        NGOEstablished: formData.ngoEstablished,
        NGOFullAddress: formData.ngoFullAddress,
        NGOFeedback: formData.ngoFeedback,
        NGOtagline: formData.ngoTagline,
        NGODiscription: formData.ngoDiscription,
        DisplayOrder: parseInt(formData.displayOrder) || 0,
        ActiveStatus: parseInt(formData.activeStatus),
        DisplayOnHome: parseInt(formData.displayOnHome),
        DisplayOnEnrollNGOPage: parseInt(formData.displayOnEnrollNGOPage),
        MetaTitle: formData.metaTitle,
        MetaKeywords: formData.metaKeywords,
        MetaDescriptions: formData.metaDescriptions,
        MetaSchema: formData.metaSchema,
      };
      let res;
      if (ngoID) {
        res = await updateNGO({ ...payload, NGOID: parseInt(ngoID), UpdatedBy: adminUserName }).unwrap();
      } else {
        res = await saveNGO({ ...payload, CreatedBy: adminUserName }).unwrap();
      }
      if (res.success) {
        toast.success(res.message || "Saved successfully");
        router.push("/donify-admin/manage-ngo");
      } else {
        toast.error(res.message || "Failed.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong");
    }
  };

  if (isFetching) return <div className="container p-5">Loading...</div>;

  const availableTabs = TAB_LIST.filter(t => !(TABS_REQUIRE_EXISTING_NGO.includes(t.id) && !ngoID));
  const handleTabChange = (id) => setActiveTab(id);

  const TabNavigation = () => {
    const currentIdx = availableTabs.findIndex(t => t.id === activeTab);
    return (
      <div style={{ display: "flex", justifyContent: "flex-start", gap: "10px", marginTop: "20px" }}>
        {currentIdx > 0 && (
          <button
            type="button"
            className="back-btn"
            onClick={() => { setActiveTab(availableTabs[currentIdx - 1].id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          >
            Previous
          </button>
        )}
        {currentIdx < availableTabs.length - 1 && (
          <button
            type="button"
            className="submit-btn"
            style={{ width: "auto", margin: "0" }}
            onClick={() => { setActiveTab(availableTabs[currentIdx + 1].id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          >
            Next
          </button>
        )}
      </div>
    );
  };

  return (
    <main className="add_update container" style={{ padding: "24px" }}>
      <div className="form-box">
        <h1>{ngoID ? "Update" : "Add"} NGO</h1>
        <div className="tabbing_sec">
          <div style={{ display: "flex" }}>
            <ul className="tab-nav">
              {availableTabs.map(t => (
                <li key={t.id} onClick={() => handleTabChange(t.id)} className={activeTab === t.id ? "active" : ""}>
                  {t.label}
                </li>
              ))}
            </ul>
            <ul className="tab-nav" style={{ width: "250px", marginLeft: "auto" }}>
              <div className="submit-back-container" style={{ display: "flex", gap: "10px" }}>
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
                  disabled={isSaving || isUpdating || isUploading || isSavingCustomer || isUpdatingCustomer || isUpdatingNGOCustomer}
                  style={{ padding: "10px 15px", marginTop: "0px" }}
                >
                  {isSaving || isUpdating || isUploading || isSavingCustomer || isUpdatingCustomer || isUpdatingNGOCustomer ? "Saving..." : "Submit"}
                </button>
              </div>
            </ul>
          </div>

          <div className="tab-nav-content">
            {/* ---------------- TAB: NGO Details ---------------- */}
            <div className={`tabs ${activeTab === "tab-main" ? "active" : ""}`}>
              <h2>Customer Information</h2><hr />
              <div className="form-group-row" style={{ display: "flex", gap: "20px", marginTop: "15px" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Customer Name*</label>
                  <input
                    type="text"
                    placeholder="e.g. Rajesh Kumar Sharma"
                    value={customerData.customerName}
                    onChange={e => handleCustomerInput("customerName", e.target.value)}
                  />
                  {formErrors.customerName && <p className="error">{formErrors.customerName}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Customer Email*</label>
                  <input
                    type="email"
                    placeholder="e.g. rajesh.kumar@gmail.com"
                    value={customerData.customerEmailID}
                    onChange={e => handleCustomerInput("customerEmailID", e.target.value)}
                  />
                  {formErrors.customerEmailID && <p className="error">{formErrors.customerEmailID}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Customer Mobile*</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    value={customerData.customerMobileNo}
                    onChange={e => handleCustomerInput("customerMobileNo", e.target.value)}
                  />
                  {formErrors.customerMobileNo && <p className="error">{formErrors.customerMobileNo}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Customer Date of Birth*</label>
                  <input
                    type="date"
                    max={todayISO}
                    value={customerData.customerDOB}
                    onChange={e => handleCustomerInput("customerDOB", e.target.value)}
                    onBlur={() => {
                      const dobError = validateDOB(customerData.customerDOB);
                      setFormErrors(prev => ({ ...prev, customerDOB: dobError || "" }));
                    }}
                  />
                  {formErrors.customerDOB && <p className="error">{formErrors.customerDOB}</p>}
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
                  {formErrors.ngoName && <p className="error">{formErrors.ngoName}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>NITI No*</label>
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="e.g. MH/2015/0123456"
                    value={customerData.nitiNo}
                    onChange={e => handleCustomerInput("nitiNo", e.target.value.toUpperCase())}
                    readOnly={!!ngoID}
                    disabled={!!ngoID}
                    style={ngoID ? { background: "#f5f5f5", cursor: "not-allowed" } : undefined}
                  />
                  {formErrors.nitiNo && <p className="error">{formErrors.nitiNo}</p>}
                </div>
              </div>

              <div className="form-group-row" style={{ display: "flex", gap: "20px", marginTop: "15px", marginBottom: "25px" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Customer PAN Card No</label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="e.g. ABCDE1234F"
                    value={customerData.customerPanCardNo}
                    onChange={e => handleCustomerInput("customerPanCardNo", e.target.value)}
                  />
                  {formErrors.customerPanCardNo && <p className="error">{formErrors.customerPanCardNo}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Customer Aadhar Card No</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    placeholder="e.g. 123456789012"
                    value={customerData.customerAadharCardNo}
                    onChange={e => handleCustomerInput("customerAadharCardNo", e.target.value)}
                  />
                  {formErrors.customerAadharCardNo && <p className="error">{formErrors.customerAadharCardNo}</p>}
                </div>
                <div style={{ flex: 1 }}></div>
              </div>

              <h2>NGO Details</h2><hr />
              <div className="form-group-row" style={{ display: "flex", gap: "20px", marginTop: "15px" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>NGO Name*</label>
                  <input
                    type="text"
                    placeholder="e.g. Helping Hands Foundation"
                    value={formData.ngoName}
                    onChange={e => {
                      const val = e.target.value;
                      handleInput("ngoName", val);
                      if (!ngoID) {
                        handleInput("ngoNameURL", generateSlug(val));
                        handleInput("metaTitle", val ? `${val} | Support NGO and Empower Lives` : "");
                      }
                    }}
                  />
                  {formErrors.ngoName && <p className="error">{formErrors.ngoName}</p>}
                </div>
                <div className="form-group" style={{ display: "none" }}>
                  <label>NGO URL*</label>
                  <input
                    type="text"
                    placeholder="e.g. helping-hands-foundation"
                    value={formData.ngoNameURL}
                    onChange={e => handleInput("ngoNameURL", e.target.value)}
                  />
                  {formErrors.ngoNameURL && <p className="error">{formErrors.ngoNameURL}</p>}
                </div>
                <div className="form-group displayorder" style={{ flex: 1 }}>
                  <label>State*</label>
                  <select
                    value={formData.stateID}
                    onChange={(e) => {
                      handleInput("stateID", e.target.value);
                      handleInput("cityID", "");
                    }}
                  >
                    <option value="">Select State</option>
                    {(stateDropdown?.data || []).map((s) => (
                      <option key={s.StateID} value={s.StateID}>{s.StateName}</option>
                    ))}
                  </select>
                  {formErrors.stateID && <p className="error">{formErrors.stateID}</p>}
                </div>
                <div className="form-group displayorder" style={{ flex: 1 }}>
                  <label>City*</label>
                  <select
                    value={formData.cityID}
                    onChange={(e) => handleInput("cityID", e.target.value)}
                    disabled={!formData.stateID}
                  >
                    <option value="">Select City</option>
                    {(cityDropdown?.data || []).map((c) => (
                      <option key={c.CityID} value={c.CityID}>{c.CityName}</option>
                    ))}
                  </select>
                  {formErrors.cityID && <p className="error">{formErrors.cityID}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>NGO Logo*</label>
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <input type="file" accept="image/*" onChange={handleFileChange} style={{ flex: 1, minWidth: "120px" }} />
                    {previewLogo && (
                      <div style={{ flex: "0 0 40px" }}>
                        <img src={previewLogo} alt="Logo" height={35} style={{ borderRadius: "4px", border: "1px solid #ddd", display: "block" }} />
                      </div>
                    )}
                  </div>
                  <span className="hint-text">(Image Size 200 x 200 Recommended)</span>
                  {formErrors.ngoLogo && <p className="error">{formErrors.ngoLogo}</p>}
                </div>
              </div>

              <div className="form-group-row" style={{ display: "flex", gap: "20px", marginTop: "15px" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>NGO Established (Date)</label>
                  <input
                    type="date"
                    value={formData.ngoEstablished}
                    onChange={e => handleInput("ngoEstablished", e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>NGO Full Address</label>
                  <input
                    type="text"
                    placeholder="e.g. 12, Gandhi Nagar, Andheri East, Mumbai"
                    value={formData.ngoFullAddress}
                    onChange={e => handleInput("ngoFullAddress", e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>NGO Tagline</label>
                  <input
                    type="text"
                    placeholder="e.g. Empowering Lives, Building Futures"
                    value={formData.ngoTagline}
                    onChange={e => handleInput("ngoTagline", e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: "20px", marginTop: "15px" }}>
                <label>Description</label>
                <SunEditor value={formData.ngoDiscription || ""} height="128px" onChange={v => handleInput("ngoDiscription", v)} />
              </div>
              <div className="form-group" style={{ marginBottom: "20px", marginTop: "15px" }}>
                <label>NGo Feedback</label>
                <input type="text" placeholder="e.g. Empowering Lives, Building Futures" value={formData.ngoFeedback} onChange={e => handleInput("ngoFeedback", e.target.value)} />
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
                    <div className="form-group displayorder" >
                      <label>Display Order</label>
                      <input
                        type="number"
                        placeholder="e.g. 1"
                        min="0"
                        value={formData.displayOrder}
                        onChange={e => handleInput("displayOrder", e.target.value)}
                      />
                    </div>
                  )}
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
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

                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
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
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <input
                      type="checkbox"
                      id="chkDisplayOnEnrollNGOPage"
                      checked={formData.displayOnEnrollNGOPage === 1}
                      onChange={(e) =>
                        handleInput("displayOnEnrollNGOPage", e.target.checked ? 1 : 0)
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
                  <h2 style={{ marginTop: "25px" }}>Only for SEO Purpose</h2><hr />
                  {[
                    { field: "metaTitle", label: "Meta Title", placeholder: "e.g. Helping Hands Foundation | Support NGO and Empower Lives" },
                    { field: "metaKeywords", label: "Meta Keywords", placeholder: "e.g. donate, NGO, charity, helpinghandsfindia" },
                    { field: "metaDescriptions", label: "Meta Descriptions", placeholder: "e.g. Helping Hands Foundation works for the upliftment of underprivileged communities across India." },
                    { field: "metaSchema", label: "Meta Schema", placeholder: "e.g. {\"@context\": \"https://schema.org\", \"@type\": \"NGO\"}" },
                  ].map(({ field, label, placeholder }) => (
                    <div className="form-group" key={field}>
                      <label className="block-label">{label}</label>
                      <input type="text" placeholder={placeholder} value={formData[field]} onChange={e => handleInput(field, e.target.value)} />
                    </div>
                  ))}
                </>
              )}

              <TabNavigation />
            </div>

            {/* ---------------- TAB: Bank Details ---------------- */}
            <div className={`tabs ${activeTab === "tab-bank" ? "active" : ""}`}>
              <h2>Bank Details</h2><hr />
              <div className="form-group-row" style={{ display: "flex", gap: "20px", marginTop: "15px" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Bank Name*</label>
                  <input
                    type="text"
                    placeholder="e.g. State Bank of India"
                    value={bankData.bankName}
                    onChange={e => handleBankInput("bankName", e.target.value)}
                  />
                  {bankErrors.bankName && <p className="error">{bankErrors.bankName}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Account Holder Name*</label>
                  <input
                    type="text"
                    placeholder="e.g. Helping Hands Foundation"
                    value={bankData.bankAccountHolderName}
                    onChange={e => handleBankInput("bankAccountHolderName", e.target.value)}
                  />
                  {bankErrors.bankAccountHolderName && <p className="error">{bankErrors.bankAccountHolderName}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Account Holder Mobile*</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    value={bankData.bankAccountHolderMobile}
                    onChange={e => handleBankInput("bankAccountHolderMobile", e.target.value)}
                  />
                  {bankErrors.bankAccountHolderMobile && <p className="error">{bankErrors.bankAccountHolderMobile}</p>}
                </div>
              </div>

              <div className="form-group-row" style={{ display: "flex", gap: "20px", marginTop: "15px" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Account Number*</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={18}
                    placeholder="e.g. 000123456789"
                    value={bankData.bankAccountNumber}
                    onChange={e => handleBankInput("bankAccountNumber", e.target.value)}
                  />
                  {bankErrors.bankAccountNumber && <p className="error">{bankErrors.bankAccountNumber}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>IFSC Code*</label>
                  <input
                    type="text"
                    maxLength={11}
                    placeholder="e.g. SBIN0001234"
                    value={bankData.bankIFSCCode}
                    onChange={e => handleBankInput("bankIFSCCode", e.target.value)}
                  />
                  {bankErrors.bankIFSCCode && <p className="error">{bankErrors.bankIFSCCode}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Branch Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Andheri East Branch"
                    value={bankData.bankBranchName}
                    onChange={e => handleBankInput("bankBranchName", e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group-row" style={{ display: "flex", gap: "20px", marginTop: "15px" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Cancelled Cheque</label>
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <input type="file" accept="image/*" onChange={handleBankChequeChange} style={{ flex: 1, minWidth: "120px" }} />
                    {bankChequePreview && (
                      <div style={{ flex: "0 0 40px" }}>
                        <img src={bankChequePreview} alt="Cheque" height={35} style={{ borderRadius: "4px", border: "1px solid #ddd", display: "block" }} />
                      </div>
                    )}
                  </div>
                </div>
                {!isFrontend && (
                  <div className="form-group-row statusac" style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1 }}>
                    <input
                      type="checkbox"
                      id="chkBankActiveStatus"
                      checked={bankData.bankActiveStatus === 1}
                      onChange={e => handleBankInput("bankActiveStatus", e.target.checked ? 1 : 0)}
                    />
                    <label htmlFor="chkBankActiveStatus">Bank Details Active</label>
                  </div>
                )}
                <div style={{ flex: 1 }}></div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "15px", marginBottom: "15px" }}>
                <button
                  type="button"
                  onClick={handleSaveBankDetails}
                  disabled={isSavingBank}
                  style={{ padding: "6px 14px", background: "#008e96", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" }}
                >
                  {isSavingBank ? "Updating..." : "Update Bank Details"}
                </button>
              </div>

              <TabNavigation />
            </div>

            {/* ---------------- TAB: Documents ---------------- */}
            <div className={`tabs ${activeTab === "tab-documents" ? "active" : ""}`}>
              <h2>Documents</h2><hr />
              <div
                style={{
                  display: "flex",
                  gap: "20px",
                  alignItems: "flex-end",
                  flexWrap: "wrap",
                  marginTop: "15px",
                  marginBottom: "20px",
                  alignItems: "center"
                }}
              >
                <div className="form-group" style={{ minWidth: "180px" }}>
                  <label style={{ fontSize: "12px", textTransform: "uppercase", color: "#777" }}>Select Type</label>
                  <select
                    value={newDoc.type}
                    onChange={e => {
                      setNewDoc(prev => ({ ...prev, type: e.target.value }));
                      if (docErrors.type) setDocErrors(prev => ({ ...prev, type: "" }));
                    }}
                    style={{ width: "100%", height: "38px", padding: "4px 8px" }}
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  {docErrors.type && <p className="error">{docErrors.type}</p>}
                </div>

                <div className="form-group" style={{ minWidth: "220px" }}>
                  <label style={{ fontSize: "12px", textTransform: "uppercase", color: "#777" }}>Upload Docs</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={handleNewDocFileChange}
                    style={{ width: "100%" }}
                  />
                  {docErrors.file && <p className="error">{docErrors.file}</p>}
                </div>
                <div className="form-group" style={{ minWidth: "220px", flex: 1 }}>
                  {newDoc.type === "Other" && (
                    <>
                      <label style={{ fontSize: "12px", textTransform: "uppercase", color: "#777" }}>Enter Document Name</label>
                      <input
                        type="text"
                        list="ngo-doc-name-suggestions"
                        placeholder="Enter Document Name"
                        value={newDoc.name}
                        onChange={e => {
                          setNewDoc(prev => ({ ...prev, name: e.target.value }));
                          if (docErrors.name) setDocErrors(prev => ({ ...prev, name: "" }));
                        }}
                        style={{ width: "100%", height: "38px", padding: "4px 10px" }}
                      />
                      <datalist id="ngo-doc-name-suggestions">
                        {[...new Set(ngoDocuments.map(d => d.name).filter(Boolean))].map(n => (
                          <option key={n} value={n} />
                        ))}
                      </datalist>
                    </>
                  )}
                </div>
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
                <p style={{ color: "#888", textAlign: "center" }}>No documents uploaded yet.</p>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 0fr))",
                    gap: "16px",
                    marginBottom: "20px",
                  }}
                >
                  {ngoDocuments.map((doc) => {
                    const status = DOCUMENT_STATUS[doc.status] || DOCUMENT_STATUS[1];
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
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <FileIcon />
                          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                            {fileUrl && (
                              <a href={fileUrl} target="_blank" rel="noreferrer" title="View" style={{ color: "#444", display: "flex" }}>
                                <EyeIcon />
                              </a>
                            )}
                            <div style={{ position: "relative" }}>
                              <button
                                type="button"
                                onClick={() => toggleStatusMenu(doc)}
                                title="More"
                                style={{ background: "none", border: "none", cursor: "pointer", color: "#444", display: "flex" }}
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
                                  {STATUS_OPTIONS.map(val => (
                                    <label
                                      key={val}
                                      style={{ display: "flex", alignItems: "center", gap: "8px", padding: "4px 2px", cursor: "pointer", fontSize: "13px" }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={pendingStatus === val}
                                        onChange={() => setPendingStatus(val)}
                                      />
                                      {DOCUMENT_STATUS[val].label}
                                    </label>
                                  ))}
                                  <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                                    <button
                                      type="button"
                                      onClick={() => handleApplyStatus(doc)}
                                      disabled={isUpdatingStatus}
                                      style={{ flex: 1, padding: "6px 0", background: "#101828", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}
                                    >
                                      {isUpdatingStatus ? "..." : "Apply"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteDocument(doc)}
                                      style={{ padding: "6px 10px", background: "#fdd8d6", color: "#b3261e", border: "none", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}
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
                        <div style={{ marginTop: "10px", fontWeight: 600, fontSize: "14px", color: "#222" }}>
                          {doc.name || doc.type}
                        </div>
                        <div style={{ fontSize: "12px", color: "#888", marginTop: "4px" }}>
                          Created On: {formatDocDate(doc.createdOn)} By {doc.createdBy || "—"}
                        </div>
                        {doc.updatedOn && (
                          <div style={{ fontSize: "12px", color: "#888" }}>
                            Updated On: {formatDocDate(doc.updatedOn)} By {doc.updatedBy || "—"}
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
              <TabNavigation />
            </div>
            {/* ---------------- TAB: NGO Category (dummy) ---------------- */}
            <div className={`tabs ${activeTab === "tab-category" ? "active" : ""}`}>
              <h2>NGO Category</h2><hr />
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
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "15px", marginBottom: "15px" }}>
                <button
                  type="button"
                  onClick={handleSaveCategories}
                  disabled={isSavingCategories}
                  style={{ padding: "6px 14px", background: "#008e96", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" }}
                >
                  {isSavingCategories ? "Saving..." : "Save Category"}
                </button>
              </div>
              <TabNavigation />
            </div>
            {/* ---------------- TAB: NGO Gallery (dummy) ---------------- */}
            <div className={`ngo-gallery tabs ${activeTab === "tab-gallery" ? "active" : ""}`}>
              <h2>NGO Gallery</h2><hr />
              <div style={{ marginBottom: "20px", padding: "15px", border: "1px solid #e5e5e5", borderRadius: "6px", background: "#fafafa" }}>
                <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                  <div className="form-group" style={{ flex: 2, maxWidth: "400px" }}>
                    <label>Gallery Image{!galleryEditID ? "*" : ""}</label>
                    <input
                      type="file"
                      ref={galleryFileInputRef}
                      accept="image/*"
                      onChange={handleGalleryFileChange}
                      style={{ width: "100%" }}
                    />
                    {galleryErrors.ngoGalleryImage && <p className="error">{galleryErrors.ngoGalleryImage}</p>}
                  </div>
                  {galleryEditID && (
                    <div className="form-group" style={{ flex: "0 0 120px" }}>
                      <label>Display Order</label>
                      <input
                        type="number"
                        min="0"
                        value={galleryDisplayOrder}
                        onChange={e => setGalleryDisplayOrder(e.target.value)}
                        style={{ width: "100%", height: "38px", padding: "4px 8px" }}
                      />
                    </div>
                  )}
                  {galleryPreview && (
                    <div style={{ flex: "0 0 60px" }}>
                      <img src={galleryPreview} alt="Preview" height={45} style={{ borderRadius: "4px", border: "1px solid #ddd", display: "block" }} />
                    </div>
                  )}
                  <div style={{ flex: "0 0 180px", display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      className="submit-btn"
                      onClick={handleSaveNGOGallery}
                      disabled={isSavingGallery || isUpdatingGallery || isUploadingGallery}
                      style={{ width: "100%", padding: "8px 10px", fontSize: "13px", margin: 0, marginTop: "22px" }}
                    >
                      {isSavingGallery || isUpdatingGallery || isUploadingGallery
                        ? "Saving..."
                        : galleryEditID ? "Update Item" : "+ Add Item"}
                    </button>
                    {galleryEditID && (
                      <button
                        type="button"
                        onClick={resetGalleryForm}
                        style={{ padding: "8px 10px", fontSize: "13px", background: "#eee", border: "none", borderRadius: "4px", cursor: "pointer" }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
              {(ngoGalleryResponse?.data?.length > 0) && (
                <table style={{ width: "50%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      {["#", "Preview", "Display Order", "Active", "Actions"].map(h => (
                        <th key={h} style={{ padding: "8px", border: "1px solid #ddd", background: "#f1f1f1", textAlign: "center" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ngoGalleryResponse.data.map((rawItem, i) => {
                      const item = normalizeGalleryItem(rawItem);
                      return (
                        <tr key={item.id ?? i}>
                          <td style={{ padding: "6px", border: "1px solid #ddd" }}>{i + 1}</td>
                          <td style={{ padding: "6px", border: "1px solid #ddd" }}>
                            <img
                              src={`/uploads/onlineImages/NGOImages/${item.image}`}
                              alt="gallery"
                              width={60}
                              height={45}
                              style={{ borderRadius: "4px", objectFit: "cover" }}
                              onError={e => { e.target.src = ""; }}
                            />
                          </td>
                          <td style={{ padding: "6px", border: "1px solid #ddd" }}>{item.displayOrder ?? "-"}</td>
                          <td style={{ padding: "6px", border: "1px solid #ddd", textAlign: "center" }}>
                            <label style={{ display: "inline-flex", alignItems: "center", cursor: "pointer" }}>
                              <input
                                type="checkbox"
                                checked={item.activeStatus === 1}
                                disabled={isTogglingGalleryStatus}
                                onChange={() => handleToggleGalleryStatus(rawItem)}
                              />
                            </label>
                          </td>
                          <td style={{ padding: "6px", border: "1px solid #ddd" }}>
                            <div style={{ display: "flex", gap: "8px" }}>
                              <button type="button" onClick={() => handleEditGalleryClick(rawItem)} style={{ padding: "4px 10px", background: "#101828", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}>
                                Edit
                              </button>
                              <button type="button" onClick={() => handleDeleteGalleryItem(rawItem)} disabled={isDeletingGallery} style={{ padding: "4px 10px", background: "#fdd8d6", color: "#b3261e", border: "none", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}>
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
            <div className={`tabs ${activeTab === "tab-other" ? "active" : ""}`}>
              <h2>NGO Other Data</h2><hr />

              <div className="form-group-row" style={{ display: "flex", gap: "20px", marginTop: "15px", justifyContent: "center", alignItems: "center" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Type*</label>
                  <select
                    value={testimonialForm.ngoTestimonialType}
                    onChange={(e) => handleTestimonialInput("ngoTestimonialType", e.target.value)}
                  >
                    <option value="">Select Type</option>
                    {NGO_TESTIMONIAL_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  {testimonialErrors.ngoTestimonialType && <p className="error">{testimonialErrors.ngoTestimonialType}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Name*</label>
                  <input
                    type="text"
                    placeholder="e.g. Rajesh Kumar"
                    value={testimonialForm.ngoTestimonialName}
                    onChange={(e) => handleTestimonialInput("ngoTestimonialName", e.target.value)}
                  />
                  {testimonialErrors.ngoTestimonialName && <p className="error">{testimonialErrors.ngoTestimonialName}</p>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>City</label>
                  <input
                    type="text"
                    placeholder="e.g. Mumbai"
                    value={testimonialForm.ngoTestimonialCityName}
                    onChange={(e) => handleTestimonialInput("ngoTestimonialCityName", e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ flex: 2, maxWidth: "400px" }}>
                  <label>Image</label>
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <input
                      type="file"
                      ref={testimonialFileInputRef}
                      accept="image/*"
                      onChange={handleTestimonialImageChange}
                      style={{ flex: 1 }}
                    />
                    {testimonialImagePreview && (
                      <img src={testimonialImagePreview} alt="Preview" height={40} style={{ borderRadius: "4px", border: "1px solid #ddd" }} />
                    )}
                  </div>
                </div>
              </div>

              <div className="form-group-row" style={{ display: "flex", gap: "20px", marginTop: "15px" }}>
                <div className="form-group" style={{ flex: 2 }}>
                  <label>Description</label>
                  <input
                    type="text"
                    placeholder="e.g. Great experience donating through this NGO"
                    value={testimonialForm.ngoTestimonialDescription}
                    onChange={(e) => handleTestimonialInput("ngoTestimonialDescription", e.target.value)}
                  />
                </div>
                <div className="form-group displayorder" style={{ flex: 1 }}>
                  <label>Display Order</label>
                  <input
                    type="number"
                    min="0"
                    value={testimonialForm.displayOrder}
                    onChange={(e) => handleTestimonialInput("displayOrder", e.target.value)}
                  />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <input
                    type="checkbox"
                    id="chkTestimonialActive"
                    checked={testimonialForm.activeStatus === 1}
                    onChange={(e) => handleTestimonialInput("activeStatus", e.target.checked ? 1 : 0)}
                  />
                  <label htmlFor="chkTestimonialActive">Status (Active/Inactive)</label>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "15px", marginBottom: "20px", gap: "8px" }}>
                <button
                  type="button"
                  onClick={handleSaveTestimonial}
                  disabled={isSavingTestimonialForm}
                  style={{ padding: "8px 16px", background: testimonialEditID ? "#008e96" : "#d56a0f", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" }}
                >
                  {isSavingTestimonialForm ? "Saving..." : testimonialEditID ? "Update Item" : "+ Add Item"}
                </button>
                {testimonialEditID && (
                  <button
                    type="button"
                    onClick={resetTestimonialForm}
                    style={{ padding: "8px 16px", background: "#eee", border: "none", borderRadius: "4px", cursor: "pointer" }}
                  >
                    Cancel
                  </button>
                )}
              </div>

              {(ngoTestimonialResponse?.data?.length > 0) && (
                <table style={{ width: "60%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      {["#", "Type", "Name", "City", "Description", "Display Order", "Image", "Active", "Action"].map((h) => (
                        <th key={h} style={thStyle}>{h}</th>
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
                                style={{ borderRadius: "4px", objectFit: "cover" }}
                                onError={(e) => { e.target.src = ""; }}
                              />
                            )}
                          </td>
                          <td style={{ ...tdStyle, textAlign: "center" }}>
                            <input
                              type="checkbox"
                              checked={t.activeStatus === 1}
                              onChange={() => handleToggleTestimonialStatus(rawItem)}
                            />
                          </td>
                          <td style={{ ...tdStyle, textAlign: "center" }}>
                            <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                              <button type="button" onClick={() => handleEditTestimonialClick(rawItem)} style={{ padding: "4px 10px", background: "#101828", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}>
                                Edit
                              </button>
                              <button type="button" onClick={() => handleDeleteTestimonialItem(rawItem)} style={{ padding: "4px 10px", background: "#fdd8d6", color: "#b3261e", border: "none", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}>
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
          </div>
        </div>
      </div>
    </main>
  );
}