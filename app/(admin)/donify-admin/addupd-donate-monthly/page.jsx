"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import SunEditor from "@/components/backendcomponents/SunEditor";
import { useSelector } from "react-redux";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import {
  useGetMonthlyDonorByIDQuery,
  useSaveMonthlyDonorMutation,
  useUpdateMonthlyDonorMutation,
  useGetMoreDataByMonthlyDonorIDQuery,
  useSaveMonthlyDonorMoreMutation,
  useDeleteMonthlyDonorMoresMutation,
} from "@/store/backendSlice/monthlyDonorAPISlice";
import { validateFields } from "@/utils/validateFields";
import Loader from "@/components/frontendcomponents/atoms/Loader";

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
  if (fileName.startsWith("/")) return fileName;
  return `/onlineImages/MonthlyDonorImages/${fileName}`;
};

const TAB_LIST = [
  { id: "tab-main", label: "Monthly Donor Data" },
  { id: "tab-more", label: "Monthly Donor More" },
];

const MORE_TYPE_OPTIONS = [
  { value: "Overview", label: "Overview" },
  { value: "Our Mission", label: "Our Mission" },
  { value: "Impact So Far", label: "Impact So Far" },
  { value: "Contribution", label: "Contribution" },
  { value: "Stories", label: "Stories " },
  { value: "FAQ", label: "FAQ " },
];

const emptyMoreRow = {
  monthlyDonorMoreType: "Overview",
  monthlyDonorMoreTitle: "",
  monthlyDonorMoreImage: "",
  monthlyDonorMoreValue: "",
  monthlyDonorMoreOption: "",
  imageFile: null,
  imagePreview: null,
};

export default function AddUpdMonthlyDonor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const monthlyDonorID = searchParams.get("ID");
  const adminUserName =
    useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace("#", "");
      if (TAB_LIST.some((t) => t.id === hash)) return hash;
    }
    return "tab-main";
  });

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(
    undefined,
    {
      refetchOnMountOrArgChange: true,
      pollingInterval: 10000,
    },
  );

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady =
    isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn)
      router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading) {
      const requiredPermission = monthlyDonorID
        ? pagePermission.CanWrite
        : pagePermission.CanAdd;
      if (requiredPermission !== 1) {
        toast.error(
          `You do not have permission to ${monthlyDonorID ? "edit" : "add"} monthly donor`,
        );
        router.push("/donify-admin/manage-donate-monthly");
      }
    }
  }, [isPermissionsReady, pagePermission, monthlyDonorID, router]);

  const { data: donorResponse, isLoading: isFetching } =
    useGetMonthlyDonorByIDQuery(monthlyDonorID, {
      skip: !monthlyDonorID,
      refetchOnMountOrArgChange: true,
    });

  const { data: moreDataResponse, refetch: refetchMoreData } =
    useGetMoreDataByMonthlyDonorIDQuery(monthlyDonorID, {
      skip: !monthlyDonorID,
      refetchOnMountOrArgChange: true,
    });

  const [saveMonthlyDonor, { isLoading: isSaving }] =
    useSaveMonthlyDonorMutation();
  const [updateMonthlyDonor, { isLoading: isUpdating }] =
    useUpdateMonthlyDonorMutation();
  const [saveMonthlyDonorMore, { isLoading: isSavingMore }] =
    useSaveMonthlyDonorMoreMutation();
  const [deleteMonthlyDonorMores] = useDeleteMonthlyDonorMoresMutation();

  const [formErrors, setFormErrors] = useState({});
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [formData, setFormData] = useState({
    monthlyDonorName: "",
    monthlyDonorNameURL: "",
    monthlyDonorImage: "",
    monthlyDonorBanner: "",
    monthlyDonorHomeTagline: "",
    monthlyDonorSmallDescription: "",
    monthlyDonorDescription: "",
    monthlyDonorStartingPrice: "",
    displayOrder: 0,
    activeStatus: 1,
    displayOnHome: 0,
    displayOnMonthly: 0,
    metaTitle: "",
    metaKeywords: "",
    metaDescriptions: "",
    metaSchema: "",
  });

  const [previews, setPreviews] = useState({
    monthlyDonorImage: null,
    monthlyDonorBanner: null,
  });
  const [selectedFiles, setSelectedFiles] = useState({
    monthlyDonorImage: null,
    monthlyDonorBanner: null,
  });
  const [moreRows, setMoreRows] = useState([emptyMoreRow]);

  useEffect(() => {
    if (!donorResponse?.data) return;
    const data = Array.isArray(donorResponse.data)
      ? donorResponse.data[0]
      : donorResponse.data;
    if (data) {
      const mainImg = data.MonthlyDonorImage || data.monthlyDonorImage || "";
      const bannerImg =
        data.MonthlyDonorBanner || data.monthlyDonorBanner || "";
      setFormData({
        monthlyDonorName: data.MonthlyDonorName || "",
        monthlyDonorNameURL: data.MonthlyDonorNameURL || "",
        monthlyDonorImage: mainImg,
        monthlyDonorBanner: bannerImg,
        monthlyDonorHomeTagline: data.MonthlyDonorHomeTagline || "",
        monthlyDonorSmallDescription: data.MonthlyDonorSmallDescription || "",
        monthlyDonorDescription: data.MonthlyDonorDescription || "",
        monthlyDonorStartingPrice: data.MonthlyDonorStartingPrice ?? "",
        displayOrder: data.DisplayOrder,
        activeStatus: data.ActiveStatus ?? 1,
        displayOnHome: data.DisplayOnHome ?? 0,
        displayOnMonthly: data.DisplayOnMonthly ?? 0,
        metaTitle: data.MetaTitle || "",
        metaKeywords: data.MetaKeywords || "",
        metaDescriptions: data.MetaDescriptions || "",
        metaSchema: data.MetaSchema || "",
      });
      setPreviews({
        monthlyDonorImage: getImageUrl(mainImg),
        monthlyDonorBanner: getImageUrl(bannerImg),
      });
    }
  }, [donorResponse]);

  useEffect(() => {
    if (
      moreDataResponse?.data &&
      Array.isArray(moreDataResponse.data) &&
      moreDataResponse.data.length > 0
    ) {
      setMoreRows(
        moreDataResponse.data.map((d) => {
          const img = d.MonthlyDonorMoreImage || d.monthlyDonorMoreImage || "";
          return {
            monthlyDonorMoreType:
              d.MonthlyDonorMoreType || d.monthlyDonorMoreType || "FAQ",
            monthlyDonorMoreTitle:
              d.MonthlyDonorMoreTitle || d.monthlyDonorMoreTitle || "",
            monthlyDonorMoreImage: img,
            monthlyDonorMoreValue:
              d.MonthlyDonorMoreValue || d.monthlyDonorMoreValue || "",
            monthlyDonorMoreOption:
              d.MonthlyDonorMoreOption || d.monthlyDonorMoreOption || "",
            imageFile: null,
            imagePreview: getImageUrl(img),
          };
        }),
      );
    }
  }, [moreDataResponse]);

  const generateSlug = (text) =>
    (text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-");

  const handleInput = (field, value) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === "monthlyDonorName" && !monthlyDonorID) {
        updated.monthlyDonorNameURL = generateSlug(value);
        updated.metaTitle = value ? `${value} | Donify Support Online` : "";
      }
      return updated;
    });
    setFormErrors((prev) => {
      const e = { ...prev };
      if (e[field]) e[field] = "";
      if (
        field === "monthlyDonorName" &&
        !monthlyDonorID &&
        e.monthlyDonorNameURL
      )
        e.monthlyDonorNameURL = "";
      return e;
    });
  };

  const handleFileChange = (e, field) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop();
    const slug =
      generateSlug(formData.monthlyDonorNameURL) ||
      generateSlug(formData.monthlyDonorName) ||
      "monthly-donor";
    const suffix = field === "monthlyDonorImage" ? "image" : "banner";
    const newFile = new File([file], `${slug}-${suffix}.${ext}`, {
      type: file.type,
    });
    setFormData((prev) => ({ ...prev, [field]: newFile.name }));
    setSelectedFiles((prev) => ({ ...prev, [field]: newFile }));
    setPreviews((prev) => ({ ...prev, [field]: URL.createObjectURL(newFile) }));
    setFormErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const updateMoreRow = (idx, field, val) => {
    setMoreRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)),
    );
  };

  const handleMoreFileChange = (idx, file) => {
    if (!file) return;
    const ext = file.name.split(".").pop();
    const slug =
      generateSlug(formData.monthlyDonorNameURL) ||
      generateSlug(formData.monthlyDonorName) ||
      "more";
    const newFile = new File([file], `${slug}-more-${idx + 1}.${ext}`, {
      type: file.type,
    });
    setMoreRows((prev) =>
      prev.map((r, i) =>
        i === idx
          ? {
              ...r,
              monthlyDonorMoreImage: newFile.name,
              imageFile: newFile,
              imagePreview: URL.createObjectURL(newFile),
            }
          : r,
      ),
    );
  };

  const addMoreRow = () => {
    setMoreRows((prev) => [...prev, { ...emptyMoreRow }]);
  };

  const removeRow = (idx) => {
    if (idx === 0) return;
    if (!window.confirm("Are you sure you want to remove this row?")) return;
    setMoreRows((prev) => prev.filter((_, i) => i !== idx));
    toast.success("Row removed.");
  };

  const availableTabs = TAB_LIST.filter(
    (t) => !(t.id === "tab-more" && !monthlyDonorID),
  );

  const handleTabChange = (id) => setActiveTab(id);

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
    monthlyDonorName: {
      required: true,
      requiredMessage: "Please enter monthly donor name.",
    },
    monthlyDonorNameURL: {
      required: true,
      requiredMessage: "Please enter URL.",
    },
    monthlyDonorImage: {
      required: !monthlyDonorID,
      requiredMessage: "Please upload image.",
    },
    monthlyDonorBanner: {
      required: !monthlyDonorID,
      requiredMessage: "Please upload banner.",
    },
    monthlyDonorStartingPrice: {
      required: true,
      requiredMessage: "Please enter starting price.",
    },
  };

  const saveMoreEntities = async (targetID, userName) => {
    const validRows = moreRows.filter(
      (r) =>
        (r.monthlyDonorMoreTitle && r.monthlyDonorMoreTitle.trim()) ||
        (r.monthlyDonorMoreValue && r.monthlyDonorMoreValue.trim()) ||
        (r.monthlyDonorMoreOption && r.monthlyDonorMoreOption.trim()),
    );
    const processedFaqs = [];
    for (let r of validRows) {
      let imageName = r.monthlyDonorMoreImage || "";
      if (r.imageFile) {
        const uploadData = new FormData();
        uploadData.append("file", r.imageFile);
        uploadData.append("folder", "uploads/onlineImages/MonthlyDonorImages");
        uploadData.append("fileName", r.imageFile.name);
        try {
          const uploadRes = await fetch("/api/upload", {
            method: "POST",
            body: uploadData,
          });
          const result = await uploadRes.json();
          if (result.success) imageName = result.fileName;
        } catch (e) {
          console.error("More image upload failed:", e);
        }
      }
      processedFaqs.push({
        monthlyDonorMoreType: r.monthlyDonorMoreType || "FAQ",
        monthlyDonorMoreTitle: r.monthlyDonorMoreTitle || "",
        monthlyDonorMoreImage: imageName,
        monthlyDonorMoreValue: r.monthlyDonorMoreValue || "",
        monthlyDonorMoreOption: r.monthlyDonorMoreOption || "",
      });
    }
    try {
      await saveMonthlyDonorMore({
        monthlyDonorID: parseInt(targetID),
        faqs: processedFaqs,
        updatedBy: userName,
      }).unwrap();
    } catch (err) {
      console.error("Error saving MonthlyDonorMore:", err);
    }
  };

  const handleUpdateMoreData = async () => {
    if (!monthlyDonorID)
      return toast.error("Please save monthly donor data first.");
    setIsProcessing(true);
    const userStr =
      typeof window !== "undefined" ? localStorage.getItem("user") : null;
    const userName =
      (userStr ? JSON.parse(userStr) : null)?.UserFullName ||
      adminUserName ||
      "Admin Panel";
    try {
      await saveMoreEntities(monthlyDonorID, userName);
      toast.success("Monthly donor extra data updated successfully!");
      refetchMoreData();
    } catch (err) {
      toast.error("Error updating extra data");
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
      setIsProcessing(false);
      return;
    }
    setFormErrors({});
    try {
      let uploadedFiles = {
        monthlyDonorImage: formData.monthlyDonorImage,
        monthlyDonorBanner: formData.monthlyDonorBanner,
      };
      setIsUploading(true);
      for (const [field, file] of Object.entries(selectedFiles)) {
        if (file) {
          const uploadData = new FormData();
          uploadData.append("file", file);
          uploadData.append(
            "folder",
            "uploads/onlineImages/MonthlyDonorImages",
          );
          uploadData.append("fileName", file.name);
          try {
            const res = await fetch("/api/upload", {
              method: "POST",
              body: uploadData,
            });
            const result = await res.json();
            if (!result.success) {
              toast.error(`Failed to upload ${field}: ${result.message}`);
              setIsUploading(false);
              setIsProcessing(false);
              return;
            }
            uploadedFiles[field] = result.fileName;
          } catch {
            toast.error(`Error uploading ${field}`);
            setIsUploading(false);
            setIsProcessing(false);
            return;
          }
        }
      }
      setIsUploading(false);
      const userStr =
        typeof window !== "undefined" ? localStorage.getItem("user") : null;
      const userName =
        (userStr ? JSON.parse(userStr) : null)?.UserFullName ||
        adminUserName ||
        "Admin Panel";
      const payload = {
        countryID: 0,
        stateID: 0,
        cityID: 0,
        monthlyDonorName: formData.monthlyDonorName,
        monthlyDonorNameURL: formData.monthlyDonorNameURL,
        monthlyDonorHomeTagline: formData.monthlyDonorHomeTagline,
        monthlyDonorSmallDescription: formData.monthlyDonorSmallDescription,
        monthlyDonorDescription: formData.monthlyDonorDescription,
        monthlyDonorStartingPrice:
          parseFloat(formData.monthlyDonorStartingPrice) || 0,
        displayOrder: parseInt(formData.displayOrder) || 0,
        activeStatus: parseInt(formData.activeStatus),
        displayOnHome: parseInt(formData.displayOnHome),
        displayOnMonthly: parseInt(formData.displayOnMonthly),
        metaTitle: formData.metaTitle,
        metaKeywords: formData.metaKeywords,
        metaDescriptions: formData.metaDescriptions,
        metaSchema: formData.metaSchema,
        monthlyDonorImage: uploadedFiles.monthlyDonorImage,
        monthlyDonorBanner: uploadedFiles.monthlyDonorBanner,
      };
      let targetID = monthlyDonorID;
      if (monthlyDonorID) {
        const res = await updateMonthlyDonor({
          ...payload,
          monthlyDonorID: parseInt(monthlyDonorID),
          updatedBy: userName,
        }).unwrap();
        if (res.success) {
          toast.success(res.message || "Monthly donor updated successfully");
        } else {
          setIsProcessing(false);
          return toast.error(res.message || "Update failed");
        }
      } else {
        const res = await saveMonthlyDonor({
          ...payload,
          createdBy: userName,
        }).unwrap();
        if (res.success) {
          toast.success(res.message || "Monthly donor saved successfully");
          targetID =
            res.MonthlyDonorID ||
            res.data?.MonthlyDonorID ||
            res.id ||
            res.monthlyDonorID;
        } else {
          setIsProcessing(false);
          return toast.error(res.message || "Save failed");
        }
      }
      if (targetID) {
        await saveMoreEntities(targetID, userName);
      }
      router.push("/donify-admin/manage-donate-monthly");
    } catch (err) {
      setIsProcessing(false);
      toast.error(err?.data?.message || "Something went wrong");
    }
  };

  if (isFetching) return <div className="container p-5">Loading...</div>;
  const isGlobalLoading =
    isProcessing || isSaving || isUpdating || isUploading || isSavingMore;

  return (
    <>
      <Loader show={isGlobalLoading} />
      <main className="add_update container" style={{ padding: "24px" }}>
        <div className="form-box">
          <h1>{monthlyDonorID ? "Update" : "Add"} Monthly Donor Data</h1>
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
                    onClick={() =>
                      router.push("/donify-admin/manage-donate-monthly")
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
                <div
                  className="form-group-row"
                  style={{ display: "flex", gap: "10px" }}
                >
                  <div className="form-group" style={{ flex: "0 0 49%" }}>
                    <label>Monthly Donor Name*</label>
                    <input
                      type="text"
                      placeholder="e.g. Educate a Child - Monthly Support"
                      value={formData.monthlyDonorName}
                      onChange={(e) =>
                        handleInput("monthlyDonorName", e.target.value)
                      }
                      className={
                        formErrors.monthlyDonorName ? "error-input" : ""
                      }
                    />
                    {formErrors.monthlyDonorName && (
                      <p className="error">{formErrors.monthlyDonorName}</p>
                    )}
                  </div>
                  <div className="form-group" style={{ flex: "0 0 49%" }}>
                    <label>Name URL*</label>
                    <input
                      type="text"
                      placeholder="e.g. educate-a-child-monthly-support"
                      value={formData.monthlyDonorNameURL}
                      onChange={(e) =>
                        handleInput("monthlyDonorNameURL", e.target.value)
                      }
                      className={
                        formErrors.monthlyDonorNameURL ? "error-input" : ""
                      }
                    />
                    {formErrors.monthlyDonorNameURL && (
                      <p className="error">{formErrors.monthlyDonorNameURL}</p>
                    )}
                  </div>
                </div>
                <div
                  className="form-group-row"
                  style={{ display: "flex", gap: "10px", marginTop: "15px" }}
                >
                  <div className="form-group" style={{ flex: "0 0 49%" }}>
                    <label>Image*</label>
                    <div
                      style={{
                        display: "flex",
                        gap: "15px",
                        alignItems: "center",
                      }}
                    >
                      <div style={{width:"100%"}}>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleFileChange(e, "monthlyDonorImage")
                          }
                          className={
                            formErrors.monthlyDonorImage ? "error-input" : ""
                          }
                          style={{ flex: 1 }}
                        />
                        <span class="hint-text">(Image Size 413 × 226)</span>
                      </div>
                      {previews.monthlyDonorImage && (
                        <div style={{ flex: "0 0 70px" }}>
                          <img
                            src={getImageUrl(previews.monthlyDonorImage)}
                            alt="Image"
                            height={50}
                            style={{
                              borderRadius: "4px",
                              border: "1px solid #ddd",
                              display: "block",
                            }}
                          />
                        </div>
                      )}
                    </div>
                    {formErrors.monthlyDonorImage && (
                      <p className="error">{formErrors.monthlyDonorImage}</p>
                    )}
                  </div>
                  <div className="form-group" style={{ flex: "0 0 49%" }}>
                    <label>Banner*</label>
                    <div
                      style={{
                        display: "flex",
                        gap: "15px",
                        alignItems: "center",
                      }}
                    >
                      <div style={{width:"100%"}}>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleFileChange(e, "monthlyDonorBanner")
                          }
                          className={
                            formErrors.monthlyDonorBanner ? "error-input" : ""
                          }
                          style={{ flex: 1 }}
                        />
                        <span class="hint-text">(Image Size 1910 × 557)</span>
                      </div>
                      {previews.monthlyDonorBanner && (
                        <div style={{ flex: "0 0 70px" }}>
                          <img
                            src={getImageUrl(previews.monthlyDonorBanner)}
                            alt="Banner"
                            height={50}
                            style={{
                              borderRadius: "4px",
                              border: "1px solid #ddd",
                              display: "block",
                            }}
                          />
                        </div>
                      )}
                    </div>
                    {formErrors.monthlyDonorBanner && (
                      <p className="error">{formErrors.monthlyDonorBanner}</p>
                    )}
                  </div>
                </div>
                <div
                  className="form-group-row"
                  style={{ display: "flex", gap: "10px", marginTop: "15px" }}
                >
                  <div className="form-group" style={{ flex: "0 0 32%" }}>
                    <label>Home Tagline</label>
                    <input
                      type="text"
                      placeholder="e.g. Help underprivileged children stay in school"
                      value={formData.monthlyDonorHomeTagline}
                      onChange={(e) =>
                        handleInput("monthlyDonorHomeTagline", e.target.value)
                      }
                    />
                  </div>
                  <div className="form-group" style={{ flex: "0 0 32%" }}>
                    <label>Small Description</label>
                    <input
                      type="text"
                      placeholder="e.g. Provides monthly books, tuition fees, uniforms, and meals."
                      value={formData.monthlyDonorSmallDescription}
                      onChange={(e) =>
                        handleInput(
                          "monthlyDonorSmallDescription",
                          e.target.value,
                        )
                      }
                    />
                  </div>
                  <div className="form-group" style={{ flex: "0 0 32%" }}>
                    <label>Starting Price*</label>
                    <input
                      type="number"
                      placeholder="e.g. 500"
                      value={formData.monthlyDonorStartingPrice}
                      onChange={(e) =>
                        handleInput("monthlyDonorStartingPrice", e.target.value)
                      }
                      className={
                        formErrors.monthlyDonorStartingPrice
                          ? "error-input"
                          : ""
                      }
                    />
                    {formErrors.monthlyDonorStartingPrice && (
                      <p className="error">
                        {formErrors.monthlyDonorStartingPrice}
                      </p>
                    )}
                  </div>
                </div>
                <div
                  className="form-group"
                  style={{ marginBottom: "20px", marginTop: "15px" }}
                >
                  <label>Description</label>
                  <SunEditor
                    value={formData.monthlyDonorDescription || ""}
                    height={"140px"}
                    onChange={(v) => handleInput("monthlyDonorDescription", v)}
                  />
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: "24px",
                    marginTop: "18px",
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  {monthlyDonorID && (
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
                    className="form-group-row statusac"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      margin: 0,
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
                    <label htmlFor="chkActiveStatus" style={{ margin: 0 }}>
                      Active Status
                    </label>
                  </div>
                  <div
                    className="form-group-row statusac"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      margin: 0,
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
                    <label htmlFor="chkDisplayOnHome" style={{ margin: 0 }}>
                      Display On Home
                    </label>
                  </div>
                  <div
                    className="form-group-row statusac"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      margin: 0,
                    }}
                  >
                    <input
                      type="checkbox"
                      id="chkDisplayOnMonthly"
                      checked={formData.displayOnMonthly === 1}
                      onChange={(e) =>
                        handleInput(
                          "displayOnMonthly",
                          e.target.checked ? 1 : 0,
                        )
                      }
                    />
                    <label htmlFor="chkDisplayOnMonthly" style={{ margin: 0 }}>
                      Display On Monthly Page
                    </label>
                  </div>
                </div>
                <h2 style={{ marginTop: "25px" }}>Only for SEO Purpose</h2>
                <hr />
                {[
                  {
                    field: "metaTitle",
                    label: "Meta Title",
                    placeholder:
                      "e.g. Support Child Education Monthly | Donify",
                  },
                  {
                    field: "metaKeywords",
                    label: "Meta Keywords",
                    placeholder:
                      "e.g. monthly donation, child education, charity, non-profit",
                  },
                  {
                    field: "metaDescriptions",
                    label: "Meta Description",
                    placeholder:
                      "e.g. Join Donify's monthly giving program to support child education and transform lives.",
                  },
                  {
                    field: "metaSchema",
                    label: "Meta Schema (JSON-LD)",
                    placeholder:
                      'e.g. {"@context": "https://schema.org", "@type": "NonprofitType"}',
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

                <TabNavigation />
              </div>
              <div
                className={`tabs ${activeTab === "tab-more" ? "active" : ""}`}
              >
                <h2 style={{ fontSize: "18px" }}>Monthly Donor More Data</h2>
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
                      <th style={{ ...thStyle, width: "90px" }}>Type*</th>
                      <th style={{ ...thStyle, width: "160px" }}>Title</th>
                      <th style={{ ...thStyle, width: "220px" }}>
                        Value / Answer
                      </th>
                      <th style={{ ...thStyle, width: "100px" }}>Option</th>
                      <th style={{ ...thStyle, width: "200px" }}>Image</th>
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
                    {moreRows.map((row, idx) => (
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
                        <td style={{ ...tdStyle, width: "90px" }}>
                          <select
                            value={row.monthlyDonorMoreType}
                            onChange={(e) =>
                              updateMoreRow(
                                idx,
                                "monthlyDonorMoreType",
                                e.target.value,
                              )
                            }
                            style={{
                              width: "100%",
                              height: "36px",
                              padding: "4px 6px",
                              fontSize: "13px",
                            }}
                          >
                            {MORE_TYPE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td style={{ ...tdStyle, width: "160px" }}>
                          <input
                            type="text"
                            placeholder="e.g. What does ₹500/mo cover?"
                            value={row.monthlyDonorMoreTitle}
                            onChange={(e) =>
                              updateMoreRow(
                                idx,
                                "monthlyDonorMoreTitle",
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
                        <td style={{ ...tdStyle, width: "220px" }}>
                          <input
                            type="text"
                            placeholder="e.g. 100% goes directly to school fees & kits"
                            value={row.monthlyDonorMoreValue}
                            onChange={(e) =>
                              updateMoreRow(
                                idx,
                                "monthlyDonorMoreValue",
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
                        <td style={{ ...tdStyle, width: "100px" }}>
                          <input
                            type="text"
                            placeholder="e.g. 80G Tax Exempt"
                            value={row.monthlyDonorMoreOption}
                            onChange={(e) =>
                              updateMoreRow(
                                idx,
                                "monthlyDonorMoreOption",
                                e.target.value,
                              )
                            }
                            style={{
                              width: "100%",
                              height: "36px",
                              padding: "4px 6px",
                              fontSize: "13px",
                            }}
                          />
                        </td>
                        <td style={{ ...tdStyle, width: "200px" }}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                            }}
                          >
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                handleMoreFileChange(idx, e.target.files[0])
                              }
                              style={{ fontSize: "11px", flex: 1, minWidth: 0 }}
                            />
                            {row.imagePreview && (
                              <img
                                src={getImageUrl(row.imagePreview)}
                                alt="Preview"
                                height={32}
                                style={{
                                  flexShrink: 0,
                                  borderRadius: "3px",
                                  border: "1px solid #ddd",
                                }}
                              />
                            )}
                          </div>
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
                              onClick={() => removeRow(idx)}
                              style={{
                                color: "red",
                                background: "none",
                                border: "none",
                                cursor: "pointer",
                                fontSize: "16px",
                                fontWeight: "bold",
                              }}
                              title="Delete Row"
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
                    onClick={() => {
                      const last = moreRows[moreRows.length - 1];
                      const isInvalid =
                        !last.monthlyDonorMoreTitle &&
                        !last.monthlyDonorMoreValue &&
                        !last.monthlyDonorMoreOption;
                      if (isInvalid) {
                        return toast.error(
                          "Please fill title, value, or option in the current row before adding a new one.",
                        );
                      }
                      addMoreRow();
                    }}
                  >
                    + Add More
                  </button>
                  {monthlyDonorID && (
                    <button
                      type="button"
                      style={updateBtnStyle}
                      onClick={handleUpdateMoreData}
                      disabled={isSavingMore}
                    >
                      {isSavingMore
                        ? "Updating..."
                        : "Update Monthly Donor More"}
                    </button>
                  )}
                </div>
                <TabNavigation />
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
