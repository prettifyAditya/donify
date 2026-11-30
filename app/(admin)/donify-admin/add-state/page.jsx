'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import { useCheckLoginQuery } from "../../../../store/backendSlice/authAPISlice";
import {
  useGetStateByIdQuery,
  useSaveStateMutation,
  useUpdateStateMutation
} from "@/store/backendSlice/stateAPISlice";
import { useGetAllCountryForDropdownQuery } from "@/store/backendSlice/countryAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import { validateFields } from "@/utils/validateFields";

export default function AddUpdState() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const StateID = searchParams.get("ID");

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined, {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000, // 3 minutes
      skipPollingIfUnfocused: true,
    },);

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const { data: stateResponse, isSuccess, isLoading: isFetching } = useGetStateByIdQuery(StateID, {
    skip: !StateID,
    refetchOnMountOrArgChange: true,
  });

  const { data: countryDD } = useGetAllCountryForDropdownQuery();
  const [saveState, { isLoading: isSaving }] = useSaveStateMutation();
  const [updateState, { isLoading: isUpdating }] = useUpdateStateMutation();

  const [formData, setFormData] = useState({
    countryID: "",
    stateName: "",
    stateNameUrl: "",
    activeStatus: 1,
  });

  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading) {
      const requiredPermission = StateID ? pagePermission.CanWrite : pagePermission.CanAdd;
      if (requiredPermission !== 1) {
        toast.error(`You do not have permission to ${StateID ? "edit" : "add"} state`);
        router.push("/donify-admin/manage-state");
      }
    }
  }, [isPermissionsReady, pagePermission, StateID, router]);

  useEffect(() => {
    if (isSuccess && stateResponse?.data) {
      const d = Array.isArray(stateResponse.data) ? stateResponse.data[0] : stateResponse.data;
      setFormData({
        countryID: d.CountryID || "",
        stateName: d.StateName || "",
        stateNameUrl: d.StateNameUrl || "",
        activeStatus: d.ActiveStatus ?? 1,
      });
    }
  }, [isSuccess, stateResponse]);

  const handleInput = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const generateCode = (text) =>
    text.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);

  const validationRules = {
    countryID: { required: true, requiredMessage: "Please select a country." },
    stateName: { required: true, requiredMessage: "Please enter state name." },
    stateNameUrl: { required: true, requiredMessage: "Please enter state code." },
  };

  const handleSubmit = async () => {
    const errors = validateFields(formData, validationRules);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    try {
      if (StateID) {
        const res = await updateState({
          stateID: parseInt(StateID),
          countryID: parseInt(formData.countryID),
          stateName: formData.stateName,
          stateNameUrl: formData.stateNameUrl,
          activeStatus: formData.activeStatus,
          updatedBy: "Admin",
        }).unwrap();
        if (res.success) {
          toast.success(res.message || "Updated");
          router.push("/donify-admin/manage-state");
        } else {
          toast.error(res.message || "Failed");
        }
      } else {
        const res = await saveState({
          countryID: parseInt(formData.countryID),
          stateName: formData.stateName,
          stateNameUrl: formData.stateNameUrl,
          activeStatus: formData.activeStatus,
          createdBy: "Admin",
        }).unwrap();
        if (res.success) {
          toast.success(res.message || "Saved");
          router.push("/donify-admin/manage-state");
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
        <h1>{StateID ? "Update" : "Add"} State</h1>
        <div className="form-group-row">
          <div className="form-group displayorder">
            <label>Country*</label>
            <select
              value={formData.countryID}
              onChange={(e) => handleInput("countryID", e.target.value)}
            >
              <option value="">Select Country</option>
              {(countryDD?.data || []).map((c) => (
                <option key={c.CountryID} value={c.CountryID}>{c.CountryName}</option>
              ))}
            </select>
            {formErrors.countryID && <p className="error">{formErrors.countryID}</p>}
          </div>
          <div className="form-group displayorder">
            <label>State Name*</label>
            <input
              type="text"
              placeholder="e.g. Rajasthan"
              value={formData.stateName}
              onChange={(e) => {
                handleInput("stateName", e.target.value);
                if (!StateID) handleInput("stateNameUrl", generateCode(e.target.value));
              }}
            />
            {formErrors.stateName && <p className="error">{formErrors.stateName}</p>}
          </div>
          <div className="form-group displayorder">
            <label>State Code*</label>
            <input
              type="text"
              placeholder="e.g. RJ"
              value={formData.stateNameUrl}
              onChange={(e) => handleInput("stateNameUrl", e.target.value.toUpperCase())}
            />
            {formErrors.stateNameUrl && <p className="error">{formErrors.stateNameUrl}</p>}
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
        <Link href="/donify-admin/manage-state" className="back-btn">Back</Link>
      </div>
    </main>
  );
}
