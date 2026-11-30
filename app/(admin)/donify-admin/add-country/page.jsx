'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import { useCheckLoginQuery } from "../../../../store/backendSlice/authAPISlice";
import {
  useGetCountryByIdQuery,
  useSaveCountryMutation,
  useUpdateCountryMutation
} from "@/store/backendSlice/countryAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import { validateFields } from "@/utils/validateFields";

export default function AddUpdCountry() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const CountryID = searchParams.get("ID");

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined,  {
    refetchOnMountOrArgChange: true,
    pollingInterval: 180000, // 3 minutes
    skipPollingIfUnfocused: true,
  });

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const { data: countryResponse, isSuccess, isLoading: isFetching } = useGetCountryByIdQuery(CountryID, {
    skip: !CountryID,
    refetchOnMountOrArgChange: true,
  });

  const [saveCountry, { isLoading: isSaving }] = useSaveCountryMutation();
  const [updateCountry, { isLoading: isUpdating }] = useUpdateCountryMutation();

  const [formData, setFormData] = useState({
    countryName: "",
    countryNameUrl: "",
    activeStatus: 1,
  });

  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading) {
      const requiredPermission = CountryID ? pagePermission.CanWrite : pagePermission.CanAdd;
      if (requiredPermission !== 1) {
        toast.error(`You do not have permission to ${CountryID ? "edit" : "add"} country`);
        router.push("/donify-admin/manage-country");
      }
    }
  }, [isPermissionsReady, pagePermission, CountryID, router]);

  useEffect(() => {
    if (isSuccess && countryResponse?.data) {
      const d = Array.isArray(countryResponse.data) ? countryResponse.data[0] : countryResponse.data;
      setFormData({
        countryName: d.CountryName || "",
        countryNameUrl: d.CountryNameUrl || "",
        activeStatus: d.ActiveStatus ?? 1,
      });
    }
  }, [isSuccess, countryResponse]);

  const handleInput = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const generateCode = (text) =>
    text.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);

  const validationRules = {
    countryName: { required: true, requiredMessage: "Please enter country name." },
    countryNameUrl: { required: true, requiredMessage: "Please enter country code." },
  };

  const handleSubmit = async () => {
    const errors = validateFields(formData, validationRules);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    try {
      if (CountryID) {
        const res = await updateCountry({
          countryID: parseInt(CountryID),
          countryName: formData.countryName,
          countryNameUrl: formData.countryNameUrl,
          activeStatus: formData.activeStatus,
          updatedBy: "Admin",
        }).unwrap();
        if (res.success) {
          toast.success(res.message || "Updated");
          router.push("/donify-admin/manage-country");
        } else {
          toast.error(res.message || "Failed");
        }
      } else {
        const res = await saveCountry({
          countryName: formData.countryName,
          countryNameUrl: formData.countryNameUrl,
          activeStatus: formData.activeStatus,
          createdBy: "Admin",
        }).unwrap();
        if (res.success) {
          toast.success(res.message || "Saved");
          router.push("/donify-admin/manage-country");
        } else {
          toast.error(res.message || "Failed");
        }
      }
    } catch (e) {
      toast.error(e?.data?.message || "Something went wrong");
    }
  };

  if (isFetching) return <div className="container p-5">Loading...</div>;

  return (
    <main className="add_update container">
      <div className="form-box">
        <h1>{CountryID ? "Update" : "Add"} Country</h1>
        <div className="form-group-row">
          <div className="form-group displayorder">
            <label>Country Name*</label>
            <input
              type="text"
              placeholder="e.g. India"
              value={formData.countryName}
              onChange={(e) => {
                handleInput("countryName", e.target.value);
                if (!CountryID) handleInput("countryNameUrl", generateCode(e.target.value));
              }}
            />
            {formErrors.countryName && <p className="error">{formErrors.countryName}</p>}
          </div>
          <div className="form-group displayorder">
            <label>Country Code*</label>
            <input
              type="text"
              placeholder="e.g. IN"
              value={formData.countryNameUrl}
              onChange={(e) => handleInput("countryNameUrl", e.target.value.toUpperCase())}
            />
            {formErrors.countryNameUrl && <p className="error">{formErrors.countryNameUrl}</p>}
          </div>
          <div className="form-group-row statusac">
            <input
              type="checkbox"
              id="chkActiveStatus"
              checked={formData.activeStatus === 1}
              onChange={(e) => handleInput("activeStatus", e.target.checked ? 1 : 0)}
            />
            <label htmlFor="chkActiveStatus">Status (Active/Inactive)</label>
          </div>
        </div>
        <button
          className="submit-btn"
          onClick={handleSubmit}
          disabled={isSaving || isUpdating}
        >
          {isSaving || isUpdating ? "Saving..." : "Submit"}
        </button>
        <Link href="/donify-admin/manage-country" className="back-btn">Back</Link>
      </div>
    </main>
  );
}
