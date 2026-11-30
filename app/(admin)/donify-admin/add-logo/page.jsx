"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import {
  useGetLogoByIDQuery,
  useSaveLogoMutation,
  useUpdateLogoMutation,
} from "@/store/backendSlice/logoAPISlice";
import { validateFields } from "@/utils/validateFields";
import Loader from "@/components/frontendcomponents/atoms/Loader";

const getImageUrl = (fileName) => {
  if (!fileName) return null;
  if (
    fileName.startsWith("blob:") ||
    fileName.startsWith("data:") ||
    fileName.startsWith("http://") ||
    fileName.startsWith("https://")
  )
    return fileName;
  if (fileName.startsWith("/")) return fileName;
  return `/onlineImages/LogoImages/${fileName}`;
};

const generateSlug = (text) =>
  (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

export default function AddUpdLogo() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const logoID = searchParams.get("ID");
  const adminUserName =
    useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(
    undefined,
    {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000, // 3 minutes
      skipPollingIfUnfocused: true,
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
      const requiredPermission = logoID
        ? pagePermission.CanWrite
        : pagePermission.CanAdd;
      if (requiredPermission !== 1) {
        toast.error(
          `You do not have permission to ${logoID ? "edit" : "add"} Logo`,
        );
        router.push("/donify-admin/manage-logo");
      }
    }
  }, [isPermissionsReady, pagePermission, logoID, router]);

  const { data: logoResponse, isLoading: isFetching } = useGetLogoByIDQuery(
    logoID,
    {
      skip: !logoID,
      refetchOnMountOrArgChange: true,
    },
  );

  const [saveLogo, { isLoading: isSaving }] = useSaveLogoMutation();
  const [updateLogo, { isLoading: isUpdating }] = useUpdateLogoMutation();

  const [formErrors, setFormErrors] = useState({});
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  const [formData, setFormData] = useState({
    logoName: "",
    logoNameURL: "",
    logoImage: "",
    displayOrder: 0,
    activeStatus: 1,
  });

  useEffect(() => {
    if (!logoResponse?.data) return;
    const data = logoResponse.data;
    const image = data.LogoImage || data.logoImage || "";
    setFormData({
      logoName: data.LogoName || data.logoName || "",
      logoNameURL: data.LogoNameURL || data.logoNameURL || "",
      logoImage: image,
      displayOrder: data.DisplayOrder ?? data.displayOrder ?? 0,
      activeStatus: data.ActiveStatus ?? data.activeStatus ?? 0,
    });
    if (image) setImagePreview(getImageUrl(image));
  }, [logoResponse]);

  const handleInput = (field, value) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === "logoName" && !logoID) {
        updated.logoNameURL = generateSlug(value);
      }
      return updated;
    });
    setFormErrors((prev) => {
      const e = { ...prev };
      if (e[field]) e[field] = "";
      if (field === "logoName" && !logoID && e.logoNameURL) e.logoNameURL = "";
      return e;
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop();
    const slug =
      generateSlug(formData.logoNameURL) ||
      generateSlug(formData.logoName) ||
      "logo";
    const newFile = new File([file], `${slug}-image.${ext}`, {
      type: file.type,
    });
    setFormData((prev) => ({ ...prev, logoImage: newFile.name }));
    setSelectedImageFile(newFile);
    setImagePreview(URL.createObjectURL(newFile));
    setFormErrors((prev) => ({ ...prev, logoImage: "" }));
  };

  const validationRules = {
    logoName: { required: true, requiredMessage: "Please enter Logo name." },
    logoNameURL: { required: true, requiredMessage: "Please enter URL." },
  };

  const handleSubmit = async () => {
    setIsProcessing(true);
    const errors = validateFields(formData, validationRules);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setIsProcessing(false);
      return;
    }
    setFormErrors({});
    try {
      let uploadedImage = formData.logoImage;
      if (selectedImageFile) {
        setIsUploading(true);
        const uploadData = new FormData();
        uploadData.append("file", selectedImageFile);
        uploadData.append("folder", "uploads/onlineImages/LogoImages");
        uploadData.append("fileName", selectedImageFile.name);
        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            body: uploadData,
          });
          const result = await res.json();
          if (!result.success) {
            toast.error(`Failed to upload image: ${result.message}`);
            setIsUploading(false);
            setIsProcessing(false);
            return;
          }
          uploadedImage = result.fileName;
        } catch {
          toast.error("Error uploading image");
          setIsUploading(false);
          setIsProcessing(false);
          return;
        }
        setIsUploading(false);
      }

      const userStr =
        typeof window !== "undefined" ? localStorage.getItem("user") : null;
      const userName =
        (userStr ? JSON.parse(userStr) : null)?.UserFullName ||
        adminUserName ||
        "Admin Panel";

      if (logoID) {
        const res = await updateLogo({
          logoID: parseInt(logoID),
          logoName: formData.logoName,
          logoNameURL: formData.logoNameURL,
          logoImage: uploadedImage,
          displayOrder: parseInt(formData.displayOrder) || 0,
          activeStatus: parseInt(formData.activeStatus),
          updatedBy: userName,
        }).unwrap();
        if (res.success) {
          toast.success(res.message || "Logo updated successfully");
          router.push("/donify-admin/manage-logo");
        } else {
          toast.error(res.message || "Update failed");
        }
      } else {
        const res = await saveLogo({
          logoName: formData.logoName,
          logoNameURL: formData.logoNameURL,
          logoImage: uploadedImage,
          displayOrder: parseInt(formData.displayOrder) || 0,
          activeStatus: parseInt(formData.activeStatus),
          createdBy: userName,
        }).unwrap();
        if (res.success) {
          toast.success(res.message || "Logo saved successfully");
          router.push("/donify-admin/manage-logo");
        } else {
          toast.error(res.message || "Save failed");
        }
      }
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong");
    } finally {
      setIsProcessing(false);
    }
  };

  if (isFetching) return <div className="container p-5">Loading...</div>;

  const isGlobalLoading = isProcessing || isSaving || isUpdating || isUploading;

  return (
    <>
      <Loader show={isGlobalLoading} />
      <main className="add_update container" style={{ padding: "24px" }}>
        <div className="form-box">
          <h1>{logoID ? "Update" : "Add"} Logo</h1>

          <div
            className="form-group-row"
            style={{ marginBottom: "15px", alignItems: "center" }}
          >
            <div className="form-group displayorder">
              <label>Logo Name*</label>
              <input
                type="text"
                placeholder="e.g. Company Logo"
                value={formData.logoName}
                onChange={(e) => handleInput("logoName", e.target.value)}
                className={formErrors.logoName ? "error-input" : ""}
              />
              {formErrors.logoName && (
                <p className="error">{formErrors.logoName}</p>
              )}
            </div>
            <div className="form-group displayorder">
              <label>Image</label>
              <input type="file" accept="image/*" onChange={handleFileChange} />
               <span class="hint-text">(Image Size 190 × 74)</span>
            </div>
            {imagePreview && (
              <img
                src={imagePreview}
                alt="Preview"
                height={50}
                width={50}
                style={{ borderRadius: "4px", display: "block" }}
              />
            )}
            <div className="form-group displayorder" style={{ opacity: "0" }}>
              <label>Name URL*</label>
              <input
                type="text"
                value={formData.logoNameURL}
                onChange={(e) => handleInput("logoNameURL", e.target.value)}
              />
            </div>
          </div>
          <div className="form-group-row" style={{ marginBottom: "15px" }}>
            {logoID && (
              <div className="form-group displayorder">
                <label>Display Order</label>
                <input
                  type="number"
                  placeholder="e.g. 1"
                  min="0"
                  value={formData.displayOrder}
                  onChange={(e) => handleInput("displayOrder", e.target.value)}
                />
              </div>
            )}
            <div className="form-group-row statusac">
              <input
                type="checkbox"
                id="chkActiveStatus"
                checked={formData.activeStatus === 1}
                onChange={(e) =>
                  handleInput("activeStatus", e.target.checked ? 1 : 0)
                }
                style={{ width: "auto", marginBottom: "0" }}
              />
              <label htmlFor="chkActiveStatus" style={{ marginBottom: "0" }}>
                {" "}
                Status (Active/Inactive)
              </label>
            </div>
          </div>
          <button
            className="submit-btn"
            onClick={handleSubmit}
            disabled={isGlobalLoading}
          >
            {isGlobalLoading ? "Please wait..." : "Submit"}
          </button>
          <button
            type="button"
            className="back-btn"
            onClick={() => router.push("/donify-admin/manage-logo")}
          >
            Back
          </button>
        </div>
      </main>
    </>
  );
}
