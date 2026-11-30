'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import { useCheckLoginQuery } from "../../../../store/backendSlice/authAPISlice";
import {
  useGetStaticByIdQuery,
  useSaveStaticMutation,
  useUpdateStaticMutation
} from "@/store/backendSlice/staticAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";

export default function AddUpdStatic() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const StaticID = searchParams.get("ID");

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000, // 3 minutes
      skipPollingIfUnfocused: true,
    },);

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const { data: staticResponse, isSuccess, isLoading: isFetching } = useGetStaticByIdQuery(StaticID, {
    skip: !StaticID,
    refetchOnMountOrArgChange: true
  });

  const [saveStatic, { isLoading: isSaving }] = useSaveStaticMutation();
  const [updateStatic, { isLoading: isUpdating }] = useUpdateStaticMutation();

  const [formData, setFormData] = useState({
    StaticName: "",
    MetaTitle: "",
    MetaKeywords: "",
    MetaDescriptions: "",
    MetaSchema: "",
  });

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) {
      router.push("/donify-admin/login");
    }
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading) {
      if (StaticID ? pagePermission.CanWrite !== 1 : pagePermission.CanAdd !== 1) {
        toast.error(`You do not have permission to ${StaticID ? "update" : "add"} records.`);
        router.push("/donify-admin/dashboard");
      }
    }
  }, [isPermissionsReady, pagePermission, StaticID, router]);

  useEffect(() => {
    if (isSuccess && staticResponse?.data) {
      const data = Array.isArray(staticResponse.data) ? staticResponse.data[0] : staticResponse.data;
      setFormData({
        StaticName: data.StaticName || "",
        MetaTitle: data.MetaTitle || "",
        MetaKeywords: data.MetaKeywords || "",
        MetaDescriptions: data.MetaDescriptions || "",
        MetaSchema: data.MetaSchema || "",
      });
    }
  }, [isSuccess, staticResponse]);

  const handleInput = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!formData.StaticName.trim()) return toast.error("Please enter static title.");

    try {
      if (StaticID) {
        const payload = {
          staticID: parseInt(StaticID),
          staticName: formData.StaticName,
          metaTitle: formData.MetaTitle,
          metaKeywords: formData.MetaKeywords,
          metaDescriptions: formData.MetaDescriptions,
          metaSchema: formData.MetaSchema,
          updatedBy: "Admin",
        };
        const res = await updateStatic(payload).unwrap();
        if (res.success) {
          toast.success(res.message || "Static updated successfully");
          router.push("/donify-admin/manage-statics");
        } else {
          toast.error(res.message || "Update failed");
        }
      } else {
        const payload = {
          staticName: formData.StaticName,
          metaTitle: formData.MetaTitle,
          metaKeywords: formData.MetaKeywords,
          metaDescriptions: formData.MetaDescriptions,
          metaSchema: formData.MetaSchema,
          createdBy: "Admin",
        };
        const res = await saveStatic(payload).unwrap();
        if (res.success) {
          toast.success(res.message || "Static saved successfully");
          router.push("/donify-admin/manage-statics");
        } else {
          toast.error(res.message || "Save failed");
        }
      }
    } catch (error) {
      toast.error(error?.data?.message || "Something went wrong");
    }
  };

  if (isFetching) return <div className="container p-5">Loading...</div>;

  return (
    <main className="add_update container" style={{ padding: "24px" }}>
      <div className="form-box">
        <h1>Add/Update Static Data</h1>
        <div className="form-group-row">
          <div className="form-group displayorder">
            <label>Title*</label>
            <input
              type="text"
              name="StaticName"
              placeholder="About Company"
              value={formData.StaticName}
              onChange={(e) => {
                const val = e.target.value;
                handleInput("StaticName", val);
                if (!StaticID) {
                  handleInput("MetaTitle", val ? `${val} | Donify` : "");
                }
              }}
              readOnly
              disabled
            />
          </div>
        </div>
        <h2 style={{ marginTop: "25px" }}>Only for SEO Purpose</h2><hr />
        {[
          { field: "MetaTitle", label: "Meta Title" },
          { field: "MetaKeywords", label: "Meta Keywords" },
          { field: "MetaDescriptions", label: "Meta Descriptions" },
          { field: "MetaSchema", label: "Meta Schema" },
        ].map(({ field, label }) => (
          <div className="form-group" key={field}>
            <label className="block-label">{label}</label>
            <input type="text" placeholder={label} value={formData[field]} onChange={e => handleInput(field, e.target.value)} />
          </div>
        ))}
        <button
          className="submit-btn"
          onClick={handleSubmit}
          disabled={isSaving || isUpdating}
        >
          {isSaving || isUpdating ? "Saving..." : "Submit"}
        </button>
        <Link href="/donify-admin/manage-statics" className="back-btn">Back</Link>
      </div>
    </main>
  );
}
