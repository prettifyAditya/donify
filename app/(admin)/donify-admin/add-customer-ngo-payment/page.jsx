"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useCheckLoginQuery } from "@/store/backendSlice/authAPISlice";
import { usePagePermission } from "@/components/backendcomponents/usePagePermission";
import {
  usePaymentForNGOMutation,
  useGetAdminFilterQuery,
  useGetDonateByCustomerQuery,
} from "@/store/backendSlice/customerNGOPaymentAPISlice";
import { useGetNGOByIDQuery } from "@/store/backendSlice/ngoAPISlice";
import {
  useGetCustomerByIDQuery,
  useSaveNewCustomerPushNotificationMutation,
} from "@/store/backendSlice/customerAPISlice";
import { useEmailSender } from "@/utils/email";
import { validateFields } from "@/utils/validateFields";
import Loader from "@/components/frontendcomponents/atoms/Loader";

const formatMoney = (v) =>
  `₹${(Number(v) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function AddCustomerNGOPayment() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentID = searchParams.get("ID");
  const { sendEmail } = useEmailSender();

  const adminUserName =
    useSelector((state) => state.adminAuth?.adminUser?.UserFullName) || "Admin";

  const { data: checkData, isSuccess: isAuthCheckSuccess } = useCheckLoginQuery(
    undefined,
    {
      refetchOnMountOrArgChange: true,
      pollingInterval: 180000,
      skipPollingIfUnfocused: true,
    },
  );

  const pagePermission = usePagePermission(checkData);
  const isPermissionsReady =
    isAuthCheckSuccess && checkData?.loggedIn && pagePermission?.PageID !== 0;

  useEffect(() => {
    if (isAuthCheckSuccess && !checkData?.loggedIn)
      router.push("/donify-admin/login");
  }, [isAuthCheckSuccess, checkData, router]);

  useEffect(() => {
    if (isPermissionsReady && !pagePermission.isLoading) {
      const requiredPermission = paymentID
        ? pagePermission.CanWrite
        : pagePermission.CanAdd;
      if (requiredPermission !== 1) {
        toast.error(
          `You do not have permission to ${paymentID ? "view" : "add"} Customer NGO Payment`,
        );
        router.push("/donify-admin/manage-customer-ngo-payment");
      }
    }
  }, [isPermissionsReady, pagePermission, paymentID, router]);

  const { data: filterData, isLoading: isFilterLoading } =
    useGetAdminFilterQuery(undefined, { refetchOnMountOrArgChange: true });

  const ngoOptions = useMemo(() => filterData?.ngoForAdd || [], [filterData]);

  const [selectedNGOForPreview, setSelectedNGOForPreview] = useState(null);
  const { data: donateByCustomer } = useGetDonateByCustomerQuery(
    selectedNGOForPreview,
    { skip: !selectedNGOForPreview, refetchOnMountOrArgChange: true },
  );

  const [paymentForNGO, { isLoading: isSaving }] = usePaymentForNGOMutation();
  const [saveNewCustomerPushNotification] =
    useSaveNewCustomerPushNotificationMutation();

  const [formErrors, setFormErrors] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [formData, setFormData] = useState({
    ngoid: "",
    ngoFundID: "",
    paymentMode: "",
    paymentMOdeOtherDescription: "",
    grossAmount: "",
    platformFee: "",
    totalPayments: "",
  });

  // Look up the NGO's customer account (for push notification + email)
  const { data: ngoDetailResponse } = useGetNGOByIDQuery(formData.ngoid, {
    skip: !formData.ngoid,
  });
  const ngoCustomerID = ngoDetailResponse?.data?.CustomerID;
  const { data: ngoCustomerResponse } = useGetCustomerByIDQuery(ngoCustomerID, {
    skip: !ngoCustomerID,
  });

  const causeOptions = useMemo(() => {
    if (!formData.ngoid) return [];
    return (filterData?.ngoFundForAdd || []).filter(
      (item) => String(item.NGOID) === String(formData.ngoid),
    );
  }, [filterData, formData.ngoid]);

  const handleNGOChange = (ngoId) => {
    setFormData((prev) => ({
      ...prev,
      ngoid: ngoId,
      ngoFundID: "",
      grossAmount: "",
      platformFee: "",
      totalPayments: "",
    }));
    setFormErrors((prev) => ({ ...prev, ngoid: "", ngoFundID: "", totalPayments: "" }));
    setSelectedNGOForPreview(ngoId || null);
  };

  // Gross = TotalDonation | Fee = Gross * (NGOPlatformFee / 100) | Total = Gross - Fee
  const handleCauseChange = (causeId) => {
    const selectedFund = causeOptions.find(
      (c) => String(c.NGOFundID) === String(causeId),
    );

    let grossAmount = "";
    let platformFee = "";
    let totalPayments = "";

    if (selectedFund) {
      const totalDonation = Number(selectedFund.TotalDonation) || 0;
      const feePercent = Number(selectedFund.NGOPlatformFee) || 0;
      const computedFee = Math.round((totalDonation * feePercent) / 100);
      const computedTotal = totalDonation - computedFee;

      grossAmount = totalDonation.toFixed(2);
      platformFee = computedFee.toFixed(2);
      totalPayments = computedTotal.toFixed(2);
    }

    setFormData((prev) => ({
      ...prev,
      ngoFundID: causeId,
      grossAmount,
      platformFee,
      totalPayments,
    }));
    setFormErrors((prev) => ({ ...prev, ngoFundID: "", totalPayments: "" }));
  };

  const handleInput = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setFormErrors((prev) => {
      const e = { ...prev };
      if (e[field]) e[field] = "";
      return e;
    });
  };

  const validationRules = {
    ngoid: { required: true, requiredMessage: "Please select an NGO." },
    ngoFundID: { required: true, requiredMessage: "Please select a cause." },
    paymentMode: { required: true, requiredMessage: "Please select payment mode." },
    totalPayments: {
      required: true,
      requiredMessage: "Please enter total payments amount.",
    },
  };

  // Notify the NGO: push notification + email. Never blocks or fails the payment.
  const notifyNGOOfPayment = async () => {
    const selectedNGO = ngoOptions.find(
      (n) => String(n.NGOID) === String(formData.ngoid),
    );
    const selectedCause = causeOptions.find(
      (c) => String(c.NGOFundID) === String(formData.ngoFundID),
    );

    const ngoName =
      selectedNGO?.NGOName || ngoDetailResponse?.data?.NGOName || "NGO Partner";
    const causeName = selectedCause?.NGOFundName || "-";
    const paymentDate = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const customerID = parseInt(
      ngoCustomerID || selectedNGO?.CustomerID || 0,
    );
    const ngoEmail =
      ngoCustomerResponse?.data?.CustomerEmailID ||
      selectedNGO?.CustomerEmailID ||
      selectedNGO?.NGOEmailID ||
      selectedNGO?.EmailID ||
      "";

    // 1. Push notification
    try {
      if (customerID > 0) {
        await saveNewCustomerPushNotification({
          customerID,
          customerPushNotificationTitle: "Payment Received",
          customerPushNotificationMessage: `A payment of ${formatMoney(formData.totalPayments)} for "${causeName}" has been released to your NGO via ${formData.paymentMode}.`,
          customerPushNotificationPage: "https://www.donify.in/ngo-dashboard",
        }).unwrap();
      } else {
        console.warn("Push notification skipped: no CustomerID for NGO", formData.ngoid);
      }
    } catch (err) {
      console.error("Failed to send payment push notification:", err);
    }

    // 2. Email
    if (!ngoEmail) {
      toast("Payment saved, but no email found for this NGO. Email not sent.", { icon: "⚠️" });
      return;
    }
    const emailResult = await sendEmail("ngo_payment_received", ngoEmail, {
      NGOName: ngoName,
      CauseName: causeName,
      GrossAmount: formData.grossAmount,
      PlatformFee: formData.platformFee,
      TotalPayments: formData.totalPayments,
      PaymentMode: formData.paymentMode,
      PaymentModeDescription: formData.paymentMOdeOtherDescription,
      PaymentDate: paymentDate,
    });
    if (!emailResult.success) {
      console.error("NGO payment email failed:", emailResult.error);
      toast.error("Payment saved, but the email could not be sent.");
    }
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
      const userStr =
        typeof window !== "undefined" ? localStorage.getItem("user") : null;
      const userName =
        (userStr ? JSON.parse(userStr) : null)?.UserFullName ||
        adminUserName ||
        "Admin Panel";

      const res = await paymentForNGO({
        ngoid: parseInt(formData.ngoid) || 0,
        ngoFundID: parseInt(formData.ngoFundID) || 0,
        paymentMode: formData.paymentMode,
        paymentMOdeOtherDescription: formData.paymentMOdeOtherDescription || "",
        grossAmount: parseFloat(formData.grossAmount) || 0,
        platformFee: Math.round(parseFloat(formData.platformFee) || 0),
        totalPayments: parseFloat(formData.totalPayments) || 0,
        updatedBy: userName,
      }).unwrap();
      if (res.success) {
        toast.success(res.message || "Payment recorded successfully");
        await notifyNGOOfPayment();
        router.push("/donify-admin/manage-customer-ngo-payment");
      } else {
        toast.error(res.message || "Failed to record payment");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong");
    } finally {
      setIsProcessing(false);
    }
  };

  const isGlobalLoading = isProcessing || isSaving;
  const isViewMode = !!paymentID;

  const paymentModeOptions = ["Cash", "Bank Transfer", "UPI", "Cheque", "Online", "Other"];

  return (
    <>
      <Loader show={isGlobalLoading} />
      <main className="add_update container" style={{ padding: "24px" }}>
        <div className="form-box">
          <h1>{isViewMode ? "View" : "Add"} NGO Payment</h1>

          <div
            className="form-group-row"
            style={{ marginBottom: "15px", alignItems: "flex-start" }}
          >
            <div className="form-group displayorder">
              <label>NGO *</label>
              <select
                value={formData.ngoid}
                onChange={(e) => handleNGOChange(e.target.value)}
                className={formErrors.ngoid ? "error-input" : ""}
                disabled={isViewMode || isFilterLoading}
              >
                <option value="">-- Select NGO --</option>
                {ngoOptions.map((n) => (
                  <option key={n.NGOID} value={n.NGOID}>
                    {n.NGOName}
                  </option>
                ))}
              </select>
              {formErrors.ngoid && <p className="error">{formErrors.ngoid}</p>}
            </div>

            <div className="form-group displayorder">
              <label>Cause *</label>
              <select
                value={formData.ngoFundID}
                onChange={(e) => handleCauseChange(e.target.value)}
                className={formErrors.ngoFundID ? "error-input" : ""}
                disabled={isViewMode || !formData.ngoid}
              >
                <option value="">-- Select Cause --</option>
                {causeOptions.map((c) => (
                  <option key={c.NGOFundID} value={c.NGOFundID}>
                    {c.NGOFundName}
                  </option>
                ))}
              </select>
              {formErrors.ngoFundID && <p className="error">{formErrors.ngoFundID}</p>}
            </div>

            <div className="form-group displayorder">
              <label>Payment Mode *</label>
              <select
                value={formData.paymentMode}
                onChange={(e) => handleInput("paymentMode", e.target.value)}
                className={formErrors.paymentMode ? "error-input" : ""}
                disabled={isViewMode}
              >
                <option value="">-- Select Payment Mode --</option>
                {paymentModeOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              {formErrors.paymentMode && <p className="error">{formErrors.paymentMode}</p>}
            </div>

            <div className="form-group displayorder">
              <label>Gross Amount</label>
              <input
                type="number"
                value={formData.grossAmount}
                disabled
                placeholder="0.00"
                style={{ backgroundColor: "#f3f4f6", cursor: "not-allowed" }}
              />
            </div>

            <div className="form-group displayorder">
              <label>Platform Fee</label>
              <input
                type="number"
                value={formData.platformFee}
                disabled
                placeholder="0.00"
                style={{ backgroundColor: "#f3f4f6", cursor: "not-allowed" }}
              />
            </div>

            <div className="form-group displayorder">
              <label>Total Payments (Amount) *</label>
              <input
                type="number"
                value={formData.totalPayments}
                disabled
                placeholder="0.00"
                className={formErrors.totalPayments ? "error-input" : ""}
                style={{ backgroundColor: "#f3f4f6", cursor: "not-allowed" }}
              />
              {formErrors.totalPayments && <p className="error">{formErrors.totalPayments}</p>}
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: "20px" }}>
            <label>Payment Mode Description</label>
            <textarea
              rows={2}
              placeholder="Enter payment mode description or notes..."
              value={formData.paymentMOdeOtherDescription || ""}
              onChange={(e) => handleInput("paymentMOdeOtherDescription", e.target.value)}
              disabled={isViewMode}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "6px",
                border: "1px solid #d1d5db",
                fontSize: "14px",
                outline: "none",
                resize: "vertical",
              }}
            />
          </div>

          {!isViewMode && (
            <button className="submit-btn" onClick={handleSubmit} disabled={isGlobalLoading}>
              {isGlobalLoading ? "Please wait..." : "Submit"}
            </button>
          )}
          <button
            type="button"
            className="back-btn"
            onClick={() => router.push("/donify-admin/manage-customer-ngo-payment")}
          >
            Back
          </button>
        </div>
      </main>
    </>
  );
}