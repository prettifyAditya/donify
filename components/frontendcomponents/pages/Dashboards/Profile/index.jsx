"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
    useUpdateCustomerProfileMutation,
    useUpdateCustomerDPMutation,
} from "@/store/backendSlice/customerAPISlice";
import { updateUser } from "@/store/slices/authSlice";
import toast from "react-hot-toast";
import Image from "next/image";
import { PAN_REGEX } from "@/utils/panVerification";

const formatDateForInput = (dateValue) => {
    if (!dateValue) return "";

    const value = String(dateValue).trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

    if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
        const [day, month, year] = value.split("-");
        return `${year}-${month}-${day}`;
    }

    if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
        const [day, month, year] = value.split("/");
        return `${year}-${month}-${day}`;
    }

    const date = new Date(value);

    if (!isNaN(date.getTime())) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    return "";
};

const DashboardMyProfile = () => {
    const dispatch = useDispatch();
    const { user, isLoggedIn } = useSelector((state) => state.auth);
    const hasSavedPan = Boolean(user?.CustomerPanCardNo?.trim());
    const hasSavedDP = Boolean(user?.CustomerImage?.trim());

    const fileInputRef = useRef(null);

    const [updateProfile, { isLoading: isUpdating }] =
        useUpdateCustomerProfileMutation();
    const [updateCustomerDP, { isLoading: isUpdatingDP }] =
        useUpdateCustomerDPMutation();

    const [userFormErrors, setUserFormErrors] = useState({});
    const [isLoadingLocation, setIsLoadingLocation] = useState(false);
    const [userFormData, setUserFormData] = useState({
        CustomerName: "",
        CustomerEmailID: "",
        CustomerMobileNo: "",
        CustomerPanCardNo: "",
        CustomerFullAddress: "",
        CustomerDOB: "",
        IsAnonymous: 0,
        LocationID: 0,
        LocationPinCode: "",
        StateName: "",
        CityName: "",
    });

    const [selectedDPFile, setSelectedDPFile] = useState(null);
    const [dpPreview, setDpPreview] = useState(null);
    const [isUploadingDP, setIsUploadingDP] = useState(false);
    const [isDeletingDP, setIsDeletingDP] = useState(false);

    const savedDPUrl = hasSavedDP
        ? `/uploads/onlineImages/CustomerImages/${user.CustomerImage}`
        : null;

    useEffect(() => {
        if (!user) return;

        setUserFormData({
            CustomerName: user?.CustomerName || "",
            CustomerEmailID: user?.CustomerEmailID || "",
            CustomerMobileNo: user?.CustomerMobileNo || "",
            CustomerPanCardNo: user?.CustomerPanCardNo || "",
            CustomerFullAddress: user?.CustomerFullAddress || "",
            CustomerDOB: formatDateForInput(user?.CustomerDOB),
            IsAnonymous: user?.IsAnonymous ?? 0,
            LocationID: user?.LocationID ?? 0,
            LocationPinCode: user?.LocationPinCode || "",
            StateName: user?.StateName || "",
            CityName: user?.CityName || "",
        });

        // Don't overwrite a selected (not yet uploaded) preview
        if (!selectedDPFile) {
            setDpPreview(
                user?.CustomerImage
                    ? `/uploads/onlineImages/CustomerImages/${user.CustomerImage}`
                    : null,
            );
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoggedIn, user]);

    const getLocationByPincode = async (pincode) => {
        if (!pincode || pincode.length !== 6) return;

        setIsLoadingLocation(true);

        try {
            const response = await fetch(
                `https://api.donify.in/api/FrontEndHome/GetLocatioPageByPincode/${pincode}`,
                {
                    method: "GET",
                    headers: { "Content-Type": "application/json" },
                },
            );

            if (!response.ok) throw new Error("Unable to fetch location");

            const data = await response.json();

            if (data?.success && data?.location?.length > 0) {
                const location = data.location[0];

                setUserFormData((prev) => ({
                    ...prev,
                    LocationID: location?.LocationID ?? 0,
                    StateName: location?.StateName || "",
                    CityName: location?.CityName || "",
                    LocationPinCode: location?.LocationPinCode || pincode,
                }));

                setUserFormErrors((prev) => ({ ...prev, LocationPinCode: "" }));
            } else {
                setUserFormData((prev) => ({
                    ...prev,
                    LocationID: 0,
                    StateName: "",
                    CityName: "",
                }));

                toast.error("Location not found for this PIN Code.");
            }
        } catch (error) {
            console.error("Pincode API Error:", error);

            setUserFormData((prev) => ({
                ...prev,
                LocationID: 0,
                StateName: "",
                CityName: "",
            }));

            toast.error("Unable to fetch location details.");
        } finally {
            setIsLoadingLocation(false);
        }
    };

    const handleUserFormInput = (field, value) => {
        let newValue = value;

        if (field === "CustomerMobileNo") {
            newValue = value.replace(/\D/g, "").slice(0, 14);
        }

        if (field === "CustomerPanCardNo") {
            newValue = value
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, "")
                .slice(0, 10);
        }

        if (field === "LocationPinCode") {
            newValue = value.replace(/\D/g, "").slice(0, 6);

            if (newValue.length < 6) {
                setUserFormData((prev) => ({
                    ...prev,
                    LocationPinCode: newValue,
                    LocationID: 0,
                    StateName: "",
                    CityName: "",
                }));
                return;
            }

            setUserFormData((prev) => ({ ...prev, LocationPinCode: newValue }));
            getLocationByPincode(newValue);
            return;
        }

        setUserFormData((prev) => ({ ...prev, [field]: newValue }));

        if (field === "CustomerPanCardNo") {
            setUserFormErrors((prev) => ({
                ...prev,
                CustomerPanCardNo:
                    newValue.length === 10 && !PAN_REGEX.test(newValue)
                        ? "Invalid PAN Pattern. Please Enter a valid PAN number (ABCDE1234F)."
                        : "",
            }));
            return;
        }

        if (userFormErrors[field]) {
            setUserFormErrors((prev) => ({ ...prev, [field]: "" }));
        }
    };

    const validate = () => {
        const errors = {};

        if (!userFormData.CustomerName?.trim()) {
            errors.CustomerName = "Name is required";
        }

        if (!userFormData.CustomerEmailID?.trim()) {
            errors.CustomerEmailID = "Email is required";
        } else if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userFormData.CustomerEmailID.trim())
        ) {
            errors.CustomerEmailID = "Please enter a valid email address";
        }

        if (!userFormData.CustomerMobileNo?.trim()) {
            errors.CustomerMobileNo = "Mobile number is required";
        } else {
            const digits = userFormData.CustomerMobileNo.replace(/\D/g, "");

            if (digits.length < 8 || digits.length > 14) {
                errors.CustomerMobileNo = "Mobile number must be 8 to 14 digits";
            }
        }

        if (!userFormData.CustomerFullAddress?.trim()) {
            errors.CustomerFullAddress = "Full Address is required";
        }

        if (
            userFormData.LocationPinCode &&
            userFormData.LocationPinCode.length !== 6
        ) {
            errors.LocationPinCode = "Please enter a valid 6 digit PIN Code";
        }

        const pan = userFormData.CustomerPanCardNo.trim().toUpperCase();
        if (pan && !PAN_REGEX.test(pan)) {
            errors.CustomerPanCardNo =
                "Invalid PAN Pattern. Please Enter a valid PAN number (ABCDE1234F).";
        }

        return errors;
    };

    const handleSubmit = async () => {
        const errors = validate();

        if (Object.keys(errors).length > 0) {
            setUserFormErrors(errors);
            return;
        }

        const isConfirmed = window.confirm(
            "Are you sure you want to update your profile details?",
        );

        if (!isConfirmed) return;

        const customerID = user?.CustomerID || 0;

        if (!customerID) {
            toast.error("Unable to identify customer. Please log in again.");
            return;
        }

        const payload = {
            CustomerID: customerID,
            CustomerName: userFormData.CustomerName,
            CustomerEmailID: userFormData.CustomerEmailID,
            CustomerMobileNo: userFormData.CustomerMobileNo,
            CustomerPanCardNo: userFormData.CustomerPanCardNo || "",
            CustomerFullAddress: userFormData.CustomerFullAddress || "",
            IsAnonymous: userFormData.IsAnonymous ?? 0,
            LocationID: userFormData.LocationID ?? 0,
            CustomerDOB: userFormData.CustomerDOB ?? "",
        };

        try {
            const res = await updateProfile(payload).unwrap();

            if (res?.success) {
                dispatch(
                    updateUser({
                        CustomerName: userFormData.CustomerName,
                        CustomerEmailID: userFormData.CustomerEmailID,
                        CustomerMobileNo: userFormData.CustomerMobileNo,
                        CustomerPanCardNo: userFormData.CustomerPanCardNo,
                        CustomerFullAddress: userFormData.CustomerFullAddress,
                        CustomerDOB: userFormData.CustomerDOB,
                        IsAnonymous: userFormData.IsAnonymous,
                        LocationID: userFormData.LocationID,
                        LocationPinCode: userFormData.LocationPinCode,
                        StateName: userFormData.StateName,
                        CityName: userFormData.CityName,
                    }),
                );

                toast.success(res?.message || "Profile updated successfully");
            } else {
                toast.error(res?.message || res?.Message || "Update failed");
            }
        } catch (err) {
            console.error("Update Profile Error:", err);

            toast.error(
                err?.data?.message ||
                err?.data?.Message ||
                err?.message ||
                "Something went wrong while updating profile",
            );
        }
    };

    const resetFileInput = () => {
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleDPFileChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const ext = file.name.split(".").pop();
        const customerID = user?.CustomerID || 0;

        const newFile = new File([file], `customer-${customerID}-dp.${ext}`, {
            type: file.type,
        });

        if (dpPreview && dpPreview.startsWith("blob:")) {
            URL.revokeObjectURL(dpPreview);
        }

        setSelectedDPFile(newFile);
        setDpPreview(URL.createObjectURL(newFile));
    };

    // Discard a newly selected (not yet uploaded) image
    const handleCancelSelection = () => {
        if (dpPreview && dpPreview.startsWith("blob:")) {
            URL.revokeObjectURL(dpPreview);
        }
        setSelectedDPFile(null);
        setDpPreview(savedDPUrl);
        resetFileInput();
    };

    const handleDPUpload = async () => {
        if (!selectedDPFile) {
            toast.error("Please choose an image first.");
            return;
        }

        const customerID = user?.CustomerID || 0;

        if (!customerID) {
            toast.error("Unable to identify customer. Please log in again.");
            return;
        }

        setIsUploadingDP(true);

        try {
            const uploadData = new FormData();
            uploadData.append("file", selectedDPFile);
            uploadData.append("folder", "uploads/onlineImages/CustomerImages");
            uploadData.append("fileName", selectedDPFile.name);

            const res = await fetch("/api/upload", {
                method: "POST",
                body: uploadData,
            });

            const result = await res.json();

            if (!result.success) {
                toast.error("Image upload failed");
                return;
            }

            const dpRes = await updateCustomerDP({
                customerID,
                customerImage: result.fileName,
                updatedBy: userFormData.CustomerName || "Customer",
            }).unwrap();

            if (dpRes?.success) {
                // Updates Redux so the image reflects everywhere
                dispatch(updateUser({ CustomerImage: result.fileName }));
                toast.success(dpRes.message || "Profile picture updated successfully");
                setSelectedDPFile(null);
                resetFileInput();
                setDpPreview(`/uploads/onlineImages/CustomerImages/${result.fileName}`);
            } else {
                toast.error(dpRes?.message || "Failed to update profile picture");
            }
        } catch (err) {
            console.error("Profile Image Error:", err);

            toast.error(
                err?.data?.message || err?.message || "Error uploading profile picture",
            );
        } finally {
            setIsUploadingDP(false);
        }
    };

    // Delete saved profile image -> same updateCustomerDP API, customerImage: ""
    const handleDPDelete = async () => {
        const customerID = user?.CustomerID || 0;

        if (!customerID) {
            toast.error("Unable to identify customer. Please log in again.");
            return;
        }

        const isConfirmed = window.confirm(
            "Are you sure you want to delete your profile image?",
        );

        if (!isConfirmed) return;

        setIsDeletingDP(true);

        try {
            const dpRes = await updateCustomerDP({
                customerID,
                customerImage: "",
                updatedBy: userFormData.CustomerName || "Customer",
            }).unwrap();

            if (dpRes?.success) {
                // Updates Redux so the removal reflects everywhere
                dispatch(updateUser({ CustomerImage: "" }));
                setSelectedDPFile(null);
                setDpPreview(null);
                resetFileInput();
                toast.success(dpRes.message || "Profile picture deleted successfully");
            } else {
                toast.error(dpRes?.message || "Failed to delete profile picture");
            }
        } catch (err) {
            console.error("Delete Profile Image Error:", err);

            toast.error(
                err?.data?.message || err?.message || "Error deleting profile picture",
            );
        } finally {
            setIsDeletingDP(false);
        }
    };

    useEffect(() => {
        const inputBoxes = document.querySelectorAll(".form-control");

        const handleFocus = function () {
            this.closest(".form-group")?.classList.add("active");
            this.classList.add("valid");
        };

        const handleBlur = function () {
            if (!this.value.trim()) {
                this.closest(".form-group")?.classList.remove("active");
                this.classList.remove("valid");
            }
        };

        inputBoxes.forEach((inputBox) => {
            inputBox.addEventListener("focus", handleFocus);
            inputBox.addEventListener("blur", handleBlur);
        });

        return () => {
            inputBoxes.forEach((inputBox) => {
                inputBox.removeEventListener("focus", handleFocus);
                inputBox.removeEventListener("blur", handleBlur);
            });
        };
    }, []);

    const isDPBusy = isUploadingDP || isUpdatingDP || isDeletingDP;

    return (
        <div
            className="container-fluid profile-container"
            style={{ paddingBottom: "20px" }}
        >
            <div
                className="my-profile profile-card"
                style={{ height: "auto", minHeight: "0", marginBottom: "20px" }}
            >
                <h2 className="sec_title">My Profile</h2>

                <div
                    className="group"
                    style={{ height: "auto", minHeight: "0", marginBottom: "0" }}
                >
                    <div className="body" style={{ height: "auto", minHeight: "0" }}>
                        <form className="form form-grid label-p-0" style={{ height: "auto", minHeight: "0", marginBottom: "0" }} >
                            <div className={`form-group ${userFormData.CustomerName ? "label-up" : ""}`} >
                                <input
                                    type="text"
                                    name="CustomerName"
                                    className="form-control"
                                    id="CustomerName"
                                    value={userFormData.CustomerName}
                                    onChange={(e) =>
                                        handleUserFormInput("CustomerName", e.target.value)
                                    }
                                />
                                <label htmlFor="CustomerName">
                                    Full Name
                                    <span className="c-primary">*</span>
                                </label>
                                {userFormErrors.CustomerName && (
                                    <span className="error-message">
                                        {userFormErrors.CustomerName}
                                    </span>
                                )}
                            </div>

                            <div className="form-group phone-wrap">
                                <div className="country-code">
                                    <Image
                                        src="/assets/images/indian-flag.png"
                                        alt="India"
                                        width={350}
                                        height={332}
                                    />
                                    <span>+91</span>
                                </div>
                                <input
                                    type="tel"
                                    name="CustomerMobileNo"
                                    className="form-control"
                                    id="CustomerMobileNo"
                                    value={userFormData.CustomerMobileNo}
                                    onChange={(e) =>
                                        handleUserFormInput("CustomerMobileNo", e.target.value)
                                    }
                                    disabled
                                />
                                <label htmlFor="CustomerMobileNo">
                                    Phone No.
                                    <span className="c-primary">*</span>
                                </label>
                                {userFormErrors.CustomerMobileNo && (
                                    <span className="error-message">
                                        {userFormErrors.CustomerMobileNo}
                                    </span>
                                )}
                            </div>

                            <div className="form-group">
                                <input
                                    type="email"
                                    name="CustomerEmailID"
                                    className="form-control"
                                    id="CustomerEmailID"
                                    value={userFormData.CustomerEmailID}
                                    disabled
                                    onChange={(e) =>
                                        handleUserFormInput("CustomerEmailID", e.target.value)
                                    }
                                />
                                <label htmlFor="CustomerEmailID">
                                    Email ID
                                    <span className="c-primary">*</span>
                                </label>
                                {userFormErrors.CustomerEmailID && (
                                    <span className="error-message">
                                        {userFormErrors.CustomerEmailID}
                                    </span>
                                )}
                            </div>

                            <div className={`form-group ${userFormData.CustomerPanCardNo ? "label-up" : ""}`}>
                                <input
                                    type="text"
                                    name="CustomerPanCardNo"
                                    className="form-control"
                                    id="CustomerPanCardNo"
                                    maxLength={10}
                                    value={userFormData.CustomerPanCardNo}
                                    onChange={(e) =>
                                        handleUserFormInput("CustomerPanCardNo", e.target.value)
                                    }
                                />
                                <label htmlFor="CustomerPanCardNo">PAN Number</label>
                                {userFormErrors.CustomerPanCardNo && (
                                    <span className="error-message">
                                        {userFormErrors.CustomerPanCardNo}
                                    </span>
                                )}
                            </div>

                            <div className="form-group label-up">
                                <input
                                    type="date"
                                    name="CustomerDOB"
                                    className="form-control"
                                    id="CustomerDOB"
                                    value={userFormData.CustomerDOB}
                                    max={new Date().toISOString().split("T")[0]}
                                    onChange={(e) =>
                                        handleUserFormInput("CustomerDOB", e.target.value)
                                    }
                                />
                                <label htmlFor="CustomerDOB">Date of Birth</label>
                            </div>

                            <div className={`form-group ${userFormData.LocationPinCode ? "label-up" : ""}`}>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    name="LocationPinCode"
                                    className="form-control"
                                    id="LocationPinCode"
                                    value={userFormData.LocationPinCode}
                                    maxLength={6}
                                    onChange={(e) =>
                                        handleUserFormInput("LocationPinCode", e.target.value)
                                    }
                                />
                                <label htmlFor="LocationPinCode">PIN Code</label>
                                {isLoadingLocation && (
                                    <small style={{ display: "block", marginTop: "4px" }}>
                                        Getting location...
                                    </small>
                                )}
                                {userFormErrors.LocationPinCode && (
                                    <span className="error-message">
                                        {userFormErrors.LocationPinCode}
                                    </span>
                                )}
                            </div>

                            <div className={`form-group cursor-no-drop ${userFormData.StateName ? "label-up" : ""}`}>
                                <input
                                    type="text"
                                    name="StateName"
                                    className="form-control"
                                    id="StateName"
                                    value={userFormData.StateName}
                                    readOnly
                                />
                                <label htmlFor="StateName">State</label>
                            </div>

                            <div className={`form-group cursor-no-drop ${userFormData.CityName ? "label-up" : ""}`}>
                                <input
                                    type="text"
                                    name="CityName"
                                    className="form-control"
                                    id="CityName"
                                    value={userFormData.CityName}
                                    readOnly
                                />
                                <label htmlFor="CityName">City</label>
                            </div>

                            <div className="form-group full text-area-feild">
                                <textarea
                                    name="CustomerFullAddress"
                                    id="CustomerFullAddress"
                                    className="form-control"
                                    value={userFormData.CustomerFullAddress}
                                    onChange={(e) =>
                                        handleUserFormInput("CustomerFullAddress", e.target.value)
                                    }
                                />
                                <label htmlFor="CustomerFullAddress">
                                    Full Address
                                    <span className="c-primary">*</span>
                                </label>
                                {userFormErrors.CustomerFullAddress && (
                                    <span className="error-message">
                                        {userFormErrors.CustomerFullAddress}
                                    </span>
                                )}
                            </div>

                            <div
                                className="dp-upload-wrap full"
                                style={{ marginBottom: "15px" }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        gap: "15px",
                                        alignItems: "center",
                                        flexWrap: "wrap",
                                    }}
                                >
                                    {dpPreview && (
                                        <img
                                            src={dpPreview}
                                            alt="Profile"
                                            width={70}
                                            height={70}
                                            style={{
                                                borderRadius: "50%",
                                                objectFit: "cover",
                                                border: "1px solid #ddd",
                                            }}
                                        />
                                    )}

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleDPFileChange}
                                        disabled={isDPBusy}
                                    />

                                    <button
                                        type="button"
                                        className="btn primary-border"
                                        style={{ width: "fit-content" }}
                                        onClick={handleDPUpload}
                                        disabled={isDPBusy || !selectedDPFile}
                                    >
                                        {isUploadingDP || isUpdatingDP
                                            ? "Uploading..."
                                            : "Update Photo"}
                                    </button>

                                    {/* Cancel only when a new file is selected but not uploaded */}
                                    {/* {selectedDPFile && (
                    <button
                      type="button"
                      className="btn primary-border"
                      style={{ width: "fit-content" }}
                      onClick={handleCancelSelection}
                      disabled={isDPBusy}
                    >
                      Cancel Selection
                    </button>
                  )} */}

                                    {/* Delete only when a saved profile image exists */}
                                    {hasSavedDP && !selectedDPFile && (
                                        <button
                                            type="button"
                                            className="btn btn-remove radius-border "
                                            onClick={handleDPDelete}
                                            disabled={isDPBusy}
                                        >
                                            {isDeletingDP ? "Deleting..." : "Delete Photo"}
                                        </button>
                                    )}
                                </div>
                            </div>

                            <input
                                type="hidden"
                                name="IsAnonymous"
                                value={userFormData.IsAnonymous}
                            />

                            <input
                                type="hidden"
                                name="LocationID"
                                value={userFormData.LocationID}
                            />

                            <button
                                className="btn secondary-btn"
                                style={{ width: "fit-content" }}
                                type="button"
                                onClick={handleSubmit}
                                disabled={isUpdating || isLoadingLocation}
                            >
                                {isUpdating ? "Updating..." : "Update Profile"}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardMyProfile;