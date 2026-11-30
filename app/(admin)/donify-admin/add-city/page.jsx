'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import { useCheckLoginQuery } from "../../../../store/backendSlice/authAPISlice";
import {
  useGetCityByIdQuery,
  useSaveCityMutation,
  useUpdateCityMutation
} from "@/store/backendSlice/cityAPISlice";
import { useGetAllCountryForDropdownQuery } from "@/store/backendSlice/countryAPISlice";
import { useGetAllStateForDropdownQuery } from "@/store/backendSlice/stateAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import { validateFields } from "@/utils/validateFields";

export default function AddUpdCity() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const CityID = searchParams.get("ID");

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(undefined,  {
    refetchOnMountOrArgChange: true,
    pollingInterval: 180000, // 3 minutes
    skipPollingIfUnfocused: true,
  });

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady = isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  const { data: cityResponse, isSuccess, isLoading: isFetching } = useGetCityByIdQuery(CityID, {
    skip: !CityID,
    refetchOnMountOrArgChange: true,
  });

  const { data: countryDD } = useGetAllCountryForDropdownQuery();
  const [saveCity, { isLoading: isSaving }] = useSaveCityMutation();
  const [updateCity, { isLoading: isUpdating }] = useUpdateCityMutation();

  const [formData, setFormData] = useState({
    countryID: "",
    stateID: "",
    cityName: "",
    cityNameUrl: "",
    activeStatus: 1,
  });

  const [formErrors, setFormErrors] = useState({});

  const { data: stateDD } = useGetAllStateForDropdownQuery(formData.countryID, {
    skip: !formData.countryID,
  });

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn) router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading) {
      const requiredPermission = CityID ? pagePermission.CanWrite : pagePermission.CanAdd;
      if (requiredPermission !== 1) {
        toast.error(`You do not have permission to ${CityID ? "edit" : "add"} city`);
        router.push("/donify-admin/manage-city");
      }
    }
  }, [isPermissionsReady, pagePermission, CityID, router]);

  useEffect(() => {
    if (isSuccess && cityResponse?.data) {
      const d = Array.isArray(cityResponse.data) ? cityResponse.data[0] : cityResponse.data;
      setFormData({
        countryID: d.CountryID || "",
        stateID: d.StateID || "",
        cityName: d.CityName || "",
        cityNameUrl: d.CityNameUrl || "",
        activeStatus: d.ActiveStatus ?? 1,
      });
    }
  }, [isSuccess, cityResponse]);

  const handleInput = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const generateSlug = (text) =>
    text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");

  const validationRules = {
    countryID: { required: true, requiredMessage: "Please select a country." },
    stateID: { required: true, requiredMessage: "Please select a state." },
    cityName: { required: true, requiredMessage: "Please enter city name." },
  };

  const handleSubmit = async () => {
    const errors = validateFields(formData, validationRules);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    try {
      if (CityID) {
        const res = await updateCity({
          cityID: parseInt(CityID),
          countryID: parseInt(formData.countryID),
          stateID: parseInt(formData.stateID),
          cityName: formData.cityName,
          cityNameUrl: formData.cityNameUrl,
          activeStatus: formData.activeStatus,
          updatedBy: "Admin",
        }).unwrap();
        if (res.success) {
          toast.success(res.message || "Updated");
          router.push("/donify-admin/manage-city");
        } else {
          toast.error(res.message || "Failed");
        }
      } else {
        const res = await saveCity({
          countryID: parseInt(formData.countryID),
          stateID: parseInt(formData.stateID),
          cityName: formData.cityName,
          cityNameUrl: formData.cityNameUrl,
          activeStatus: formData.activeStatus,
          createdBy: "Admin",
        }).unwrap();
        if (res.success) {
          toast.success(res.message || "Saved");
          router.push("/donify-admin/manage-city");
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
        <h1>{CityID ? "Update" : "Add"} City</h1>
        <div className="form-group-row">
          <div className="form-group displayorder">
            <label>Country*</label>
            <select
              value={formData.countryID}
              onChange={(e) => {
                handleInput("countryID", e.target.value);
                handleInput("stateID", "");
              }}
            >
              <option value="">Select Country</option>
              {(countryDD?.data || []).map((c) => (
                <option key={c.CountryID} value={c.CountryID}>{c.CountryName}</option>
              ))}
            </select>
            {formErrors.countryID && <p className="error">{formErrors.countryID}</p>}
          </div>
          <div className="form-group displayorder">
            <label>State*</label>
            <select
              value={formData.stateID}
              onChange={(e) => handleInput("stateID", e.target.value)}
              disabled={!formData.countryID}
            >
              <option value="">Select State</option>
              {(stateDD?.data || []).map((s) => (
                <option key={s.StateID} value={s.StateID}>{s.StateName}</option>
              ))}
            </select>
            {formErrors.stateID && <p className="error">{formErrors.stateID}</p>}
          </div>
          <div className="form-group displayorder">
            <label>City Name*</label>
            <input
              type="text"
              placeholder="e.g. Jaipur"
              value={formData.cityName}
              onChange={(e) => {
                handleInput("cityName", e.target.value);
                if (!CityID) handleInput("cityNameUrl", generateSlug(e.target.value));
              }}
            />
            {formErrors.cityName && <p className="error">{formErrors.cityName}</p>}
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
          <div className="form-group" style={{ opacity: "0", pointerEvents: "none" }}>
            <label>URL</label>
            <input
              type="text"
              value={formData.cityNameUrl}
              onChange={(e) => handleInput("cityNameUrl", e.target.value)}
            />
          </div>
        </div>
        <button
          className="submit-btn"
          onClick={handleSubmit}
          disabled={isSaving || isUpdating}
        >
          {isSaving || isUpdating ? "Saving..." : "Submit"}
        </button>
        <Link href="/donify-admin/manage-city" className="back-btn">Back</Link>
      </div>
    </main>
  );
}