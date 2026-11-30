'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import SunEditor from "@/components/backendcomponents/SunEditor";
import Loading from "@/app/loading";
import {
    useGetNGOTypeByIDQuery,
    useSaveNGOTypeMutation,
    useUpdateNGOTypeMutation,
} from "@/store/backendSlice/ngoTypeAPISlice";
import { validateFields } from "@/utils/validateFields";

const getImageUrl = (fileName) => {
    if (!fileName) return null;
    if (fileName.startsWith("blob:") || fileName.startsWith("data:") || fileName.startsWith("http://") || fileName.startsWith("https://")) return fileName;
    if (fileName.startsWith("/")) return fileName;
    return `/onlineImages/NGOTypeImages/${fileName}`;
};

const generateSlug = (text) =>
    (text || "").toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");

export default function AddUpdNGOType() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const nGOTypeID = searchParams.get("ID");
    const adminUserName = useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

    const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
        refetchOnMountOrArgChange: true,
        pollingInterval: 180000, // 3 minutes
        skipPollingIfUnfocused: true,
    },);

    const pagePermission = usePagePermission(checkData);
    const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

    useEffect(() => {
        if (isAuthCheckSuccess && !checkData?.loggedIn) router.push("/donify-admin/login");
    }, [isAuthCheckSuccess, checkData, router]);

    useEffect(() => {
        if (isPermissionsReady && !pagePermission.isLoading) {
            const requiredPermission = nGOTypeID ? pagePermission.CanWrite : pagePermission.CanAdd;
            if (requiredPermission !== 1) {
                toast.error(`You do not have permission to ${nGOTypeID ? 'edit' : 'add'} Cause Category`);
                router.push("/donify-admin/manage-ngo-type");
            }
        }
    }, [isPermissionsReady, pagePermission, nGOTypeID, router]);

    const { data: ngoTypeResponse, isLoading: isFetching } = useGetNGOTypeByIDQuery(nGOTypeID, {
        skip: !nGOTypeID, refetchOnMountOrArgChange: true
    });

    const [saveNGOType, { isLoading: isSaving }] = useSaveNGOTypeMutation();
    const [updateNGOType, { isLoading: isUpdating }] = useUpdateNGOTypeMutation();

    const [formErrors, setFormErrors] = useState({});
    const [isUploading, setIsUploading] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [imagePreviews, setImagePreviews] = useState({
        nGOTypeImage: null,
        ngoTypeHomeImage: null,
        ngoTypeBannerImage: null,
    });
    const [selectedImageFiles, setSelectedImageFiles] = useState({
        nGOTypeImage: null,
        ngoTypeHomeImage: null,
        ngoTypeBannerImage: null,
    });
    const [formData, setFormData] = useState({
        nGOTypeName: "",
        nGOTypeNameURL: "",
        nGOTypeImage: "",
        ngoTypeHomeImage: "",
        ngoTypeBannerImage: "",
        description: "",
        displayOrder: 0,
        activeStatus: 1,
        metaTitle: "",
        metaKeywords: "",
        metaDescriptions: "",
        metaSchema: "",
    });

    useEffect(() => {
        if (!ngoTypeResponse?.data) return;
        const data = ngoTypeResponse.data;
        const image = data.NGOTypeImage || data.nGOTypeImage || "";
        const homeImage = data.NGOTypeHomeImage || data.ngoTypeHomeImage || "";
        const bannerImage = data.NGOTypeBannerImage || data.ngoTypeBannerImage || "";
        setFormData({
            nGOTypeName: data.NGOTypeName || data.nGOTypeName || "",
            nGOTypeNameURL: data.NGOTypeNameURL || data.nGOTypeNameURL || "",
            nGOTypeImage: image,
            ngoTypeHomeImage: homeImage,
            ngoTypeBannerImage: bannerImage,
            description: data.Description || data.description || "",
            displayOrder: data.DisplayOrder ?? data.displayOrder ?? 0,
            activeStatus: data.ActiveStatus ?? data.activeStatus ?? 0,
            metaTitle: data.MetaTitle || data.metaTitle || "",
            metaKeywords: data.MetaKeywords || data.metaKeywords || "",
            metaDescriptions: data.MetaDescriptions || data.metaDescriptions || "",
            metaSchema: data.MetaSchema || data.metaSchema || "",
        });
        setImagePreviews({
            nGOTypeImage: image ? getImageUrl(image) : null,
            ngoTypeHomeImage: homeImage ? getImageUrl(homeImage) : null,
            ngoTypeBannerImage: bannerImage ? getImageUrl(bannerImage) : null,
        });
    }, [ngoTypeResponse]);

    const handleInput = (field, value) => {
        setFormData(prev => {
            const updated = { ...prev, [field]: value };
            if (field === "nGOTypeName" && !nGOTypeID) {
                updated.nGOTypeNameURL = generateSlug(value);
            }
            return updated;
        });
        setFormErrors(prev => {
            const e = { ...prev };
            if (e[field]) e[field] = "";
            if (field === "nGOTypeName" && !nGOTypeID && e.nGOTypeNameURL) e.nGOTypeNameURL = "";
            return e;
        });
    };

    const handleFileChange = (e, field) => {
        const file = e.target.files[0];
        if (!file) return;
        const ext = file.name.split('.').pop();
        const slug = generateSlug(formData.nGOTypeNameURL) || generateSlug(formData.nGOTypeName) || 'ngo-type';
        const suffix = field === "nGOTypeImage" ? "image" : field === "ngoTypeHomeImage" ? "home" : "banner";
        const newFile = new File([file], `${slug}-${suffix}.${ext}`, { type: file.type });
        setFormData(prev => ({ ...prev, [field]: newFile.name }));
        setSelectedImageFiles(prev => ({ ...prev, [field]: newFile }));
        setImagePreviews(prev => ({ ...prev, [field]: URL.createObjectURL(newFile) }));
        setFormErrors(prev => ({ ...prev, [field]: "" }));
    };

    const validationRules = {
        nGOTypeName: { required: true, requiredMessage: "Please enter Cause Category name." },
        nGOTypeNameURL: { required: true, requiredMessage: "Please enter URL." },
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
            const uploadedImages = {
                nGOTypeImage: formData.nGOTypeImage,
                ngoTypeHomeImage: formData.ngoTypeHomeImage,
                ngoTypeBannerImage: formData.ngoTypeBannerImage,
            };
            const imageUploadFields = Object.keys(selectedImageFiles);
            setIsUploading(imageUploadFields.some(field => selectedImageFiles[field]));
            for (const field of imageUploadFields) {
                const file = selectedImageFiles[field];
                if (!file) continue;
                const uploadData = new FormData();
                uploadData.append('file', file);
                uploadData.append('folder', 'uploads/onlineImages/NGOTypeImages');
                uploadData.append('fileName', file.name);
                try {
                    const res = await fetch('/api/upload', { method: 'POST', body: uploadData });
                    const result = await res.json();
                    if (!result.success) {
                        toast.error(`Failed to upload ${field}: ${result.message}`);
                        setIsUploading(false);
                        setIsProcessing(false);
                        return;
                    }
                    uploadedImages[field] = result.fileName;
                } catch {
                    toast.error(`Error uploading ${field}`);
                    setIsUploading(false);
                    setIsProcessing(false);
                    return;
                }
            }
            setIsUploading(false);

            const userStr = typeof window !== "undefined" ? localStorage.getItem('user') : null;
            const userName = (userStr ? JSON.parse(userStr) : null)?.UserFullName || adminUserName || "Admin Panel";

            if (nGOTypeID) {
                const res = await updateNGOType({
                    nGOTypeID: parseInt(nGOTypeID),
                    nGOTypeName: formData.nGOTypeName,
                    nGOTypeNameURL: formData.nGOTypeNameURL,
                    nGOTypeImage: uploadedImages.nGOTypeImage,
                    ngoTypeHomeImage: uploadedImages.ngoTypeHomeImage,
                    ngoTypeBannerImage: uploadedImages.ngoTypeBannerImage,
                    description: formData.description,
                    displayOrder: parseInt(formData.displayOrder) || 0,
                    activeStatus: parseInt(formData.activeStatus),
                    metaTitle: formData.metaTitle,
                    metaKeywords: formData.metaKeywords,
                    metaDescriptions: formData.metaDescriptions,
                    metaSchema: formData.metaSchema,
                    updatedBy: userName,
                }).unwrap();
                if (res.success) {
                    toast.success(res.message || "Cause Category updated successfully");
                    router.push("/donify-admin/manage-ngo-type");
                } else {
                    toast.error(res.message || "Update failed");
                }
            } else {
                const res = await saveNGOType({
                    nGOTypeName: formData.nGOTypeName,
                    nGOTypeNameURL: formData.nGOTypeNameURL,
                    nGOTypeImage: uploadedImages.nGOTypeImage,
                    ngoTypeHomeImage: uploadedImages.ngoTypeHomeImage,
                    ngoTypeBannerImage: uploadedImages.ngoTypeBannerImage,
                    description: formData.description,
                    displayOrder: parseInt(formData.displayOrder) || 0,
                    activeStatus: parseInt(formData.activeStatus),
                    metaTitle: formData.metaTitle,
                    metaKeywords: formData.metaKeywords,
                    metaDescriptions: formData.metaDescriptions,
                    metaSchema: formData.metaSchema,
                    createdBy: userName,
                }).unwrap();
                if (res.success) {
                    toast.success(res.message || "Cause Category saved successfully");
                    router.push("/donify-admin/manage-ngo-type");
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
            {isGlobalLoading && <Loading show={true} />}
            <main className="add_update container" style={{ padding: "24px" }}>
                <div className="form-box">
                    <h1>{nGOTypeID ? "Update" : "Add"} Cause Category</h1>

                    <div className="form-group-row" style={{ marginBottom: "15px", alignItems: "center" }}>
                        <div className="form-group displayorder">
                            <label> Name*</label>
                            <input
                                type="text"
                                placeholder="e.g. Environmental NGO"
                                value={formData.nGOTypeName}
                                onChange={e => handleInput("nGOTypeName", e.target.value)}
                                className={formErrors.nGOTypeName ? "error-input" : ""}
                            />
                            {formErrors.nGOTypeName && <p className="error">{formErrors.nGOTypeName}</p>}
                        </div>
                        <div className="form-group displayorder">
                            <label>Name URL*</label>
                            <input
                                type="text"
                                value={formData.nGOTypeNameURL}
                                onChange={e => handleInput("nGOTypeNameURL", e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="form-group-row" style={{ marginBottom: "15px" }}>
                        {[
                            { field: "nGOTypeImage", label: "Image", hint: "Image Size 50 X 50" },
                            { field: "ngoTypeHomeImage", label: "Home Image" },
                            { field: "ngoTypeBannerImage", label: "Banner Image" },
                        ].map(({ field, label, hint }) => (
                            <div className="form-group displayorder" key={field}>
                                <label>{label}</label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={e => handleFileChange(e, field)}
                                />
                                {hint && <span className="hint-text">({hint})</span>}
                                {imagePreviews[field] && (
                                    <img
                                        src={imagePreviews[field]}
                                        alt={`${label} preview`}
                                        height={60}
                                        style={{ borderRadius: "4px", display: "block", marginTop: "8px" }}
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="form-group" style={{ marginBottom: "20px", marginTop: "15px" }}>
                        <label>Description</label>
                        <SunEditor
                            value={formData.description}
                            onChange={value => handleInput("description", value)}
                        />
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
                                onChange={e => handleInput(field, e.target.value)}
                            />
                        </div>
                    ))}
                    <div className="form-group-row" style={{ marginBottom: "15px" }}>
                        {nGOTypeID && (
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
                        <div className="form-group-row statusac">
                            <input
                                type="checkbox"
                                id="chkActiveStatus"
                                checked={formData.activeStatus === 1}
                                onChange={e => handleInput("activeStatus", e.target.checked ? 1 : 0)}
                                style={{ width: 'auto', marginBottom: '0' }}
                            />
                            <label htmlFor="chkActiveStatus" style={{ marginBottom: '0' }}>  Status (Active/Inactive)</label>
                        </div>
                    </div>
                    <button className="submit-btn" onClick={handleSubmit} disabled={isGlobalLoading}>
                        {isGlobalLoading ? "Please wait..." : "Submit"}
                    </button>
                    <button
                        type="button"
                        className="back-btn"
                        onClick={() => router.push("/donify-admin/manage-ngo-type")}
                    >
                        Back
                    </button>
                </div>
            </main>
        </>
    );
}