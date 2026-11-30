'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import SunEditor from "@/components/backendcomponents/SunEditor";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import {
  useGetTestimonialByIDQuery,
  useSaveTestimonialMutation,
  useUpdateTestimonialMutation
} from "@/store/backendSlice/testimonialAPISlice";
import { validateFields } from "@/utils/validateFields";

export default function AddUpdTestimonial() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ID = searchParams.get("ID");

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
    refetchOnMountOrArgChange: true,
    pollingInterval: 180000, // 3 minutes
    skipPollingIfUnfocused: true,
  },);

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const { data: fetchedData, isLoading: isFetching } = useGetTestimonialByIDQuery(ID, {
    skip: !ID,
    refetchOnMountOrArgChange: true
  });

  const [saveMutation, { isLoading: isSaving }] = useSaveTestimonialMutation();
  const [updateMutation, { isLoading: isUpdating }] = useUpdateTestimonialMutation();

  const [formData, setFormData] = useState({
    testimonialType: "",
    testimonialTitle: "",
    testimonialPunchline: "",
    testimonialImage: "",
    testimonialDescription: "",
    displayOrder: 1,
    activeStatus: 1,
    displayOnHome: 1,
    testimonialVideo: "",
    testimonialHeading: "",
    testimonialUniversityName: "",
    testimonialUniversityPunchline: ""
  });

  const [formErrors, setFormErrors] = useState({});
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) {
      router.push("/donify-admin/login");
    }
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading) {
      if (ID ? pagePermission.CanWrite !== 1 : pagePermission.CanAdd !== 1) {
        toast.error(`You do not have permission to ${ID ? "update" : "add"} records.`);
        router.push("/donify-admin/dashboard");
      }
    }
  }, [isPermissionsReady, pagePermission, ID, router]);

  useEffect(() => {
    if (fetchedData?.data) {
      const data = fetchedData.data;
      setFormData({
        testimonialType: data.TestimonialType,
        testimonialTitle: data.TestimonialTitle || "",
        testimonialPunchline: data.TestimonialPunchline || "",
        testimonialImage: data.TestimonialImage || "",
        testimonialDescription: data.TestimonialDescription || "",
        displayOrder: data.DisplayOrder || 1,
        activeStatus: data.ActiveStatus || 0,
        displayOnHome: data.DisplayOnHome || 0,
        testimonialVideo: data.TestimonialVideo || "",
        testimonialHeading: data.TestimonialHeading || "",
        testimonialUniversityName: data.TestimonialUniversityName || "",
        testimonialUniversityPunchline: data.TestimonialUniversityPunchline || ""
      });
      if (data.TestimonialImage) {
        setPreview(`/uploads/onlineImages/TestimonialImages/${data.TestimonialImage}`);
      }
    }
  }, [fetchedData]);

  const handleInput = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => {
        const e = { ...prev };
        delete e[field];
        return e;
      });
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreview(URL.createObjectURL(file));
    }
  };
  const handleSubmit = async () => {
    const rules = {
      testimonialType: {
        required: true,
        requiredMessage: "Please select type.",
      },
      testimonialTitle: {
        required: true,
        requiredMessage: "Please enter name.",
      },
    };
    if (
      formData.testimonialType === "Our Team" ||
      formData.testimonialType === "Students Testimonial" ||
      formData.testimonialType === "Counselling Feedback"
    ) {
      rules.testimonialDescription = {
        required: true,
        requiredMessage: "Please enter description.",
      };
    }
    if (formData.testimonialType === "Transformative") {
      rules.testimonialVideo = {
        required: true,
        requiredMessage: "Please enter Youtube Video URL.",
      };
    }
    const errors = validateFields(formData, rules);
    // if (!formData.testimonialImage && !selectedFile) {
    //   errors.testimonialImage = "Please select an image.";
    // }
    if (
      formData.testimonialType === "Transformative" &&
      !formData.testimonialVideo.trim()
    ) {
      errors.testimonialVideo = "Please enter Youtube Video URL.";
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return toast.error("Please fill required fields.");
    }
    const userStr = localStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;
    const userName = user?.UserFullName || "Admin Panel";
    try {
      let finalData = { ...formData };
      if (selectedFile) {
        setIsUploading(true);
        const uploadData = new FormData();
        uploadData.append("file", selectedFile);
        uploadData.append(
          "folder",
          "uploads/onlineImages/TestimonialImages"
        );
        uploadData.append("fileName", selectedFile.name);
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        const result = await uploadRes.json();
        if (result.success) {
          finalData.testimonialImage = result.fileName;
        }
        setIsUploading(false);
      }
      const payload = {
        TestimonialType: finalData.testimonialType,
        TestimonialTitle: finalData.testimonialTitle,
        TestimonialPunchline: finalData.testimonialPunchline,
        TestimonialImage: finalData.testimonialImage,
        TestimonialDescription: finalData.testimonialDescription,
        DisplayOrder: parseInt(finalData.displayOrder) || 1,
        ActiveStatus: finalData.activeStatus,
        DisplayOnHome: finalData.displayOnHome,
        TestimonialVideo: finalData.testimonialVideo,
        TestimonialHeading: finalData.testimonialHeading,
        TestimonialUniversityName: finalData.testimonialUniversityName,
        TestimonialUniversityPunchline:
          finalData.testimonialUniversityPunchline,
      };
      let res;
      if (ID) {
        res = await updateMutation({
          testimonialID: parseInt(ID),
          ...payload,
          updatedBy: userName,
        }).unwrap();
      } else {
        res = await saveMutation({
          ...payload,
          createdBy: userName,
        }).unwrap();
      }
      if (res.success) {
        toast.success(res.message || "Saved successfully");
        router.push("/donify-admin/manage-testimonials");
      } else {
        toast.error(res.message || "Failed to save");
      }
    } catch (error) {
      console.error("Submit Error:", error);
      toast.error(error?.data?.message || "Something went wrong");
      setIsUploading(false);
    }
  };

  if (isFetching) return <div className="p-5">Loading...</div>;

  return (
    <main className="add_update container" style={{ padding: "24px" }}>
      <div className="form-box">
        <h1>{ID ? "Update" : "Add"} Testimonial</h1>

        <div className="tabbing_sec">
          <div className="tab-nav-content" style={{ padding: '20px', border: '1px solid #eee', borderRadius: '8px' }}>

            <div className="form-group-row" style={{ display: "flex", gap: "10px", marginBottom: "15px" }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Testimonial Type*</label>
                <select
                  value={formData.testimonialType}
                  onChange={e => handleInput("testimonialType", e.target.value)}
                  className={formErrors.testimonialType ? "error-input" : ""}
                >
                  <option value="">Select Type</option>
                  <option value="Donors">Donors</option>
                  <option value="NGO Partners">NGO Partners</option>
                  <option value="Impact Beneficiaries">Impact Beneficiaries</option>
                  <option value="Volunteers">Volunteers</option>
                </select>
                {formErrors.testimonialType && <p className="error">{formErrors.testimonialType}</p>}
              </div>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Person Name / Title*</label>
                <input
                  type="text"
                  placeholder="Person Name"
                  value={formData.testimonialTitle}
                  onChange={e => handleInput("testimonialTitle", e.target.value)}
                  className={formErrors.testimonialTitle ? "error-input" : ""}
                />
                {formErrors.testimonialTitle && <p className="error">{formErrors.testimonialTitle}</p>}
              </div>
              {formData.testimonialType !== "Transformative" && (
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Punchline / Designation</label>
                  <input
                    type="text"
                    placeholder="Punchline"
                    value={formData.testimonialPunchline}
                    onChange={e => handleInput("testimonialPunchline", e.target.value)}
                  />
                </div>
              )}
            </div>
            <div className="form-group-row" style={{ display: "flex", gap: "10px", marginBottom: "15px" }}>
              <div className="form-group" style={{ display: "flex", flexDirection: "row", alignItems: "center" }}>
                <div style={{ flex: 1 }}>
                  <label>Profile Image </label>
                  <input type="file" accept="image/*" onChange={handleFileChange} className={formErrors.testimonialImage ? "error-input" : ""} />
                  <span className="hint-text">(Image Size  64 × 64)</span>
                  {formErrors.testimonialImage && <p className="error">{formErrors.testimonialImage}</p>}
                </div>
                {preview && (
                  <div style={{ marginTop: "20px", marginLeft: "12px" }}>
                    <img src={preview} alt="Preview" width={44} height={44} />
                  </div>
                )}
              </div>
              {(formData.testimonialType === "Transformative") && (
                <div className="form-group" style={{ flex: 1 }}>
                  <label>
                    {formData.testimonialType === "Our Team" ? "LinkedIn URL (Optional)" : "Youtube Video Embed URL (Optional)"}
                  </label>
                  <input
                    type="text"
                    placeholder={formData.testimonialType === "Our Team" ? "LinkedIn Profile URL" : "https://www.youtube.com/embed/7DLfLXR32SE?si=KYj6FTBVInGQOQw0"}
                    value={formData.testimonialVideo}
                    onChange={e => handleInput("testimonialVideo", e.target.value)}
                  />
                  {formErrors.testimonialVideo && (
                    <p className="error">{formErrors.testimonialVideo}</p>
                  )}
                </div>
              )}
            </div>
            {formData.testimonialType !== "Transformative" && (
              <div className="form-group" style={{ marginBottom: "15px" }}>
                <label>Testimonial Description</label>
                <textarea
                  value={formData.testimonialDescription}
                  onChange={(e) => handleInput("testimonialDescription", e.target.value)}
                  rows={6}
                  className="w-full rounded-md border border-gray-300 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter testimonial description..."
                />
                {formErrors.testimonialDescription && (
                  <p className="error">{formErrors.testimonialDescription}</p>
                )}
              </div>
            )}
            <div className="form-group-row statusac" style={{ display: "flex", alignItems: "center", gap: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <input
                  type="checkbox"
                  id="chkActive"
                  checked={formData.activeStatus === 1}
                  onChange={e => handleInput("activeStatus", e.target.checked ? 1 : 0)}
                />
                <label htmlFor="chkActive">Status (Active)</label>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <input
                  type="checkbox"
                  id="chkHome"
                  checked={formData.displayOnHome === 1}
                  onChange={e => handleInput("displayOnHome", e.target.checked ? 1 : 0)}
                />
                <label htmlFor="chkHome">Display on Home</label>
              </div>
              <div className="form-group" style={{ width: "120px", opacity: "0" }}>
                <label>Display Order</label>
                <input
                  type="number"
                  value={formData.displayOrder}
                  onChange={e => handleInput("displayOrder", e.target.value)}
                />
              </div>
            </div>
            <div className="submit-back-container" style={{ marginTop: "30px", justifyContent: "center" }}>
              <button
                className="submit-btn"
                onClick={handleSubmit}
                disabled={isSaving || isUpdating || isUploading}
              >
                {isSaving || isUpdating || isUploading ? "Saving..." : "Submit"}
              </button>
              <button className="back-btn" onClick={() => router.back()} style={{ width: "100px" }}>Back</button>
            </div>

          </div>
        </div>
      </div>
    </main>
  );
}
