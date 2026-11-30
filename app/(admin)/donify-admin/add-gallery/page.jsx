"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import { useSelector } from "react-redux";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import {
  useSaveGalleryItemMutation,
  useUpdateGalleryItemMutation,
  useGetAllGalleryQuery,
  useDeleteGalleryItemMutation,
} from "@/store/backendSlice/galleryAPISlice";
import { validateFields } from "@/utils/validateFields";

const thStyle = {
  padding: "8px",
  border: "1px solid #ddd",
  background: "#f1f1f1",
  textAlign: "left",
  fontSize: "13px",
  fontWeight: "600",
};
const tdStyle = { padding: "8px", border: "1px solid #ddd", fontSize: "13px" };

export default function AddUpdGallery() {
  const router = useRouter();
  const [activeVideo, setActiveVideo] = useState(null);
  const searchParams = useSearchParams();
  const galleryID = searchParams.get("ID");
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
  const {
    data: galleryResponse,
    isSuccess,
    isLoading: isFetching,
    refetch,
  } = useGetAllGalleryQuery(undefined, { refetchOnMountOrArgChange: true });

  const [saveGallery, { isLoading: isSaving }] = useSaveGalleryItemMutation();
  const [updateGallery, { isLoading: isUpdating }] =
    useUpdateGalleryItemMutation();
  const [deleteGallery] = useDeleteGalleryItemMutation();

  const [formData, setFormData] = useState({
    galleryTitle: "",
    galleryImage: "",
    galleryVideoURL: "",
    activeStatus: 1,
  });

  const [formErrors, setFormErrors] = useState({});
  const [preview, setPreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn)
      router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading) {
      if (
        galleryID ? pagePermission.CanWrite !== 1 : pagePermission.CanAdd !== 1
      ) {
        toast.error(
          `You do not have permission to ${galleryID ? "update" : "add"} records.`,
        );
        router.push("/donify-admin/dashboard");
      }
    }
  }, [isPermissionsReady, pagePermission, galleryID, router]);

  useEffect(() => {
    if (galleryID && isSuccess && galleryResponse?.data) {
      const item = galleryResponse.data.find(
        (i) => i.GalleryID === parseInt(galleryID),
      );
      if (item) {
        setFormData({
          galleryTitle: item.GalleryTitle || "",
          galleryImage: item.GalleryImage || "",
          galleryVideoURL: item.GalleryVideoURL || "",
          activeStatus: 1,
        });
        if (item.GalleryImage) {
          setPreview(
            `/uploads/onlineImages/GalleryImages/${item.GalleryImage}`,
          );
        }
      }
    }
  }, [galleryID, isSuccess, galleryResponse]);

  const handleInput = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setFormErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop();
    const slug =
      formData.galleryTitle.toLowerCase().replace(/[^a-z0-9]/g, "-") ||
      "gallery";
    const newFileName = `${slug}-${Date.now()}.${ext}`;
    const newFile = new File([file], newFileName, { type: file.type });

    setFormData((prev) => ({ ...prev, galleryImage: newFileName }));
    setSelectedFile(newFile);
    setPreview(URL.createObjectURL(newFile));
    if (formErrors.galleryImage)
      setFormErrors((prev) => ({ ...prev, galleryImage: "" }));
  };

  const handleSubmit = async () => {
    const rules = {
      galleryTitle: { required: true, requiredMessage: "Title is required" },
    };
    if (!galleryID && !selectedFile && !formData.galleryImage) {
      rules.galleryImage = {
        required: true,
        requiredMessage: "Gallery Image is required",
      };
    }

    const errors = validateFields(formData, rules);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    let finalImageUrl = formData.galleryImage;
    if (selectedFile) {
      setIsUploading(true);
      const uploadData = new FormData();
      uploadData.append("file", selectedFile);
      uploadData.append("folder", "uploads/onlineImages/GalleryImages");
      uploadData.append("fileName", selectedFile.name);
      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        const result = await res.json();
        if (!result.success) {
          toast.error("Image upload failed.");
          setIsUploading(false);
          return;
        }
        finalImageUrl = result.fileName;
      } catch {
        toast.error("Error uploading image.");
        setIsUploading(false);
        return;
      }
      setIsUploading(false);
    }

    try {
      const payload = {
        galleryType: formData.galleryVideoURL ? "Video" : "Image",
        galleryTitle: formData.galleryTitle,
        galleryImage: finalImageUrl,
        galleryVideoURL: formData.galleryVideoURL,
        activeStatus: 1,
        updatedBy: adminUserName,
      };

      let res;
      if (galleryID) {
        // Update existing item
        payload.galleryID = parseInt(galleryID);
        res = await updateGallery(payload).unwrap();
      } else {
        // Save new item
        res = await saveGallery(payload).unwrap();
      }

      if (res.success) {
        toast.success(
          res.message ||
            (galleryID ? "Updated successfully" : "Saved successfully"),
        );
        if (!galleryID) {
          // Reset form only if it's a new entry
          setFormData({
            galleryTitle: "",
            galleryImage: "",
            galleryVideoURL: "",
            activeStatus: 1,
          });
          setPreview(null);
          setSelectedFile(null);
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
        refetch();
        if (galleryID) window.location.href = "/donify-admin/add-gallery";
      } else {
        toast.error(res.message || "Failed.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this gallery item?")) return;
    try {
      const res = await deleteGallery(id).unwrap();
      if (res.success) {
        toast.success("Gallery item deleted successfully");
        refetch();
      } else {
        toast.error("Delete failed");
      }
    } catch (err) {
      toast.error("An error occurred");
    }
  };

  const getAutoplayUrl = (url) => {
    if (!url) return "";
    let finalUrl = url;
    if (finalUrl.includes("youtube.com/embed/")) {
      finalUrl += finalUrl.includes("?") ? "&autoplay=1" : "?autoplay=1";
    }
    return finalUrl;
  };

  if (isFetching) return <div className="p-5">Loading...</div>;

  return (
    <main className="add_update container">
      <div className="form-box">
        <h2 style={{ fontSize: "16px", fontWeight: 600, marginBottom: "20px" }}>
          Add New Gallery Item
        </h2>

        <div
          style={{
            marginBottom: "25px",
            padding: "18px",
            border: "1px solid #e5e5e5",
            borderRadius: "6px",
            background: "#fff",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          }}
        >
          <div
            style={{ display: "flex", gap: "20px", alignItems: "flex-start" }}
          >
            <div className="form-group" style={{ flex: 1 }}>
              <label style={{ fontSize: "13px", color: "#666" }}>Title*</label>
              <input
                type="text"
                placeholder="e.g. Workshop"
                value={formData.galleryTitle}
                onChange={(e) => handleInput("galleryTitle", e.target.value)}
                className={formErrors.galleryTitle ? "error-input" : ""}
                style={{ padding: "8px 12px" }}
              />
              {formErrors.galleryTitle && (
                <p
                  className="error"
                  style={{ fontSize: "11px", marginTop: "4px" }}
                >
                  {formErrors.galleryTitle}
                </p>
              )}
            </div>

            <div className="form-group" style={{ flex: 1.5 }}>
              <label style={{ fontSize: "13px", color: "#666" }}>
                Gallery Image*
              </label>
              <div
                style={{ display: "flex", gap: "10px", alignItems: "center" }}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleFileChange}
                  className={formErrors.galleryImage ? "error-input" : ""}
                  style={{ flex: 1, padding: "5px" }}
                />
                {preview && (
                  <img
                    src={preview}
                    alt="Preview"
                    width={40}
                    height={40}
                    style={{
                      borderRadius: "4px",
                      objectFit: "cover",
                      border: "1px solid #ddd",
                    }}
                  />
                )}
              </div>
              {formErrors.galleryImage && (
                <p
                  className="error"
                  style={{ fontSize: "11px", marginTop: "4px" }}
                >
                  {formErrors.galleryImage}
                </p>
              )}
            </div>

            <div className="form-group" style={{ flex: 1.5 }}>
              <label style={{ fontSize: "13px", color: "#666" }}>
                Video URL
              </label>
              <input
                type="text"
                placeholder="https://youtube.com/..."
                value={formData.galleryVideoURL}
                onChange={(e) => handleInput("galleryVideoURL", e.target.value)}
                style={{ padding: "8px 12px" }}
              />
            </div>

            <div style={{ paddingTop: "24px" }}>
              {(galleryID
                ? pagePermission?.CanWrite === 1
                : pagePermission?.CanAdd === 1) && (
                <button
                  className="submit-btn"
                  onClick={handleSubmit}
                  disabled={isSaving || isUploading}
                  style={{
                    margin: 0,
                    padding: "9px 20px",
                    backgroundColor: "#0D4741",
                    color: "#fff",
                    fontSize: "13px",
                    borderRadius: "4px",
                    fontWeight: "600",
                  }}
                >
                  {isSaving || isUpdating || isUploading
                    ? "Saving..."
                    : galleryID
                      ? "Update Item"
                      : "+ Add Item"}
                </button>
              )}
            </div>
          </div>
        </div>
        {galleryResponse?.data?.length > 0 && (
          <div style={{ marginTop: "20px" }}>
            <table
              style={{
                width: "40%",
                borderCollapse: "collapse",
                border: "1px solid #eee",
              }}
            >
              <thead>
                <tr>
                  <th style={{ ...thStyle, width: "50px" }}>#</th>
                  <th style={{ ...thStyle, width: "120px" }}>Preview</th>
                  <th style={thStyle}>Title</th>
                  <th
                    style={{ ...thStyle, width: "100px", textAlign: "center" }}
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {galleryResponse.data.map((item, index) => (
                  <tr key={item.GalleryID}>
                    <td style={tdStyle}>{index + 1}</td>
                    <td style={tdStyle}>
                      <div
                        onClick={() =>
                          item.GalleryType === "Video" &&
                          setActiveVideo(item.GalleryVideoURL)
                        }
                        style={{
                          position: "relative",
                          width: "60px",
                          height: "45px",
                          cursor:
                            item.GalleryType === "Video"
                              ? "pointer"
                              : "default",
                        }}
                      >
                        <img
                          src={`/uploads/onlineImages/GalleryImages/${item.GalleryImage}`}
                          alt="gallery"
                          width={60}
                          height={45}
                          style={{
                            borderRadius: "4px",
                            objectFit: "cover",
                            width: "100%",
                            height: "100%",
                          }}
                          onError={(e) => {
                            e.target.src = "/icon/donify.svg";
                          }}
                        />
                        {item.GalleryType === "Video" && (
                          <div
                            style={{
                              position: "absolute",
                              top: 0,
                              left: 0,
                              right: 0,
                              bottom: 0,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              backgroundColor: "rgba(0,0,0,0.2)",
                              borderRadius: "4px",
                            }}
                          >
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 24 24"
                              fill="white"
                            >
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          </div>
                        )}
                      </div>
                    </td>
                    <td style={tdStyle}>{item.GalleryTitle}</td>
                    <td style={{ ...tdStyle, textAlign: "center" }}>
                      {pagePermission?.CanDelete === 1 && (
                        <button
                          onClick={() => handleDelete(item.GalleryID)}
                          style={{
                            color: "#dc2626",
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            fontWeight: "600",
                            fontSize: "12px",
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-start",
            gap: "10px",
            marginTop: "30px",
          }}
        >
          <button
            className="back-btn"
            onClick={() =>
              (window.location.href = "/donify-admin/manage-gallery")
            }
            style={{
              backgroundColor: "#424242",
              color: "#fff",
              border: "none",
              padding: "8px 16px",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            Back
          </button>
        </div>
      </div>

      {/* Inline Video Popup */}
      {activeVideo && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.8)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100%",
              maxWidth: "800px",
              aspectRatio: "16/9",
              backgroundColor: "#000",
              borderRadius: "8px",
              overflow: "hidden",
              boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
            }}
          >
            <button
              onClick={() => setActiveVideo(null)}
              style={{
                position: "absolute",
                top: "10px",
                right: "10px",
                width: "30px",
                height: "30px",
                borderRadius: "50%",
                backgroundColor: "rgba(255,255,255,0.2)",
                color: "#fff",
                border: "none",
                cursor: "pointer",
                zIndex: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "bold",
              }}
            >
              ✕
            </button>
            <iframe
              src={getAutoplayUrl(activeVideo)}
              style={{ width: "100%", height: "100%", border: "none" }}
              allow="autoplay; encrypted-media"
              allowFullScreen
            ></iframe>
          </div>
        </div>
      )}
    </main>
  );
}
