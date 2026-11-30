"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import SunEditor from "@/components/backendcomponents/SunEditor";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import {
  useGetNGOFundByIDQuery,
  useSaveNGOFundMutation,
  useUpdateNGOFundMutation,
} from "@/store/backendSlice/ngoFundAPISlice";
import { useGetAllNGOTypeForDropdownQuery } from "@/store/backendSlice/ngoTypeAPISlice";
import {
  useGetNGOFundFaqByIDQuery,
  useSaveNGOFundFaqsMutation,
} from "@/store/backendSlice/ngoFundFaqAPISlice";
import {
  useGetNGOFundGalleryQuery,
  useSaveNGOFundGalleryMutation,
  useUpdateNGOFundGalleryMutation,
  useDeleteNGOFundGalleryByIDMutation,
  useUpdateNGOFundGalleryStatusByIDMutation,
} from "@/store/backendSlice/ngoFundGalleryAPISlice";
import {
  useGetAllNGOForDropdownQuery,
  useGetNGOByIDQuery,
} from "@/store/backendSlice/ngoAPISlice";
import { useGetCustomerByIDQuery } from "@/store/backendSlice/customerAPISlice";
import { useEmailSender } from "@/utils/email";
import { validateFields } from "@/utils/validateFields";
import Loader from "@/components/frontendcomponents/atoms/Loader";

const UPLOAD_FOLDER = "uploads/onlineImages/NGOFundImages";

const getImageUrl = (fileName) => {
  if (!fileName) return null;
  if (
    fileName.startsWith("blob:") ||
    fileName.startsWith("data:") ||
    fileName.startsWith("http://") ||
    fileName.startsWith("https://")
  ) {
    return fileName;
  }
  const clean = String(fileName)
    .replace(/^\/+/, "")
    .replace(/^(uploads\/)?onlineImages\/NGOFundImages\//i, "");
  return `/uploads/onlineImages/NGOFundImages/${clean}`;
};

const getGalleryMediaUrl = (fileName) => {
  if (!fileName) return null;
  if (
    fileName.startsWith("blob:") ||
    fileName.startsWith("data:") ||
    fileName.startsWith("http://") ||
    fileName.startsWith("https://")
  ) {
    return fileName;
  }
  const clean = String(fileName)
    .replace(/^\/+/, "")
    .replace(/^(uploads\/)?onlineImages\/NGOFundImages\//i, "");
  return `/uploads/onlineImages/NGOFundImages/${clean}`;
};

const isGalleryVideo = (fileName) =>
  /\.(mp4|webm|ogg|mov|m4v|avi|mkv)(?:[?#].*)?$/i.test(fileName || "");

const BANNER_FIELDS = [
  { field: "ngoFundBanner1", label: "Banner 1" },
  { field: "ngoFundBanner2", label: "Banner 2" },
  { field: "ngoFundBanner3", label: "Banner 3" },
  { field: "ngoFundBanner4", label: "Banner 4" },
  { field: "ngoFundBanner5", label: "Banner 5" },
];

const TAB_LIST = [
  { id: "tab-main", label: "NGO Fund Data" },
  { id: "tab-faq", label: "FAQs" },
  { id: "tab-gallery", label: "NGO Fund Gallery" },
];

const emptyFaqRow = {
  ngoFundFaqQuestion: "",
  ngoFundFaqAnswer: "",
};

const thStyle = {
  padding: "8px",
  border: "1px solid #ddd",
  background: "#f1f1f1",
  textAlign: "left",
};
const tdStyle = { padding: "6px", border: "1px solid #ddd" };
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

const getTodayDate = () => new Date().toISOString().split("T")[0];

export default function AddUpdNGOFundraiser() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ngoFundID = searchParams.get("ID");
  const adminUserName =
    useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";
  const { sendEmail } = useEmailSender();

  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace("#", "");
      if (
        TAB_LIST.some((t) => t.id === hash) &&
        (ngoFundID || !["tab-faq", "tab-gallery"].includes(hash))
      ) {
        return hash;
      }
    }
    return "tab-main";
  });

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(
    undefined,
    {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000, // 3 minutes
      skipPollingIfUnfocused: true,
    },
  );
  const { data: ngoDropdown, isLoading: isNgoLoading } =
    useGetAllNGOForDropdownQuery();

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady =
    isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const {
    data: fundResponse,
    isSuccess,
    isLoading: isFetching,
  } = useGetNGOFundByIDQuery(ngoFundID, {
    skip: !ngoFundID,
    refetchOnMountOrArgChange: true,
  });
  const { data: ngoTypeDropdown, isLoading: isTypeLoading } =
    useGetAllNGOTypeForDropdownQuery();
  const { data: faqResponse, refetch: refetchFaqs } = useGetNGOFundFaqByIDQuery(
    ngoFundID,
    { skip: !ngoFundID, refetchOnMountOrArgChange: true },
  );
  const { data: ngoFundGalleryResponse, refetch: refetchNGOFundGallery } =
    useGetNGOFundGalleryQuery(ngoFundID, {
      skip: !ngoFundID,
      refetchOnMountOrArgChange: true,
    });

  const [saveNGOFund, { isLoading: isSaving }] = useSaveNGOFundMutation();
  const [updateNGOFund, { isLoading: isUpdating }] = useUpdateNGOFundMutation();
  const [saveNGOFundFaqs, { isLoading: isSavingFaqs }] =
    useSaveNGOFundFaqsMutation();
  const [saveNGOFundGallery, { isLoading: isSavingGallery }] =
    useSaveNGOFundGalleryMutation();
  const [updateNGOFundGallery, { isLoading: isUpdatingGallery }] =
    useUpdateNGOFundGalleryMutation();
  const [deleteNGOFundGallery, { isLoading: isDeletingGallery }] =
    useDeleteNGOFundGalleryByIDMutation();
  const [updateNGOFundGalleryStatus, { isLoading: isUpdatingGalleryStatus }] =
    useUpdateNGOFundGalleryStatusByIDMutation();

  const [formData, setFormData] = useState({
    ngoid: "",
    ngoTypeID: "",
    ngoFundName: "",
    ngoFundNameURL: "",
    TotalNGODonations: 0,
    TotalNGOFundsRaised: 0,
    ngoFundStartDate: "",
    ngoFundEndDate: "",
    ngoFundImage: "",
    ngoFundBanner1: "",
    ngoFundBanner2: "",
    ngoFundBanner3: "",
    ngoFundBanner4: "",
    ngoFundBanner5: "",
    ngoFundDescription: "",
    displayOrder: 0,
    activeStatus: 1,
    displayOnRasing: 0,
    displayOnMonthly: 0,
    displayOnHome: 0,
    metaTitle: "",
    metaKeywords: "",
    metaDescriptions: "",
    metaSchema: "",
  });
  const { data: selectedNgoResponse } = useGetNGOByIDQuery(formData.ngoid, {
    skip: !formData.ngoid,
  });
  const selectedNgoCustomerID = selectedNgoResponse?.data?.CustomerID || 0;
  const { data: selectedNgoCustomerResponse } = useGetCustomerByIDQuery(
    selectedNgoCustomerID,
    { skip: !selectedNgoCustomerID },
  );

  const [formErrors, setFormErrors] = useState({});
  const [previews, setPreviews] = useState({
    ngoFundImage: null,
    ngoFundBanner1: null,
    ngoFundBanner2: null,
    ngoFundBanner3: null,
    ngoFundBanner4: null,
    ngoFundBanner5: null,
  });
  const [selectedFiles, setSelectedFiles] = useState({
    ngoFundImage: null,
    ngoFundBanner1: null,
    ngoFundBanner2: null,
    ngoFundBanner3: null,
    ngoFundBanner4: null,
    ngoFundBanner5: null,
  });
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [faqRows, setFaqRows] = useState([emptyFaqRow]);
  const [galleryEditID, setGalleryEditID] = useState(null);
  const [galleryName, setGalleryName] = useState("");
  const [galleryEditImage, setGalleryEditImage] = useState("");
  const [galleryDisplayOrder, setGalleryDisplayOrder] = useState(0);
  const [galleryFile, setGalleryFile] = useState(null);
  const [galleryPreview, setGalleryPreview] = useState(null);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [galleryErrors, setGalleryErrors] = useState({});

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn)
      router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading) {
      if (
        ngoFundID ? pagePermission.CanWrite !== 1 : pagePermission.CanAdd !== 1
      ) {
        toast.error(
          `You do not have permission to ${ngoFundID ? "update" : "add"} records.`,
        );
        router.push("/donify-admin/dashboard");
      }
    }
  }, [isPermissionsReady, pagePermission, ngoFundID, router]);

  useEffect(() => {
    if (isSuccess && fundResponse?.data) {
      const d = fundResponse.data;
      setFormData({
        ngoid: d.NGOID ?? d.ngoid ?? "",
        ngoTypeID: d.NGOTypeID ?? "",
        ngoFundName: d.NGOFundName || "",
        ngoFundNameURL: d.NGOFundNameURL || "",
        TotalNGODonations: d.TotalNGODonations || 0,
        TotalNGOFundsRaised: d.TotalNGOFundsRaised || 0,
        ngoFundStartDate: d.NGOFundStartDate
          ? d.NGOFundStartDate.split("T")[0]
          : "",
        ngoFundEndDate: d.NGOFundEndDate ? d.NGOFundEndDate.split("T")[0] : "",
        ngoFundImage: d.NGOFundImage || "",
        ngoFundBanner1: d.NGOFundBanner1 || "",
        ngoFundBanner2: d.NGOFundBanner2 || "",
        ngoFundBanner3: d.NGOFundBanner3 || "",
        ngoFundBanner4: d.NGOFundBanner4 || "",
        ngoFundBanner5: d.NGOFundBanner5 || "",
        ngoFundDescription: d.NGOFundDescription || "",
        displayOrder: d.DisplayOrder ?? 0,
        activeStatus: d.ActiveStatus ?? 1,
        displayOnRasing: d.DisplayOnRasing ?? 0,
        displayOnMonthly: d.DisplayOnMonthly ?? 0,
        displayOnHome: d.DisplayOnHome ?? 0,
        metaTitle: d.MetaTitle || "",
        metaKeywords: d.MetaKeywords || "",
        metaDescriptions: d.MetaDescriptions || "",
        metaSchema: d.MetaSchema || "",
      });
      setPreviews({
        ngoFundImage: getImageUrl(d.NGOFundImage),
        ngoFundBanner1: getImageUrl(d.NGOFundBanner1),
        ngoFundBanner2: getImageUrl(d.NGOFundBanner2),
        ngoFundBanner3: getImageUrl(d.NGOFundBanner3),
        ngoFundBanner4: getImageUrl(d.NGOFundBanner4),
        ngoFundBanner5: getImageUrl(d.NGOFundBanner5),
      });
    }
  }, [isSuccess, fundResponse]);

  useEffect(() => {
    if (
      faqResponse?.data &&
      Array.isArray(faqResponse.data) &&
      faqResponse.data.length > 0
    ) {
      setFaqRows(
        faqResponse.data.map((d) => ({
          ngoFundFaqQuestion:
            d.NGOFundFaqQuestion || d.ngoFundFaqQuestion || "",
          ngoFundFaqAnswer: d.NGOFundFaqAnswer || d.ngoFundFaqAnswer || "",
        })),
      );
    }
  }, [faqResponse]);

  useEffect(() => {
    if (!galleryPreview?.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(galleryPreview);
  }, [galleryPreview]);

  const handleInput = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const generateSlug = (text) =>
    (text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-");

  const handleFileChange = (e, field) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop();
    const slug =
      generateSlug(formData.ngoFundNameURL) ||
      generateSlug(formData.ngoFundName) ||
      "ngo-fund";
    const suffix = field.replace("ngoFund", "").toLowerCase();
    const newFile = new File([file], `${slug}-${suffix}.${ext}`, {
      type: file.type,
    });
    setFormData((prev) => ({ ...prev, [field]: newFile.name }));
    setSelectedFiles((prev) => ({ ...prev, [field]: newFile }));
    setPreviews((prev) => ({ ...prev, [field]: URL.createObjectURL(newFile) }));
  };

  const handleRemoveBanner = (field) => {
    setFormData((prev) => ({ ...prev, [field]: "" }));
    setSelectedFiles((prev) => ({ ...prev, [field]: null }));
    setPreviews((prev) => ({ ...prev, [field]: null }));
  };

  const resetGalleryForm = () => {
    setGalleryEditID(null);
    setGalleryName("");
    setGalleryEditImage("");
    setGalleryDisplayOrder(0);
    setGalleryFile(null);
    setGalleryPreview(null);
    setGalleryErrors({});
  };

  const handleGalleryFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const isImage =
      file.type.startsWith("image/") ||
      /\.(avif|bmp|gif|jpe?g|png|svg|tiff?|webp)$/i.test(file.name);
    const isVideo = file.type.startsWith("video/") || isGalleryVideo(file.name);
    if (!isImage && !isVideo) {
      setGalleryErrors((prev) => ({
        ...prev,
        media: "Please select an image or video file.",
      }));
      return;
    }

    const extension = file.name.split(".").pop();
    const slug =
      generateSlug(galleryName) ||
      generateSlug(formData.ngoFundNameURL) ||
      "ngo-fund";
    const newFile = new File(
      [file],
      `${slug}-gallery-${Date.now()}.${extension}`,
      { type: file.type },
    );
    setGalleryFile(newFile);
    setGalleryPreview(URL.createObjectURL(newFile));
    setGalleryErrors((prev) => ({ ...prev, media: "" }));
  };

  const normalizeGalleryItem = (item) => ({
    id:
      item?.NGOFundGalleryID ??
      item?.ngoFundGalleryID ??
      item?.NgoFundGalleryID ??
      item?.id ??
      null,
    name:
      item?.NGOFundGalleryName ??
      item?.ngoFundGalleryName ??
      item?.NgoFundGalleryName ??
      "",
    media:
      item?.NGOFundGalleryImage ??
      item?.ngoFundGalleryImage ??
      item?.NgoFundGalleryImage ??
      "",
    displayOrder: item?.DisplayOrder ?? item?.displayOrder ?? 0,
    activeStatus: item?.ActiveStatus ?? item?.activeStatus ?? 1,
  });

  const handleEditGalleryItem = (rawItem) => {
    const item = normalizeGalleryItem(rawItem);
    setGalleryEditID(item.id);
    setGalleryName(item.name);
    setGalleryEditImage(item.media);
    setGalleryDisplayOrder(item.displayOrder);
    setGalleryFile(null);
    setGalleryPreview(getGalleryMediaUrl(item.media));
    setGalleryErrors({});
  };

  const handleSaveGalleryItem = async () => {
    if (!ngoFundID) {
      toast.error("Please save the fundraiser before adding gallery items.");
      return;
    }

    const errors = {};
    if (!galleryName.trim()) errors.name = "Gallery name is required.";
    if (!galleryFile && !galleryEditImage)
      errors.media = "Please select an image or video.";
    if (Object.keys(errors).length) {
      setGalleryErrors(errors);
      return;
    }

    let mediaFileName = galleryEditImage;
    if (galleryFile) {
      setIsUploadingGallery(true);
      try {
        const uploadData = new FormData();
        uploadData.append("file", galleryFile);
        uploadData.append("folder", UPLOAD_FOLDER);
        uploadData.append("fileName", galleryFile.name);
        const uploadResponse = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        const uploadResult = await uploadResponse.json();
        if (!uploadResponse.ok || !uploadResult.success) {
          toast.error(uploadResult.message || "Gallery media upload failed.");
          return;
        }
        mediaFileName = uploadResult.fileName;
      } catch {
        toast.error("Gallery media upload failed.");
        return;
      } finally {
        setIsUploadingGallery(false);
      }
    }

    const payload = {
      ngoFundID: Number(ngoFundID),
      ngoFundGalleryName: galleryName.trim(),
      ngoFundGalleryImage: mediaFileName,
      updatedBy: adminUserName,
    };
    try {
      const response = galleryEditID
        ? await updateNGOFundGallery({
            ...payload,
            ngoFundGalleryID: Number(galleryEditID),
            displayOrder: Number(galleryDisplayOrder) || 0,
          }).unwrap()
        : await saveNGOFundGallery(payload).unwrap();
      if (response?.success === false) {
        toast.error(response.message || "Gallery item could not be saved.");
        return;
      }
      toast.success(
        response?.message ||
          (galleryEditID ? "Gallery item updated." : "Gallery item added."),
      );
      resetGalleryForm();
      refetchNGOFundGallery();
    } catch (error) {
      toast.error(error?.data?.message || "Gallery item could not be saved.");
    }
  };

  const handleToggleGalleryStatus = async (rawItem) => {
    const item = normalizeGalleryItem(rawItem);
    if (!item.id) {
      toast.error("Cannot update status: gallery item ID is missing.");
      return;
    }
    const nextStatus = Number(item.activeStatus) === 1 ? "Inactive" : "Active";
    if (
      !window.confirm(`Do you want to set this gallery item to ${nextStatus}?`)
    )
      return;
    try {
      const response = await updateNGOFundGalleryStatus(item.id).unwrap();
      if (response?.success === false) {
        toast.error(response.message || "Gallery status could not be updated.");
        return;
      }
      toast.success(response?.message || "Gallery status updated.");
      refetchNGOFundGallery();
    } catch (error) {
      toast.error(
        error?.data?.message || "Gallery status could not be updated.",
      );
    }
  };

  const handleDeleteGalleryItem = async (rawItem) => {
    const item = normalizeGalleryItem(rawItem);
    if (!item.id) {
      toast.error("Cannot delete: gallery item ID is missing.");
      return;
    }
    if (!window.confirm("Delete this gallery item?")) return;
    try {
      const response = await deleteNGOFundGallery(item.id).unwrap();
      if (response?.success === false) {
        toast.error(response.message || "Gallery item could not be deleted.");
        return;
      }
      toast.success(response?.message || "Gallery item deleted.");
      if (galleryEditID === item.id) resetGalleryForm();
      refetchNGOFundGallery();
    } catch (error) {
      toast.error(error?.data?.message || "Gallery item could not be deleted.");
    }
  };

  const updateFaqRow = (idx, field, val) => {
    setFaqRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)),
    );
  };

  const addFaqRow = () => {
    const last = faqRows[faqRows.length - 1];
    if (!last.ngoFundFaqQuestion && !last.ngoFundFaqAnswer) {
      return toast.error(
        "Please fill the question or answer in the current row before adding a new one.",
      );
    }
    setFaqRows((prev) => [...prev, { ...emptyFaqRow }]);
  };

  const removeFaqRow = (idx) => {
    if (idx === 0) return;
    if (!window.confirm("Are you sure you want to remove this FAQ?")) return;
    setFaqRows((prev) => prev.filter((_, i) => i !== idx));
    toast.success("FAQ removed.");
  };

  const availableTabs = TAB_LIST.filter(
    (t) => !(["tab-faq", "tab-gallery"].includes(t.id) && !ngoFundID),
  );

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
              setActiveTab(availableTabs[currentIdx - 1].id);
              window.scrollTo({ top: 0, behavior: "smooth" });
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
              setActiveTab(availableTabs[currentIdx + 1].id);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            Next
          </button>
        )}
      </div>
    );
  };

  const validationRules = {
    ngoid: { required: true, requiredMessage: "NGO is required." },
    ngoTypeID: { required: true, requiredMessage: "NGO Type is required." },
    ngoFundName: {
      required: true,
      requiredMessage: "NGO Fund Name is required.",
    },
    ngoFundNameURL: {
      required: true,
      requiredMessage: "NGO Fund URL is required.",
    },
    ngoFundImage: {
      required: !ngoFundID,
      requiredMessage: "Image is required.",
    },
  };

  const saveFaqEntities = async (targetID, userName) => {
    const validRows = faqRows.filter(
      (r) =>
        (r.ngoFundFaqQuestion && r.ngoFundFaqQuestion.trim()) ||
        (r.ngoFundFaqAnswer && r.ngoFundFaqAnswer.trim()),
    );
    const faqs = validRows.map((r) => ({
      ngoFundFaqQuestion: r.ngoFundFaqQuestion || "",
      ngoFundFaqAnswer: r.ngoFundFaqAnswer || "",
    }));
    try {
      await saveNGOFundFaqs({
        ngoFundID: parseInt(targetID),
        faqs,
        updatedBy: userName,
      }).unwrap();
    } catch (err) {
      console.error("Error saving NGO Fund FAQs:", err);
    }
  };

  const handleUpdateFaqData = async () => {
    if (!ngoFundID) return toast.error("Please save NGO fund data first.");
    setIsProcessing(true);
    try {
      await saveFaqEntities(ngoFundID, adminUserName);
      toast.success("FAQs updated successfully!");
      refetchFaqs();
    } catch (err) {
      toast.error("Error updating FAQs");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmit = async () => {
    setIsProcessing(true);
    const errors = validateFields(formData, validationRules);
    if (Object.keys(errors).length > 0) {
      if (activeTab !== "tab-main") setActiveTab("tab-main");
      setFormErrors(errors);
      toast.error("Please fill required fields.");
      setIsProcessing(false);
      return;
    }

    let uploadedFileNames = { ...formData };
    setIsUploading(true);
    for (const [field, file] of Object.entries(selectedFiles)) {
      if (file) {
        const uploadData = new FormData();
        uploadData.append("file", file);
        uploadData.append("folder", UPLOAD_FOLDER);
        uploadData.append("fileName", file.name);
        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            body: uploadData,
          });
          const result = await res.json();
          if (!result.success) {
            toast.error(`Upload failed for ${field}`);
            setIsUploading(false);
            setIsProcessing(false);
            return;
          }
          uploadedFileNames[field] = result.fileName;
        } catch {
          toast.error(`Error uploading ${field}`);
          setIsUploading(false);
          setIsProcessing(false);
          return;
        }
      }
    }
    setIsUploading(false);

    try {
      const payload = {
        ...uploadedFileNames,
        ngoid: parseInt(formData.ngoid),
        ngoTypeID: parseInt(formData.ngoTypeID),
        displayOrder: parseInt(formData.displayOrder) || 0,
        activeStatus: parseInt(formData.activeStatus),
        displayOnRasing: parseInt(formData.displayOnRasing),
        displayOnMonthly: parseInt(formData.displayOnMonthly),
        displayOnHome: parseInt(formData.displayOnHome),
        updatedBy: adminUserName,
      };
      let res;
      let targetID = ngoFundID;
      if (ngoFundID) {
        res = await updateNGOFund({
          ...payload,
          nGOFundID: parseInt(ngoFundID),
        }).unwrap();
      } else {
        res = await saveNGOFund({
          ...payload,
          createdBy: adminUserName,
        }).unwrap();
      }
      if (res.success) {
        toast.success(res.message || "Saved successfully");
        if (!ngoFundID) {
          targetID =
            res.NGOFundID || res.data?.NGOFundID || res.id || res.ngoFundID;
        } else {
          const previousStatusValue = fundResponse?.data?.ActiveStatus;
          const previousStatus = Number(previousStatusValue);
          const nextStatus = Number(formData.activeStatus);
          if (
            previousStatusValue !== undefined &&
            previousStatusValue !== null &&
            previousStatusValue !== "" &&
            [0, 1].includes(previousStatus) &&
            [0, 1].includes(nextStatus) &&
            previousStatus !== nextStatus
          ) {
            const recipientEmail =
              selectedNgoCustomerResponse?.data?.CustomerEmailID ||
              selectedNgoCustomerResponse?.data?.customerEmailID ||
              "";
            if (recipientEmail) {
              const emailResult = await sendEmail(
                nextStatus === 1 ? "campaign_approved" : "campaign_rejected",
                recipientEmail,
                {
                  NGOName:
                    selectedNgoResponse?.data?.NGOName || formData.ngoFundName,
                  CampaignName: formData.ngoFundName,
                  CampaignID: targetID,
                  ApprovalDate: new Date().toLocaleDateString("en-IN"),
                  CampaignEndDate: formData.ngoFundEndDate || "",
                  Reason:
                    "The campaign is inactive and is not currently published on Donify.",
                },
              );
              if (!emailResult.success) {
                console.error(
                  "Campaign status email failed:",
                  emailResult.error,
                );
              }
            }
          }
        }
      } else {
        setIsProcessing(false);
        return toast.error(res.message || "Failed.");
      }

      if (targetID) {
        await saveFaqEntities(targetID, adminUserName);
      }

      router.push("/donify-admin/manage-ngo-fundraiser");
    } catch (err) {
      setIsProcessing(false);
      toast.error(err?.data?.message || "Something went wrong");
    }
  };

  if (isFetching) return <div className="container p-5">Loading...</div>;
  const isGlobalLoading =
    isProcessing ||
    isSaving ||
    isUpdating ||
    isUploading ||
    isSavingFaqs ||
    isSavingGallery ||
    isUpdatingGallery ||
    isDeletingGallery ||
    isUpdatingGalleryStatus ||
    isUploadingGallery;
  const galleryItems = Array.isArray(ngoFundGalleryResponse?.data)
    ? ngoFundGalleryResponse.data
    : [];

  return (
    <>
      <Loader show={isGlobalLoading} />
      <main className="add_update container" style={{ padding: "24px" }}>
        <div className="form-box">
          <h1>{ngoFundID ? "Update" : "Add"} NGO Fundraiser</h1>
          <div className="tabbing_sec">
            <div style={{ display: "flex" }}>
              <ul className="tab-nav">
                {availableTabs.map((t) => (
                  <li
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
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
                    onClick={() =>
                      router.push("/donify-admin/manage-ngo-fundraiser")
                    }
                    style={{ padding: "10px 15px", marginTop: "0px" }}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    className="submit-btn"
                    onClick={handleSubmit}
                    disabled={isGlobalLoading}
                    style={{ padding: "10px 15px", marginTop: "0px" }}
                  >
                    {isGlobalLoading ? "Please wait..." : "Submit"}
                  </button>
                </div>
              </ul>
            </div>
            <div className="tab-nav-content">
              <div
                className={`tabs ${activeTab === "tab-main" ? "active" : ""}`}
              >
                <div className="form-group-row">
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>NGO*</label>
                    <select
                      value={formData.ngoid}
                      onChange={(e) => handleInput("ngoid", e.target.value)}
                      disabled={isNgoLoading}
                    >
                      <option value="">Select NGO</option>
                      {(ngoDropdown?.data || []).map((n) => (
                        <option key={n.NGOID} value={n.NGOID}>
                          {n.NGOName}
                        </option>
                      ))}
                    </select>
                    {formErrors.ngoid && (
                      <p className="error">{formErrors.ngoid}</p>
                    )}
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>NGO Type*</label>
                    <select
                      value={formData.ngoTypeID}
                      onChange={(e) => handleInput("ngoTypeID", e.target.value)}
                      disabled={isTypeLoading}
                    >
                      <option value="">Select NGO Type</option>
                      {(ngoTypeDropdown?.data || []).map((t) => (
                        <option key={t.NGOTypeID} value={t.NGOTypeID}>
                          {t.NGOTypeName}
                        </option>
                      ))}
                    </select>
                    {formErrors.ngoTypeID && (
                      <p className="error">{formErrors.ngoTypeID}</p>
                    )}
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>NGO Fund Name*</label>
                    <input
                      type="text"
                      placeholder="NGO Fund Name"
                      value={formData.ngoFundName}
                      onChange={(e) => {
                        const val = e.target.value;
                        handleInput("ngoFundName", val);
                        if (!ngoFundID) {
                          handleInput("ngoFundNameURL", generateSlug(val));
                          handleInput(
                            "metaTitle",
                            val ? `${val} | Donify` : "",
                          );
                        }
                      }}
                    />
                    {formErrors.ngoFundName && (
                      <p className="error">{formErrors.ngoFundName}</p>
                    )}
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>NGO Fund URL*</label>
                    <input
                      type="text"
                      placeholder="ngo-fund-url"
                      value={formData.ngoFundNameURL}
                      onChange={(e) =>
                        handleInput("ngoFundNameURL", e.target.value)
                      }
                    />
                    {formErrors.ngoFundNameURL && (
                      <p className="error">{formErrors.ngoFundNameURL}</p>
                    )}
                  </div>
                </div>
                <div className="form-group-row" style={{ marginTop: "12px" }}>
                  <div
                    className="form-group"
                    style={{ flex: 1, maxWidth: "32vw" }}
                  >
                    <label>NGO Fund Image*</label>
                    <div
                      style={{
                        display: "flex",
                        gap: "15px",
                        alignItems: "center",
                      }}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileChange(e, "ngoFundImage")}
                        style={{ flex: 1 }}
                      />
                      {previews.ngoFundImage && (
                        <div style={{ flex: "0 0 70px" }}>
                          <img
                            src={getImageUrl(previews.ngoFundImage)}
                            alt="Image"
                            height={50}
                            style={{
                              borderRadius: "4px",
                              border: "1px solid #ddd",
                              display: "block",
                            }}
                            onError={(e) => {
                              const clean = String(previews.ngoFundImage || "")
                                .replace(/^\/+/, "")
                                .replace(
                                  /^(uploads\/)?onlineImages\/NGOFundImages\//i,
                                  "",
                                );
                              if (clean && !e.target.dataset.triedRemote) {
                                e.target.dataset.triedRemote = "true";
                                e.target.src = `https://www.donify.in/uploads/onlineImages/NGOFundImages/${clean}`;
                              }
                            }}
                          />
                        </div>
                      )}
                    </div>
                    <span className="hint-text">(Image Size 407 × 226)</span>
                    {formErrors.ngoFundImage && (
                      <p className="error">{formErrors.ngoFundImage}</p>
                    )}
                  </div>
                  {/* <div className="form-group" style={{ flex: 1 }}>
                                        <label>Total NGO Donations</label>
                                        <input
                                            type="number"
                                            placeholder="eg. 400000"
                                            value={formData.TotalNGODonations}
                                            onChange={e => handleInput("TotalNGODonations", e.target.value)}
                                        />
                                    </div> */}
                  <div
                    className="form-group"
                    style={{ flex: 1, maxWidth: "123px" }}
                  >
                    <label>Total NGO Funds Raised</label>
                    <input
                      type="number"
                      placeholder="eg. 500000"
                      value={formData.TotalNGOFundsRaised}
                      onChange={(e) =>
                        handleInput("TotalNGOFundsRaised", e.target.value)
                      }
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>NGO Fund Start Date</label>
                    <input
                      type="date"
                      min={getTodayDate()}
                      value={formData.ngoFundStartDate}
                      onChange={(e) => {
                        const newStart = e.target.value;
                        handleInput("ngoFundStartDate", newStart);
                        if (
                          formData.ngoFundEndDate &&
                          formData.ngoFundEndDate < newStart
                        ) {
                          handleInput("ngoFundEndDate", "");
                        }
                      }}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>NGO Fund End Date</label>
                    <input
                      type="date"
                      min={formData.ngoFundStartDate || getTodayDate()}
                      value={formData.ngoFundEndDate}
                      onChange={(e) =>
                        handleInput("ngoFundEndDate", e.target.value)
                      }
                    />
                  </div>
                </div>
                <h2 style={{ marginTop: "11px" }}>Banner Images</h2>
                <hr />
                <div
                  className="form-group-row"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "20px",
                    marginTop: "10px",
                  }}
                >
                  {BANNER_FIELDS.map(({ field, label }) => (
                    <div
                      className="form-group"
                      key={field}
                      style={{ flex: "1 1 45%", minWidth: "280px" }}
                    >
                      <label>{label}</label>
                      <div
                        style={{
                          display: "flex",
                          gap: "15px",
                          alignItems: "center",
                        }}
                      >
                        <input
                          key={`${field}-${previews[field] || "empty"}`}
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileChange(e, field)}
                          style={{ flex: 1 }}
                        />
                        {field !== "ngoFundBanner1" && (
                          <button
                            type="button"
                            onClick={() => handleRemoveBanner(field)}
                            disabled={!formData[field] && !selectedFiles[field]}
                            style={{
                              padding: "5px 8px",
                              background: "#dc3545",
                              color: "#fff",
                              border: "none",
                              borderRadius: "4px",
                              fontSize: "12px",
                              cursor: "pointer",
                              opacity:
                                !formData[field] && !selectedFiles[field]
                                  ? 0.6
                                  : 1,
                              whiteSpace: "nowrap",
                            }}
                          >
                            Remove
                          </button>
                        )}
                        {previews[field] && (
                          <div style={{ flex: "0 0 70px" }}>
                            <img
                              src={getImageUrl(previews[field])}
                              alt={label}
                              height={50}
                              style={{
                                borderRadius: "4px",
                                border: "1px solid #ddd",
                                display: "block",
                              }}
                              onError={(e) => {
                                const clean = String(previews[field] || "")
                                  .replace(/^\/+/, "")
                                  .replace(
                                    /^(uploads\/)?onlineImages\/NGOFundImages\//i,
                                    "",
                                  );
                                if (clean && !e.target.dataset.triedRemote) {
                                  e.target.dataset.triedRemote = "true";
                                  e.target.src = `https://www.donify.in/uploads/onlineImages/NGOFundImages/${clean}`;
                                }
                              }}
                            />
                          </div>
                        )}
                      </div>
                      <span className="hint-text">(Image Size 832 × 462)</span>
                    </div>
                  ))}
                </div>
                <div
                  className="form-group"
                  style={{ marginBottom: "20px", marginTop: "20px" }}
                >
                  <label>Description</label>
                  <SunEditor
                    value={formData.ngoFundDescription || ""}
                    height="134px"
                    onChange={(v) => handleInput("ngoFundDescription", v)}
                  />
                </div>
                <div
                  className="form-group-row statusac"
                  style={{
                    display: "flex",
                    gap: "30px",
                    alignItems: "center",
                    marginTop: "10px",
                  }}
                >
                  {ngoFundID && (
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
                  {/* <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                        <input
                                            type="checkbox"
                                            id="chkDisplayOnMonthly"
                                            checked={formData.displayOnMonthly === 1}
                                            onChange={e => handleInput("displayOnMonthly", e.target.checked ? 1 : 0)}
                                        />
                                        <label htmlFor="chkDisplayOnMonthly">Display On Monthly</label>
                                    </div> */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <input
                      type="checkbox"
                      id="chkdisplayOnRasing"
                      checked={formData.displayOnRasing === 1}
                      onChange={(e) =>
                        handleInput("displayOnRasing", e.target.checked ? 1 : 0)
                      }
                    />
                    <label htmlFor="chkdisplayOnRasing">
                      Display On Raising Fund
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
                    <label htmlFor="chkDisplayOnHome">Display On Home</label>
                  </div>
                </div>

                <h2 style={{ marginTop: "25px" }}>Only for SEO Purpose</h2>
                <hr />
                {[
                  { field: "metaTitle", label: "Meta Title" },
                  { field: "metaKeywords", label: "Meta Keywords" },
                  { field: "metaDescriptions", label: "Meta Descriptions" },
                  { field: "metaSchema", label: "Meta Schema" },
                ].map(({ field, label }) => (
                  <div className="form-group" key={field}>
                    <label className="block-label">{label}</label>
                    <input
                      type="text"
                      placeholder={label}
                      value={formData[field]}
                      onChange={(e) => handleInput(field, e.target.value)}
                    />
                  </div>
                ))}

                <TabNavigation />
              </div>

              <div
                className={`tabs ${activeTab === "tab-faq" ? "active" : ""}`}
              >
                <h2 style={{ fontSize: "18px" }}>NGO Fund FAQs</h2>
                <hr />
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    marginBottom: "15px",
                  }}
                >
                  <thead>
                    <tr>
                      <th
                        style={{
                          ...thStyle,
                          width: "40px",
                          textAlign: "center",
                        }}
                      >
                        #
                      </th>
                      <th style={{ ...thStyle, width: "40%" }}>Question</th>
                      <th style={thStyle}>Answer</th>
                      <th
                        style={{
                          ...thStyle,
                          textAlign: "center",
                          width: "60px",
                        }}
                      >
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {faqRows.map((row, idx) => (
                      <tr key={idx}>
                        <td
                          style={{
                            ...tdStyle,
                            textAlign: "center",
                            width: "40px",
                          }}
                        >
                          {idx + 1}
                        </td>
                        <td style={{ ...tdStyle, width: "40%" }}>
                          <input
                            type="text"
                            placeholder="e.g. How is my donation used?"
                            value={row.ngoFundFaqQuestion}
                            onChange={(e) =>
                              updateFaqRow(
                                idx,
                                "ngoFundFaqQuestion",
                                e.target.value,
                              )
                            }
                            style={{
                              width: "100%",
                              height: "36px",
                              padding: "4px 8px",
                              fontSize: "13px",
                            }}
                          />
                        </td>
                        <td style={tdStyle}>
                          <input
                            type="text"
                            placeholder="e.g. 100% of your donation goes directly to the fund."
                            value={row.ngoFundFaqAnswer}
                            onChange={(e) =>
                              updateFaqRow(
                                idx,
                                "ngoFundFaqAnswer",
                                e.target.value,
                              )
                            }
                            style={{
                              width: "100%",
                              height: "36px",
                              padding: "4px 8px",
                              fontSize: "13px",
                            }}
                          />
                        </td>
                        <td
                          style={{
                            ...tdStyle,
                            textAlign: "center",
                            width: "60px",
                          }}
                        >
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => removeFaqRow(idx)}
                              style={{
                                color: "red",
                                background: "none",
                                border: "none",
                                cursor: "pointer",
                                fontSize: "16px",
                                fontWeight: "bold",
                              }}
                              title="Delete FAQ"
                            >
                              ✕
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginBottom: "15px",
                    gap: "10px",
                  }}
                >
                  <button
                    type="button"
                    style={addRowBtnStyle}
                    onClick={addFaqRow}
                  >
                    + Add FAQ
                  </button>
                  {ngoFundID && (
                    <button
                      type="button"
                      style={updateBtnStyle}
                      onClick={handleUpdateFaqData}
                      disabled={isSavingFaqs}
                    >
                      {isSavingFaqs ? "Updating..." : "Update FAQs"}
                    </button>
                  )}
                </div>
                <TabNavigation />
              </div>
              <div
                className={`tabs ${activeTab === "tab-gallery" ? "active" : ""}`}
              >
                <h2 style={{ fontSize: "18px" }}>NGO Fund Gallery</h2>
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
                      gap: "15px",
                      alignItems: "flex-end",
                      flexWrap: "wrap",
                    }}
                  >
                    <div className="form-group" style={{ flex: "1 1 220px" }}>
                      <label>Gallery Name*</label>
                      <input
                        type="text"
                        value={galleryName}
                        onChange={(event) => {
                          setGalleryName(event.target.value);
                          if (galleryErrors.name)
                            setGalleryErrors((prev) => ({ ...prev, name: "" }));
                        }}
                        placeholder="Gallery item name"
                      />
                      {galleryErrors.name && (
                        <p className="error">{galleryErrors.name}</p>
                      )}
                    </div>
                    <div className="form-group" style={{ flex: "2 1 300px" }}>
                      <label>Image or Video{!galleryEditID ? "*" : ""}</label>
                      <input
                        key={galleryPreview || "gallery-media-empty"}
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleGalleryFileChange}
                        style={{ width: "100%" }}
                      />
                      {galleryErrors.media && (
                        <p className="error">{galleryErrors.media}</p>
                      )}
                    </div>
                    {galleryEditID && (
                      <div className="form-group" style={{ flex: "0 0 120px" }}>
                        <label>Display Order</label>
                        <input
                          type="number"
                          min="0"
                          value={galleryDisplayOrder}
                          onChange={(event) =>
                            setGalleryDisplayOrder(event.target.value)
                          }
                        />
                      </div>
                    )}
                    {galleryPreview && (
                      <div style={{ flex: "0 0 150px" }}>
                        {isGalleryVideo(
                          galleryFile?.name || galleryEditImage,
                        ) ? (
                          <video
                            src={getGalleryMediaUrl(galleryPreview)}
                            controls
                            preload="metadata"
                            style={{
                              width: "140px",
                              maxHeight: "100px",
                              borderRadius: "4px",
                              border: "1px solid #ddd",
                            }}
                          />
                        ) : (
                          <img
                            src={getGalleryMediaUrl(galleryPreview)}
                            alt="Gallery preview"
                            style={{
                              width: "140px",
                              height: "90px",
                              objectFit: "cover",
                              borderRadius: "4px",
                              border: "1px solid #ddd",
                            }}
                          />
                        )}
                      </div>
                    )}
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        type="button"
                        className="submit-btn"
                        onClick={handleSaveGalleryItem}
                        disabled={
                          isSavingGallery ||
                          isUpdatingGallery ||
                          isUploadingGallery
                        }
                        style={{
                          width: "auto",
                          padding: "8px 12px",
                          fontSize: "13px",
                          margin: 0,
                        }}
                      >
                        {isUploadingGallery
                          ? "Uploading..."
                          : isSavingGallery || isUpdatingGallery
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
                            padding: "8px 12px",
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
                {galleryItems.length > 0 ? (
                  <div style={{ overflowX: "auto" }}>
                    <table
                      style={{
                        width: "40%",
                        borderCollapse: "collapse",
                        marginBottom: "15px",
                      }}
                    >
                      <thead>
                        <tr>
                          {[
                            "#",
                            "Name",
                            "Preview",
                            "Display Order",
                            "Active",
                            "Actions",
                          ].map((heading) => (
                            <th
                              key={heading}
                              style={{
                                ...thStyle,
                                textAlign: "center",
                              }}
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {galleryItems.map((rawItem, index) => {
                          const item = normalizeGalleryItem(rawItem);
                          const mediaUrl = getGalleryMediaUrl(item.media);
                          return (
                            <tr key={item.id ?? index}>
                              <td style={tdStyle}>{index + 1}</td>
                              <td style={tdStyle}>{item.name || "-"}</td>
                              <td style={{ ...tdStyle, textAlign: "center" }}>
                                {isGalleryVideo(item.media) ? (
                                  <video
                                    src={mediaUrl}
                                    controls
                                    preload="metadata"
                                    style={{
                                      width: "120px",
                                      maxHeight: "80px",
                                    }}
                                  />
                                ) : (
                                  <img
                                    src={mediaUrl}
                                    alt={item.name || "Gallery media"}
                                    style={{
                                      width: "100px",
                                      height: "65px",
                                      objectFit: "cover",
                                      borderRadius: "4px",
                                    }}
                                  />
                                )}
                              </td>
                              <td style={{ ...tdStyle, textAlign: "center" }}>
                                {item.displayOrder ?? "-"}
                              </td>
                              <td style={{ ...tdStyle, textAlign: "center" }}>
                                <input
                                  type="checkbox"
                                  checked={Number(item.activeStatus) === 1}
                                  disabled={isUpdatingGalleryStatus}
                                  onChange={() =>
                                    handleToggleGalleryStatus(rawItem)
                                  }
                                  aria-label={`Set ${item.name || "gallery item"} status`}
                                />
                              </td>
                              <td style={tdStyle}>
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
                                      handleEditGalleryItem(rawItem)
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
                                      handleDeleteGalleryItem(rawItem)
                                    }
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
                  </div>
                ) : (
                  <p>No gallery items have been added yet.</p>
                )}
                <TabNavigation />
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
