"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import { useSelector } from "react-redux";
import SunEditor from "@/components/backendcomponents/SunEditor";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import {
  useGetBlogByIDQuery,
  useSaveBlogMutation,
  useUpdateBlogMutation,
} from "@/store/backendSlice/blogAPISlice";
import { validateFields } from "@/utils/validateFields";

export default function AddUpdBlog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const blogID = searchParams.get("ID");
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
    data: blogResponse,
    isSuccess,
    isLoading: isFetching,
  } = useGetBlogByIDQuery(blogID, {
    skip: !blogID,
    refetchOnMountOrArgChange: true,
  });

  const [saveBlog, { isLoading: isSaving }] = useSaveBlogMutation();
  const [updateBlog, { isLoading: isUpdating }] = useUpdateBlogMutation();

  const [formData, setFormData] = useState({
    blogName: "",
    blogNameUrl: "",
    blogLogo: "",
    blogImage: "",
    description: "",
    activeStatus: 1,
    metaTitle: "",
    metaKeywords: "",
    metaDescriptions: "",
    metaSchema: "",
  });

  const [formErrors, setFormErrors] = useState({});
  const [previews, setPreviews] = useState({ blogLogo: null, blogImage: null });
  const [selectedFiles, setSelectedFiles] = useState({
    blogLogo: null,
    blogImage: null,
  });
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn)
      router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading) {
      if (
        blogID ? pagePermission.CanWrite !== 1 : pagePermission.CanAdd !== 1
      ) {
        toast.error(
          `You do not have permission to ${blogID ? "update" : "add"} records.`,
        );
        router.push("/donify-admin/dashboard");
      }
    }
  }, [isPermissionsReady, pagePermission, blogID, router]);

  useEffect(() => {
    if (isSuccess && blogResponse?.data) {
      const d = blogResponse.data;
      setFormData({
        blogName: d.BlogName || "",
        blogNameUrl: d.BlogNameUrl || "",
        blogLogo: d.BlogLogo || "",
        blogImage: d.BlogImage || "",
        description: d.Description || "",
        activeStatus: d.ActiveStatus ?? 1,
        metaTitle: d.MetaTitle || "",
        metaKeywords: d.MetaKeywords || "",
        metaDescriptions: d.MetaDescriptions || "",
        metaSchema: d.MetaSchema || "",
      });
      setPreviews({
        blogLogo: d.BlogLogo
          ? `/uploads/onlineImages/BlogImages/${d.BlogLogo}`
          : null,
        blogImage: d.BlogImage
          ? `/uploads/onlineImages/BlogImages/${d.BlogImage}`
          : null,
      });
    }
  }, [isSuccess, blogResponse]);

  const handleInput = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const generateSlug = (text) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-");

  const handleFileChange = (e, field) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop();
    const slug =
      formData.blogNameUrl || generateSlug(formData.blogName) || "blog";
    const newFile = new File(
      [file],
      `${slug}-${field.replace("blog", "").toLowerCase()}.${ext}`,
      { type: file.type },
    );
    setFormData((prev) => ({ ...prev, [field]: newFile.name }));
    setSelectedFiles((prev) => ({ ...prev, [field]: newFile }));
    setPreviews((prev) => ({ ...prev, [field]: URL.createObjectURL(newFile) }));
  };

  const validationRules = {
    blogName: { required: true, requiredMessage: "Blog Name is required." },
    blogNameUrl: { required: true, requiredMessage: "Blog URL is required." },
    blogLogo: { required: !blogID, requiredMessage: "Logo is required." },
    blogImage: {
      required: !blogID,
      requiredMessage: "Banner Image is required.",
    },
  };

  const handleSubmit = async () => {
    const errors = validateFields(formData, validationRules);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error("Please fill required fields.");
      return;
    }

    let uploadedFileNames = { ...formData };
    setIsUploading(true);
    for (const [field, file] of Object.entries(selectedFiles)) {
      if (file) {
        const uploadData = new FormData();
        uploadData.append("file", file);
        uploadData.append("folder", "uploads/onlineImages/BlogImages");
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
            return;
          }
          uploadedFileNames[field] = result.fileName;
        } catch {
          toast.error(`Error uploading ${field}`);
          setIsUploading(false);
          return;
        }
      }
    }
    setIsUploading(false);

    try {
      const payload = {
        ...uploadedFileNames,
        activeStatus: parseInt(formData.activeStatus),
        updatedBy: adminUserName,
      };
      let res;
      if (blogID) {
        res = await updateBlog({
          ...payload,
          blogID: parseInt(blogID),
        }).unwrap();
      } else {
        res = await saveBlog({ ...payload, createdBy: adminUserName }).unwrap();
      }
      if (res.success) {
        toast.success(res.message || "Saved successfully");
        router.push("/donify-admin/manage-blogs");
      } else {
        toast.error(res.message || "Failed.");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong");
    }
  };

  if (isFetching) return <div className="container p-5">Loading...</div>;

  return (
    <main className="add_update container" style={{ padding: "24px" }}>
      <div className="form-box">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "20px",
          }}
        >
          <h1>{blogID ? "Update" : "Add"} Blog</h1>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              className="back-btn"
              onClick={() => router.push("/donify-admin/manage-blogs")}
              style={{ padding: "10px 15px" }}
            >
              Back
            </button>
            <button
              className="submit-btn"
              onClick={handleSubmit}
              disabled={isSaving || isUpdating || isUploading}
              style={{ padding: "10px 15px", width: "auto", margin: 0 }}
            >
              {isSaving || isUpdating || isUploading
                ? isUploading
                  ? "Uploading..."
                  : "Saving..."
                : "Submit"}
            </button>
          </div>
        </div>

        <div className="form-group-row">
          <div className="form-group" style={{ flex: 1 }}>
            <label>Blog Name*</label>
            <input
              type="text"
              placeholder="Blog Name"
              value={formData.blogName}
              onChange={(e) => {
                const val = e.target.value;
                handleInput("blogName", val);
                if (!blogID) {
                  handleInput("blogNameUrl", generateSlug(val));
                  handleInput("metaTitle", val ? `${val} | Donify` : "");
                }
              }}
            />
            {formErrors.blogName && (
              <p className="error">{formErrors.blogName}</p>
            )}
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Blog URL*</label>
            <input
              type="text"
              placeholder="blog-url"
              value={formData.blogNameUrl}
              onChange={(e) => handleInput("blogNameUrl", e.target.value)}
            />
            {formErrors.blogNameUrl && (
              <p className="error">{formErrors.blogNameUrl}</p>
            )}
          </div>
        </div>
        <div
          className="form-group-row"
          style={{ display: "flex", gap: "20px", marginTop: "15px" }}
        >
          <div className="form-group" style={{ flex: 1 }}>
            <label>Blog Logo*</label>
            <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(e, "blogLogo")}
                style={{ flex: 1 }}
              />
              {previews.blogLogo && (
                <div style={{ flex: "0 0 70px" }}>
                  <img
                    src={previews.blogLogo}
                    alt="Logo"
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
            <span className="hint-text">(Image Size 413 × 254)</span>
            {formErrors.blogLogo && (
              <p className="error">{formErrors.blogLogo}</p>
            )}
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Blog Banner Image*</label>
            <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(e, "blogImage")}
                style={{ flex: 1 }}
              />
              {previews.blogImage && (
                <div style={{ flex: "0 0 70px" }}>
                  <img
                    src={previews.blogImage}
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
            <span className="hint-text">(Image Size 1910 × 557)</span>
            {formErrors.blogImage && (
              <p className="error">{formErrors.blogImage}</p>
            )}
          </div>
        </div>

        <div
          className="form-group"
          style={{ marginBottom: "20px", marginTop: "15px" }}
        >
          <label>Description</label>
          <SunEditor
            value={formData.description || ""}
            onChange={(v) => handleInput("description", v)}
          />
        </div>

        <div className="form-group-row statusac">
          <input
            type="checkbox"
            id="chkActiveStatus"
            checked={formData.activeStatus === 1}
            onChange={(e) =>
              handleInput("activeStatus", e.target.checked ? 1 : 0)
            }
          />
          <label htmlFor="chkActiveStatus">Status (Active/Inactive)</label>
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

        <div
          className="submit-back-container"
          style={{ gap: "10px", textAlign: "start" }}
        >
          <button
            className="back-btn"
            onClick={() => router.push("/donify-admin/manage-blogs")}
            style={{ marginRight: "12px" }}
          >
            Back
          </button>
          <button
            className="submit-btn"
            onClick={handleSubmit}
            disabled={isSaving || isUpdating || isUploading}
          >
            {isSaving || isUpdating || isUploading
              ? isUploading
                ? "Uploading..."
                : "Saving..."
              : "Submit"}
          </button>
        </div>
      </div>
    </main>
  );
}
