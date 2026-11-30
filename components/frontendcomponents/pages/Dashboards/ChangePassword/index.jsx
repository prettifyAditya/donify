"use client";

import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { useUpdatePasswordMutation } from "@/store/backendSlice/authAPISlice";

export default function DashboardChangePassword() {
  const user = useSelector((state) => state.auth?.user);
  const [changePassword, { isLoading }] = useUpdatePasswordMutation();
  const [formData, setFormData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});

  const customerID = user?.CustomerID || user?.customerID || 0;
  const updatedBy = user?.CustomerName || user?.customerName || "Customer";

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const handleSubmit = async (event) => {
    if (event) event.preventDefault();
    const nextErrors = {};

    if (!customerID) {
      nextErrors.customerID =
        "Unable to identify the logged-in user. Please sign in again.";
    }
    if (!formData.oldPassword) {
      nextErrors.oldPassword = "Enter your current password.";
    }
    if (!formData.newPassword) {
      nextErrors.newPassword = "Enter a new password.";
    } else if (formData.newPassword === formData.oldPassword) {
      nextErrors.newPassword =
        "Your new password must differ from your current password.";
    }
    if (!formData.confirmPassword) {
      nextErrors.confirmPassword = "Confirm your new password.";
    } else if (formData.newPassword !== formData.confirmPassword) {
      nextErrors.confirmPassword =
        "The new password and confirmation do not match.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (!window.confirm("Are you sure you want to change your password?"))
      return;

    try {
      const response = await changePassword({
        customerID,
        customerPassword: formData.newPassword,
        updatedBy,
      }).unwrap();

      if (response?.success === false || response?.status === false) {
        toast.error(response?.message || "Password change failed.");
        return;
      }

      toast.success(response?.message || "Password changed successfully.");
      setFormData({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      toast.error(
        error?.data?.message ||
        error?.data?.title ||
        error?.error ||
        error?.message ||
        "Unable to change password. Please try again.",
      );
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

  return (
    <div
      className="container-fluid profile-container"
      style={{ paddingBottom: "20px" }}
    >
      <div
        className="my-profile profile-card"
        style={{ height: "auto", minHeight: "0", marginBottom: "20px" }}
      >
        <h2 className="sec_title">Change Password</h2>

        <div
          className="group"
          style={{ height: "auto", minHeight: "0", marginBottom: "0" }}
        >
          <div className="body" style={{ height: "auto", minHeight: "0" }}>
            <form
              className="form form-grid label-p-0"
              style={{ height: "auto", minHeight: "0", marginBottom: "0" }}
            >
              <div
                className={`form-group ${
                  formData.oldPassword ? "label-up" : ""
                }`}
              >
                <input
                  type="password"
                  name="oldPassword"
                  className="form-control"
                  id="oldPassword"
                  value={formData.oldPassword}
                  onChange={handleChange}
                  autoComplete="current-password"
                />
                <label htmlFor="oldPassword">
                  Current Password
                  <span className="c-primary">*</span>
                </label>
                {errors.oldPassword && (
                  <span className="error-message">{errors.oldPassword}</span>
                )}
              </div>

              <div
                className={`form-group ${
                  formData.newPassword ? "label-up" : ""
                }`}
              >
                <input
                  type="password"
                  name="newPassword"
                  className="form-control"
                  id="newPassword"
                  value={formData.newPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                />
                <label htmlFor="newPassword">
                  New Password
                  <span className="c-primary">*</span>
                </label>
                {errors.newPassword && (
                  <span className="error-message">{errors.newPassword}</span>
                )}
              </div>

              <div
                className={`form-group ${
                  formData.confirmPassword ? "label-up" : ""
                }`}
              >
                <input
                  type="password"
                  name="confirmPassword"
                  className="form-control"
                  id="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                />
                <label htmlFor="confirmPassword">
                  Confirm New Password
                  <span className="c-primary">*</span>
                </label>
                {errors.confirmPassword && (
                  <span className="error-message">
                    {errors.confirmPassword}
                  </span>
                )}
              </div>

              {errors.customerID && (
                <div style={{ width: "100%", gridColumn: "1 / -1" }}>
                  <span className="error-message">{errors.customerID}</span>
                </div>
              )}

              <button
                className="btn secondary-btn"
                style={{ width: "fit-content", marginTop: "10px" }}
                type="button"
                onClick={handleSubmit}
                disabled={isLoading}
              >
                {isLoading ? "Changing Password..." : "Change Password"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}