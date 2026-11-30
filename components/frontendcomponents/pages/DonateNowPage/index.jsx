"use client";
import React, { useState, useEffect, useRef, Suspense } from "react";
import "@/uploads/styles/donate-now/donate-now.css";
import Image from "next/image";
import { useSelector, useDispatch } from "react-redux";
import { useRouter, useSearchParams } from "next/navigation";
import {
  // useCheckLoginMutation,
  // useSignupMutation,
  useRegisterCustomerByDonateNowPageMutation,
  // useUpdateCustomerProfileMutation,
} from "@/store/backendSlice/customerAPISlice";
import Loading from "@/app/loading";
import {
  usePlaceCustomerDonateMutation,
  useUpdatePaymentStatusMutation,
  useUpdatePaymentIDMutation,
  useLazyGetDonateByOrderNoQuery,
} from "@/store/backendSlice/customerDonateAPISlice";
import {
  usePlaceCustomerMonthlyDonorMutation,
  useUpdateRazorpayStatusMutation,
} from "@/store/backendSlice/customerMonthlyDonorAPISlice";
import { updateUser } from "@/store/slices/authSlice";
import toast from "react-hot-toast";
import { ADMIN_EMAIL, useEmailSender } from "@/utils/email";
import {
  PAN_REGEX,
  PAN_VERIFY_DELAY_MS,
  getDOBValidationError,
  verifyPAN,
} from "@/utils/panVerification";

const amounts = [
  { value: 500, label: "Supporter" },
  { value: 1000, label: "Caregiver" },
  { value: 3000, label: "Classroom", popular: true },
  { value: 5000, label: "Champion" },
];

const mobileRegex = /^[6-9]\d{9}$/;
const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PAN_MANDATORY_THRESHOLD = 99999;

const getSubscriptionTotalCount = (duration) => {
  if (duration === "3 Months") return 3;
  if (duration === "6 Months") return 6;
  if (duration === "1 Year") return 12;
  return 100;
};

// ---- Field-level validators (used on blur AND on submit) ----
const getMobileError = (value) => {
  const clean = String(value ?? "")
    .trim()
    .replace(/^\+91\s?/, "")
    .replace(/^91\s?/, "");
  if (!clean) return "Phone is required";
  if (!mobileRegex.test(clean))
    return "Please enter a valid 10-digit mobile number";
  return "";
};

const getEmailError = (value) => {
  const clean = String(value ?? "").trim();
  if (!clean) return "Email is required";
  if (!emailRegex.test(clean)) return "Please enter a valid email address";
  return "";
};

const formatIndianNumber = (raw) => {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("en-IN");
};

const getAddressError = (value) => {
  const clean = String(value ?? "").trim();
  if (!clean) return "Address is required";
  if (clean.length < 8)
    return "Please enter a complete address (e.g. Street, City, State, Pincode)";
  if (clean.length > 300) return "Address cannot exceed 300 characters";
  if (!/[a-zA-Z]/.test(clean))
    return "Please enter a valid address containing letters";
  if (/^(.)\1{4,}$/.test(clean.replace(/\s/g, "")))
    return "Please enter a valid residential or office address";
  return "";
};

const DonateNowContent = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const searchParams = useSearchParams();
  const typeFromQuery = searchParams ? searchParams.get("type") : null;
  const customerDonate = useSelector(
    (state) => state.donateNowbtn.CustomerDonate,
  );
  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const isMonthlyQueryOrRedux =
    typeFromQuery === "Monthly" ||
    customerDonate?.CustomerDonateType === "Monthly";
  const { sendEmail } = useEmailSender();

  const [citizenship, setCitizenship] = useState("indian");
  const incomingAmt = customerDonate?.CustomerDonateAmount;
  const isIncomingPreset = amounts.some((a) => a.value === Number(incomingAmt));
  const [selectedAmount, setSelectedAmount] = useState(
    isIncomingPreset ? Number(incomingAmt) : incomingAmt ? null : 3000,
  );
  const [customAmount, setCustomAmount] = useState(
    !isIncomingPreset && incomingAmt
      ? Number(String(incomingAmt).replace(/[^0-9]/g, "")).toLocaleString(
          "en-IN",
        )
      : "",
  );
  const [isMonthly, setIsMonthly] = useState(
    isMonthlyQueryOrRedux ? true : false,
  );
  const [monthlyDuration, setMonthlyDuration] = useState("Until I Stop");
  const [tipPercent, setTipPercent] = useState(6);
  const [customTipAmount, setCustomTipAmount] = useState("");
  const [tipIncluded, setTipIncluded] = useState(true);

  /* Temporarily disabled: account lookup before guest registration.
    const [checkLogin, { isLoading: isCheckingLogin }] = useCheckLoginMutation();
    */
  /* Temporarily disabled: legacy signup mutation.
    const [signup, { isLoading: isRegisteringCustomer }] = useSignupMutation();
    */
  const [registerCustomerByDonateNowPage, { isLoading: isSigningUp }] =
    useRegisterCustomerByDonateNowPageMutation();
  /*
    const [updateCustomerProfile, { isLoading: isUpdatingProfile }] =
      useUpdateCustomerProfileMutation();
    */
  const [placeCustomerDonate, { isLoading: isPlacingDonate }] =
    usePlaceCustomerDonateMutation();
  const [placeCustomerMonthlyDonor, { isLoading: isPlacingMonthly }] =
    usePlaceCustomerMonthlyDonorMutation();
  const [updateRazorpayStatus] = useUpdateRazorpayStatusMutation();
  const [updatePaymentStatus] = useUpdatePaymentStatusMutation();
  const [updatePaymentID] = useUpdatePaymentIDMutation();
  const [getDonateByOrderNo] = useLazyGetDonateByOrderNoQuery();
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const isSubmitting =
    // isCheckingLogin ||
    // isRegisteringCustomer ||
    isSigningUp ||
    // isUpdatingProfile ||
    isPlacingDonate ||
    isPlacingMonthly ||
    isProcessingPayment;

  const panReqRef = useRef(0);
  const paymentFailureEmailSentRef = useRef(false);

  const [userFormErrors, setUserFormErrors] = useState({});
  const [isPanVerified, setIsPanVerified] = useState(false);
  const [sendUpdates, setSendUpdates] = useState(false);
  const [isPanVerifying, setIsPanVerifying] = useState(false);
  const [panVerifiedName, setPanVerifiedName] = useState("");
  const [userFormData, setUserFormData] = useState({
    CustomerName: "",
    CustomerEmailID: "",
    CustomerMobileNo: "",
    CustomerDOB: "",
    CustomerFullAddress: "",
    CustomerPanCardNo: "",
    LocationID: 0,
    message: "",
  });
  const [isAnonymous, setIsAnonymous] = useState(0);
  const [whatsappConsent, setWhatsappConsent] = useState(false);

  const monthlyDurationOptions = [
    { label: "3 Months", value: "3 Months" },
    { label: "6 Months", value: "6 Months" },
    { label: "1 Year", value: "1 Year" },
    { label: "Until I Stop", value: "Until I Stop" },
  ];

  const currentAmount = customAmount
    ? parseInt(String(customAmount).replace(/[^0-9]/g, ""), 10) || 0
    : selectedAmount || 0;

  const tipVal = customTipAmount
    ? parseInt(String(customTipAmount).replace(/[^0-9]/g, ""), 10) || 0
    : tipPercent > 0
      ? Math.round((currentAmount * tipPercent) / 100)
      : 0;
  const total = currentAmount + tipVal;
  const isPanMandatory =
    Boolean(whatsappConsent) || total > PAN_MANDATORY_THRESHOLD;
  const Url = customerDonate?.Url;
  const type = customerDonate?.type;
  const donationImage = customerDonate?.CustomerDonateImage;
  const donationTitle = customerDonate?.CustomerDonateFor;

  const fullNameTrimmed = userFormData.CustomerName.trim();

  useEffect(() => {
    if (customerDonate?.CustomerDonateAmount) {
      const num = Number(customerDonate.CustomerDonateAmount);
      const isMatch = amounts.some((a) => a.value === num);
      if (isMatch) {
        setSelectedAmount(num);
        setCustomAmount("");
      } else {
        setSelectedAmount(null);
        setCustomAmount(num ? num.toLocaleString("en-IN") : "");
      }
    }
    if (customerDonate?.CustomerDonateType) {
      setIsMonthly(customerDonate.CustomerDonateType === "Monthly");
    }
  }, [customerDonate]);

  useEffect(() => {
    if (typeFromQuery === "Monthly") {
      setIsMonthly(true);
    } else if (typeFromQuery === "Single") {
      setIsMonthly(false);
    }
  }, [typeFromQuery]);

  useEffect(() => {
    if (isLoggedIn && user) {
      const pick = (...vals) =>
        vals.find((v) => v !== null && v !== undefined && v !== "") ?? "";

      setUserFormData((prev) => ({
        ...prev,
        CustomerName: pick(
          user.CustomerName,
          user.customerName,
          prev.CustomerName,
        ),
        CustomerEmailID: pick(
          user.CustomerEmailID,
          user.customerEmailID,
          prev.CustomerEmailID,
        ),
        CustomerMobileNo: pick(
          user.CustomerMobileNo,
          user.customerMobileNo,
          prev.CustomerMobileNo,
        ),
        // CustomerPanCardNo: pick(
        //     user.CustomerPanCardNo,
        //     user.customerPanCardNo,
        //     prev.CustomerPanCardNo,
        // ),
        CustomerFullAddress: pick(
          user.CustomerFullAddress,
          user.customerFullAddress,
          user.CustomerFullAddress1,
          user.FullAddress,
          user.Address,
          prev.CustomerFullAddress,
        ),
        CustomerDOB: pick(user.CustomerDOB, user.customerDOB, prev.CustomerDOB),
        LocationID: pick(user.LocationID, prev.LocationID) || 0,
      }));

      const anon = user.IsAnonymous ?? user.isAnonymous;
      if (anon !== undefined && anon !== null) {
        setIsAnonymous(Number(anon) === 1 || anon === true ? 1 : 0);
      }
    }
  }, [isLoggedIn, user]);

  useEffect(() => {
    const inputBoxes = document.querySelectorAll(".form-control");
    inputBoxes.forEach((inputBox) => {
      if (inputBox.value && inputBox.value.trim() !== "") {
        inputBox.closest(".form-group")?.classList.add("active");
        inputBox.classList.add("valid");
      }
    });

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
  }, [userFormData]);

  const handleUserFormInput = (field, value) => {
    let val = value;
    if (field === "CustomerMobileNo") {
      val = value.replace(/\D/g, "").slice(0, 10);
    } else if (field === "CustomerPanCardNo") {
      val = value
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 10);
    } else if (field === "CustomerEmailID") {
      val = value.trim();
    }

    if (["CustomerName", "CustomerPanCardNo", "CustomerDOB"].includes(field)) {
      panReqRef.current++;
      setIsPanVerified(false);
      setIsPanVerifying(false);
      setPanVerifiedName("");
      setUserFormErrors((prev) => ({ ...prev, CustomerPanCardNo: "" }));
    }

    setUserFormData((prev) => ({ ...prev, [field]: val }));
    // Typing only CLEARS the old error; validation runs on blur / submit
    if (userFormErrors[field]) {
      setUserFormErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  // Validate Phone / Email / Address / Name when the user leaves the field (tab / click away)
  const handleFieldBlur = (field) => {
    let err = "";
    if (field === "CustomerMobileNo") {
      err = getMobileError(userFormData.CustomerMobileNo);
    } else if (field === "CustomerEmailID") {
      err = getEmailError(userFormData.CustomerEmailID);
    } else if (field === "CustomerFullAddress") {
      err = getAddressError(userFormData.CustomerFullAddress);
    } else if (field === "CustomerName") {
      const clean = String(userFormData.CustomerName ?? "").trim();
      if (!clean) err = "Full Name is required";
      else if (clean.length < 2) err = "Please enter a valid full name";
    }
    setUserFormErrors((prev) => ({ ...prev, [field]: err }));
  };

  const verifyPanCard = async (panValue) => {
    if (!PAN_REGEX.test(panValue) || isPanVerified) return;
    const name = userFormData.CustomerName.trim();
    const dob = userFormData.CustomerDOB;
    if (!name || !dob) return;
    const pan = panValue.trim().toUpperCase();

    const reqId = ++panReqRef.current;
    setIsPanVerifying(true);
    setUserFormErrors((prev) => ({ ...prev, CustomerPanCardNo: "" }));
    try {
      const data = await verifyPAN({ pan, name, dob });
      if (reqId !== panReqRef.current) return;
      if (data.success) {
        setIsPanVerified(true);
        setPanVerifiedName(data.data?.fullName || "");
        toast.success("PAN verified successfully");
      } else {
        setIsPanVerified(false);
        setPanVerifiedName("");
        setUserFormErrors((prev) => ({
          ...prev,
          CustomerPanCardNo: data.message || "PAN verification failed.",
        }));
        toast.error(data.message || "PAN verification failed.");
      }
    } catch {
      if (reqId !== panReqRef.current) return;
      setIsPanVerified(false);
      setPanVerifiedName("");
      setUserFormErrors((prev) => ({
        ...prev,
        CustomerPanCardNo:
          "Verification service unavailable. Please try again.",
      }));
    } finally {
      if (reqId === panReqRef.current) setIsPanVerifying(false);
    }
  };

  /* Temporarily disabled: automatic PAN verification.
    useEffect(() => {
      const pan = userFormData.CustomerPanCardNo.trim().toUpperCase();
      const name = userFormData.CustomerName.trim();
      if (citizenship !== "indian" || isPanVerified) return;
      if (
        !PAN_REGEX.test(pan) ||
        !name ||
        getDOBValidationError(userFormData.CustomerDOB, { required: true })
      ) {
        return;
      }
  
      const timer = setTimeout(() => verifyPanCard(pan), PAN_VERIFY_DELAY_MS);
      return () => clearTimeout(timer);
    }, [
      citizenship,
      userFormData.CustomerPanCardNo,
      userFormData.CustomerName,
      userFormData.CustomerDOB,
      isPanVerified,
    ]);
    */

  const validateForm = () => {
    const errors = {};

    const customerName = String(userFormData?.CustomerName ?? "").trim();
    if (!customerName) {
      errors.CustomerName = "Full Name is required";
    }

    /* Temporarily disabled: DOB is not collected on Donate Now.
        const dobError = getDOBValidationError(userFormData?.CustomerDOB, {
          required: true,
        });
        if (dobError) errors.CustomerDOB = dobError;
        */

    const mobileErr = getMobileError(userFormData?.CustomerMobileNo);
    if (mobileErr) errors.CustomerMobileNo = mobileErr;

    const emailErr = getEmailError(userFormData?.CustomerEmailID);
    if (emailErr) errors.CustomerEmailID = emailErr;

    const panValue = String(userFormData?.CustomerPanCardNo ?? "")
      .trim()
      .toUpperCase();
    if (isPanMandatory && !panValue) {
      errors.CustomerPanCardNo = whatsappConsent
        ? "PAN Number is required for 80G tax exemption receipt"
        : `PAN Number is required for donations above ₹${PAN_MANDATORY_THRESHOLD.toLocaleString("en-IN")}`;
    } else if (panValue && !PAN_REGEX.test(panValue)) {
      errors.CustomerPanCardNo = "Invalid PAN Card.";
    } /* else if (panValue && !isPanVerified) {
      errors.CustomerPanCardNo = isPanVerifying
        ? "Please wait for PAN verification to complete."
        : "Please verify your PAN card before continuing.";
    } */

    const addressErr = getAddressError(userFormData?.CustomerFullAddress);
    if (addressErr) {
      errors.CustomerFullAddress = addressErr;
    }

    setUserFormErrors(errors);

    return { valid: Object.keys(errors).length === 0, errors };
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (typeof window !== "undefined" && window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const getMonthlyEndDate = (duration, startIso) => {
    if (!duration || duration === "Until I Stop") return null;
    const end = new Date(startIso);
    if (duration === "3 Months") end.setMonth(end.getMonth() + 3);
    else if (duration === "6 Months") end.setMonth(end.getMonth() + 6);
    else if (duration === "1 Year") end.setFullYear(end.getFullYear() + 1);
    else return null;
    return end.toISOString();
  };

  const sendDonationEmails = async ({
    paymentId,
    orderNo,
    OrderInvoiceNo,
    OrderNo,
    paymentMethod = "Razorpay (Online)",
    isMonthlyDonation = isMonthly,
    startDate = "",
    endDate = "",
    duration = monthlyDuration,
    tipAmount: passedTip,
    donationAmount: passedDonation,
  }) => {
    const email = (
      userFormData.CustomerEmailID ||
      user?.CustomerEmailID ||
      user?.customerEmailID ||
      user?.CustomerEmail ||
      user?.Email ||
      ""
    ).trim();
    const donorName = (
      userFormData.CustomerName ||
      user?.CustomerName ||
      user?.customerName ||
      "Donor"
    ).trim();
    const initialTip = (isMonthlyDonation ? tipIncluded : true)
      ? Number(tipVal) || 0
      : 0;
    let tipAmount =
      passedTip !== undefined && passedTip !== null
        ? Number(passedTip)
        : initialTip;
    let donationAmount =
      passedDonation !== undefined && passedDonation !== null
        ? Number(passedDonation)
        : Number(currentAmount) || 0;
    let amount = donationAmount + tipAmount;
    let causeName = donationTitle || "General Donation";
    const defaultNgoName = "Donify Foundation Trust";
    const getNgoName = (value) => {
      const name = String(value || "").trim();
      return name && !["NA", "N/A", "-"].includes(name.toUpperCase())
        ? name
        : defaultNgoName;
    };
    let ngoName = getNgoName(customerDonate?.NGOName);
    let donationDate = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    let transactionId = paymentId;
    let receiptNo = OrderInvoiceNo || OrderNo || orderNo || paymentId;

    const targetOrderNo = orderNo || OrderInvoiceNo || OrderNo;
    if (targetOrderNo) {
      try {
        const orderRes = await getDonateByOrderNo(targetOrderNo).unwrap();
        const orderItem = Array.isArray(orderRes?.data)
          ? orderRes.data[0]
          : orderRes?.data;
        if (orderItem) {
          receiptNo =
            orderItem.OrderNo || orderItem.OrderInvoiceNo || receiptNo;
          if (
            orderItem.OrderTotalAmount !== undefined &&
            orderItem.OrderTotalAmount !== null &&
            Number(orderItem.OrderTotalAmount) > 0
          ) {
            donationAmount = Number(orderItem.OrderTotalAmount);
          }
          const rawOrderTip =
            orderItem.OrderTipAmount ??
            orderItem.orderTipAmount ??
            orderItem.TipAmount ??
            orderItem.tipAmount;
          if (
            rawOrderTip !== undefined &&
            rawOrderTip !== null &&
            Number(rawOrderTip) > 0
          ) {
            tipAmount = Number(rawOrderTip);
          }
          amount = donationAmount + tipAmount;
          if (orderItem.CustomerDonateFor) {
            causeName = orderItem.CustomerDonateFor;
          }
          if (orderItem.NGOName) {
            ngoName = getNgoName(orderItem.NGOName);
          }
          if (orderItem.TransactionID || orderItem.TransactionID1) {
            transactionId = orderItem.TransactionID || orderItem.TransactionID1;
          }
          if (orderItem.OrderDate) {
            donationDate = orderItem.OrderDate;
          }
        }
      } catch (err) {
        console.warn(
          "Could not fetch order details for email, using fallback:",
          err,
        );
      }
    }

    const todayFormatted = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const startIso = new Date().toISOString();
    const endIso = getMonthlyEndDate(duration, startIso);
    const resolvedStartDate =
      startDate || (isMonthlyDonation ? todayFormatted : "");
    const resolvedEndDate =
      endDate ||
      (isMonthlyDonation
        ? endIso
          ? new Date(endIso).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : duration === "Until I Stop"
            ? "Until Cancelled"
            : ""
        : "");

    try {
      if (email) {
        const donorEmailResult = await sendEmail("donation_success", email, {
          DonorName: donorName,
          Amount: donationAmount,
          TipAmount: tipAmount,
          NGOName: ngoName,
          CauseName: causeName,
          TransactionID: transactionId,
          OrderInvoiceNo: receiptNo,
          ReceiptNumber: receiptNo,
          DonationDate: donationDate,
          PaymentMethod: paymentMethod,
          IsMonthly: isMonthlyDonation,
          DonationType: isMonthlyDonation
            ? "Monthly Donation"
            : "One-Time Donation",
          StartDate: resolvedStartDate,
          EndDate: resolvedEndDate,
          MonthlyDuration: isMonthlyDonation ? duration : "",
        });
        if (!donorEmailResult.success) {
          console.error(
            "Donor confirmation email failed:",
            donorEmailResult.error,
          );
        }
      }

      const adminEmailResult = await sendEmail("new_donation", ADMIN_EMAIL, {
        DonorName: donorName,
        Amount: donationAmount,
        TipAmount: tipAmount,
        CauseName: causeName,
        TransactionID: transactionId,
        OrderInvoiceNo: receiptNo,
        ReceiptNumber: receiptNo,
        DonationDate: donationDate,
        PaymentDate: donationDate,
        PaymentMethod: paymentMethod,
        IsMonthly: isMonthlyDonation,
        DonationType: isMonthlyDonation
          ? "Monthly Donation"
          : "One-Time Donation",
        StartDate: resolvedStartDate,
        EndDate: resolvedEndDate,
        MonthlyDuration: isMonthlyDonation ? duration : "",
      });
      if (!adminEmailResult.success) {
        console.error("Admin donation email failed:", adminEmailResult.error);
      }
    } catch (err) {
      console.error("Donation email failed:", err);
    }
  };

  const sendDonationSms = async ({ orderNo }) => {
    try {
      const phone = userFormData.CustomerMobileNo?.trim();
      if (!phone) return;
      const tipToPay = (isMonthly ? tipIncluded : true)
        ? Number(tipVal) || 0
        : 0;
      const res = await fetch("/api/send-donation-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          donorName: userFormData.CustomerName.trim(),
          amount: Number(currentAmount) + tipToPay,
          causeName: donationTitle || "Donify",
          transactionId: orderNo,
        }),
      });
      const data = await res.json();
      if (!data.success) console.error("Donation SMS failed:", data);
    } catch (err) {
      console.error("Donation SMS error:", err);
    }
  };

  const sendPaymentFailureAlert = async (reason, paymentId = "") => {
    if (paymentFailureEmailSentRef.current) return;
    paymentFailureEmailSentRef.current = true;

    const tipToPay = (isMonthly ? tipIncluded : true) ? Number(tipVal) || 0 : 0;
    const result = await sendEmail("payment_failure_alertn", ADMIN_EMAIL, {
      DonorName: userFormData.CustomerName.trim(),
      Amount: Number(currentAmount) + tipToPay,
      CauseName: donationTitle || "General Donation",
      TransactionID: paymentId,
      PaymentDate: new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      FailureReason: reason,
    });
    if (!result.success) {
      console.error("Admin payment failure email failed:", result.error);
    }
  };

  const getChangedProfileFields = () => {
    if (!user?.CustomerID) return [];
    const norm = (v) =>
      String(v ?? "")
        .trim()
        .toLowerCase();
    const checks = [
      [
        "Name",
        userFormData.CustomerName,
        user.CustomerName ?? user.customerName,
      ],
      [
        "Email",
        userFormData.CustomerEmailID,
        user.CustomerEmailID ?? user.customerEmailID,
      ],
      [
        "Phone",
        userFormData.CustomerMobileNo,
        user.CustomerMobileNo ?? user.customerMobileNo,
      ],
      [
        "Address",
        userFormData.CustomerFullAddress,
        user.CustomerFullAddress ?? user.customerFullAddress,
      ],
    ];
    return checks
      .filter(([, now, before]) => norm(now) !== norm(before))
      .map(([label]) => label);
  };

  const sendProfileUpdatedEmail = async (customerID, changedFields) => {
    if (!changedFields.length) return;
    try {
      await sendEmail(
        "donor_profile_updated",
        userFormData.CustomerEmailID.trim(),
        {
          DonorName: userFormData.CustomerName.trim(),
          DonorID: customerID,
          UpdatedOn: new Date().toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          UpdatedDetails: changedFields.join(", "),
        },
      );
    } catch (err) {
      console.error("Profile updated email failed:", err);
    }
  };

  // const executePlaceOrder = async (customerID, customerName) => {
  //   paymentFailureEmailSentRef.current = false;
  //   const validCustomerID = Number(customerID) || 0;
  //   const createdByName =
  //     userFormData.CustomerName.trim() || customerName || "Customer";
  //   const donorName = userFormData.CustomerName.trim();
  //   setIsProcessingPayment(true);

  //   try {
  //     const tipToPay = (isMonthly ? tipIncluded : true) ? Number(tipVal) || 0 : 0;

  //     // 1. Create donation record
  //     const singlePayload = {
  //       customerID: validCustomerID,
  //       ngoFundID:
  //         customerDonate?.NGOFundID || customerDonate?.MonthlyDonorID || 0,
  //       customerDonateType:
  //         customerDonate?.CustomerDonateType ||
  //         (isMonthly ? "Monthly" : "Fund"),
  //       customerDonateFor: donationTitle,
  //       orderTotalAmount: Number(currentAmount),
  //       orderTipAmount: tipToPay,
  //       OrderTipAmount: tipToPay,
  //       tipAmount: tipToPay,
  //       remarksIfAny: userFormData.message || "",
  //       updatedBy: createdByName,
  //       createdBy: createdByName,
  //       isAnonymous: isAnonymous,
  //       customerFullAddress: userFormData.CustomerFullAddress?.trim() || "",
  //       customerPanCardNo: userFormData.CustomerPanCardNo?.trim() || "",
  //     };
  //     const donateRes = await placeCustomerDonate(singlePayload).unwrap();
  //     if (!donateRes?.orderNo) {
  //       throw new Error("Donation record was created without an order number.");
  //     }

  //     // 2. Monthly donor record
  //     let customerMonthlyDonorID = 0;
  //     if (isMonthly) {
  //       const startIso = new Date().toISOString();
  //       const monthlyRes = await placeCustomerMonthlyDonor({
  //         customerID: validCustomerID,
  //         customerMonthlyDonorDate: new Date().getDate(),
  //         monthlyDonorID:
  //           customerDonate?.MonthlyDonorID || customerDonate?.NGOFundID || 0,
  //         orderTotalAmount: Number(currentAmount),
  //         tipTotalAmount: tipToPay,
  //         orderTipAmount: tipToPay,
  //         customerMonthlyDonorStartDate: startIso,
  //         customerMonthlyDonorEndDate:
  //           getMonthlyEndDate(monthlyDuration, startIso) || "",
  //         remarksIfAny: userFormData.message || "",
  //         updatedBy: createdByName,
  //         createdBy: createdByName,
  //       }).unwrap();

  //       if (
  //         monthlyRes?.success === false ||
  //         monthlyRes?.orderNo === -1 ||
  //         monthlyRes?.orderNo === "-1" ||
  //         monthlyRes?.CustomerMonthlyDonorID === -1
  //       ) {
  //         throw new Error(
  //           monthlyRes.message || "Failed to save monthly donor record.",
  //         );
  //       }

  //       customerMonthlyDonorID =
  //         monthlyRes?.customerMonthlyDonorID ||
  //         monthlyRes?.CustomerMonthlyDonorID ||
  //         monthlyRes?.data?.customerMonthlyDonorID ||
  //         monthlyRes?.data?.CustomerMonthlyDonorID ||
  //         monthlyRes?.orderNo ||
  //         0;
  //       if (!customerMonthlyDonorID) {
  //         throw new Error("Monthly donor record was created without an ID.");
  //       }
  //     }

  //     // 3. Payment status update
  //     const transactionID = `TXN_${donateRes.orderNo}_${Date.now()}`;
  //     await updatePaymentStatus({
  //       orderNo: donateRes.orderNo,
  //       transactionID,
  //       transactionStatus: "Success",
  //       customerMonthlyDonorID,
  //       updatedBy: createdByName,
  //       createdBy: createdByName,
  //     }).unwrap();
  //     await sendDonationSms({ orderNo: donateRes.orderNo });
  //     // 4. Emails
  //     await sendDonationEmails({
  //       paymentId: transactionID,
  //       orderNo: donateRes.orderNo,
  //       OrderInvoiceNo: donateRes.OrderInvoiceNo || donateRes.orderNo,
  //       OrderNo: donateRes.OrderNo || donateRes.orderNo,
  //       tipAmount: tipToPay,
  //       donationAmount: Number(currentAmount),
  //     });
  //     // 5. Done
  //     toast.success(
  //       isMonthly
  //         ? "Monthly donation placed successfully!"
  //         : "Donation placed successfully!",
  //     );
  //     router.push(
  //       `/thank-you?type=donation&name=${encodeURIComponent(donorName)}&orderNo=${encodeURIComponent(donateRes.orderNo)}`,
  //     );
  //   } catch (err) {
  //     console.error("Donation processing error:", err);
  //     toast.error(
  //       err?.data?.message || err?.message || "Failed to place donation.",
  //     );
  //     setIsProcessingPayment(false);
  //   }
  // };

  const executePlaceOrder = async (customerID, customerName) => {
    paymentFailureEmailSentRef.current = false;
    const validCustomerID = Number(customerID) || 0;
    const createdByName =
      userFormData.CustomerName.trim() || customerName || "Customer";
    const donorName = userFormData.CustomerName.trim();
    setIsProcessingPayment(true);

    const goToFailed = (reason) => {
      window.location.href = `/payment-failed?name=${encodeURIComponent(donorName)}&reason=${encodeURIComponent(reason)}`;
    };

    try {
      const tipToPay = (isMonthly ? tipIncluded : true)
        ? Number(tipVal) || 0
        : 0;
      const totalPayAmount = Number(currentAmount) + tipToPay;

      // 1. Create pending donation record
      const singlePayload = {
        customerID: validCustomerID,
        ngoFundID:
          customerDonate?.NGOFundID || customerDonate?.MonthlyDonorID || 0,
        customerDonateType:
          customerDonate?.CustomerDonateType ||
          (isMonthly ? "Monthly" : "Fund"),
        customerDonateFor: donationTitle,
        orderTotalAmount: Number(currentAmount),
        orderTipAmount: tipToPay,
        OrderTipAmount: tipToPay,
        tipAmount: tipToPay,
        remarksIfAny: userFormData.message || "",
        updatedBy: createdByName,
        createdBy: createdByName,
        isAnonymous: isAnonymous,
        customerFullAddress: userFormData.CustomerFullAddress?.trim() || "",
        customerPanCardNo: userFormData.CustomerPanCardNo?.trim() || "",
      };
      const donateRes = await placeCustomerDonate(singlePayload).unwrap();
      if (!donateRes?.orderNo) {
        throw new Error("Donation record was created without an order number.");
      }

      // 2. Load Razorpay script
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error("Failed to load payment gateway. Please try again.");
      }

      // 3. Create Razorpay order
      const rzpOrderResponse = await fetch(
        `/api/razorpay/order?_t=${Date.now()}`,
        {
          method: "POST",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-cache, no-store, must-revalidate",
          },
          body: JSON.stringify({
            amount: totalPayAmount,
            currency: "INR",
            receipt: String(donateRes.orderNo),
          }),
        },
      );
      const rzpOrderData = await rzpOrderResponse.json();
      if (!rzpOrderData.success || !rzpOrderData.order) {
        throw new Error(
          rzpOrderData.message || "Failed to initialize payment gateway.",
        );
      }

      await updatePaymentID({
        orderNo: donateRes.orderNo,
        paymentID: rzpOrderData.order.id,
        updatedBy: createdByName,
      }).unwrap();

      // 4. Checkout options
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: rzpOrderData.order.amount,
        currency: rzpOrderData.order.currency,
        order_id: rzpOrderData.order.id,
        name: "Donify",
        description: donationTitle || "Donation to NGO",
        image: "/assets/images/logo.png",
        prefill: {
          name: donorName || customerName || "",
          email: userFormData.CustomerEmailID?.trim() || "",
          contact: userFormData.CustomerMobileNo?.trim() || "",
        },
        theme: { color: "#2E7D32" },

        // 5. Payment success
        handler: async function (response) {
          try {
            setIsProcessingPayment(true);

            // 5a. Verify signature
            const verifyRes = await fetch(
              `/api/razorpay/verify?_t=${Date.now()}`,
              {
                method: "POST",
                cache: "no-store",
                headers: {
                  "Content-Type": "application/json",
                  "Cache-Control": "no-cache, no-store, must-revalidate",
                },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              },
            );
            const verifyData = await verifyRes.json();
            if (!verifyData.success) {
              await sendPaymentFailureAlert(
                "Payment verification failed",
                response.razorpay_payment_id,
              );
              toast.error(
                "Payment verification failed. Please contact support.",
              );
              setIsProcessingPayment(false);
              goToFailed("Payment verification failed");
              return;
            }

            // 5b. Monthly donor record (only after verified payment)
            let customerMonthlyDonorID = 0;
            if (isMonthly) {
              const startIso = new Date().toISOString();
              const monthlyRes = await placeCustomerMonthlyDonor({
                customerID: validCustomerID,
                customerMonthlyDonorDate: new Date().getDate(),
                monthlyDonorID:
                  customerDonate?.MonthlyDonorID ||
                  customerDonate?.NGOFundID ||
                  0,
                orderTotalAmount: Number(currentAmount),
                tipTotalAmount: tipToPay,
                orderTipAmount: tipToPay,
                customerMonthlyDonorStartDate: startIso,
                customerMonthlyDonorEndDate:
                  getMonthlyEndDate(monthlyDuration, startIso) || "",
                remarksIfAny: userFormData.message || "",
                updatedBy: createdByName,
                createdBy: createdByName,
              }).unwrap();

              if (
                monthlyRes?.success === false ||
                monthlyRes?.orderNo === -1 ||
                monthlyRes?.orderNo === "-1" ||
                monthlyRes?.CustomerMonthlyDonorID === -1
              ) {
                throw new Error(
                  monthlyRes.message || "Failed to save monthly donor record.",
                );
              }

              customerMonthlyDonorID =
                monthlyRes?.customerMonthlyDonorID ||
                monthlyRes?.CustomerMonthlyDonorID ||
                monthlyRes?.data?.customerMonthlyDonorID ||
                monthlyRes?.data?.CustomerMonthlyDonorID ||
                monthlyRes?.orderNo ||
                0;
              if (!customerMonthlyDonorID) {
                throw new Error(
                  "Monthly donor record was created without an ID.",
                );
              }
            }

            // 5c. Payment status update (after verify)
            await updatePaymentStatus({
              orderNo: donateRes.orderNo,
              transactionID: response.razorpay_payment_id,
              transactionStatus: "Success",
              customerMonthlyDonorID,
              updatedBy: createdByName,
              createdBy: createdByName,
            }).unwrap();
            await sendDonationSms({ orderNo: donateRes.orderNo });
            // 5d. Emails
            await sendDonationEmails({
              paymentId: response.razorpay_payment_id,
              orderNo: donateRes.orderNo,
              OrderInvoiceNo: donateRes.OrderInvoiceNo || donateRes.orderNo,
              OrderNo: donateRes.OrderNo || donateRes.orderNo,
              tipAmount: tipToPay,
              donationAmount: Number(currentAmount),
            });

            // 5e. Done
            toast.success(
              isMonthly
                ? "Monthly donation placed successfully!"
                : "Donation placed successfully!",
            );
            router.push(
              `/thank-you?type=donation&name=${encodeURIComponent(donorName)}&orderNo=${encodeURIComponent(donateRes.orderNo)}`,
            );
          } catch (paymentErr) {
            console.error("Payment post-processing error:", paymentErr);
            toast.error(
              paymentErr?.data?.message ||
                paymentErr?.message ||
                "Payment received, but failed to finalize records. Please contact support.",
            );
            setIsProcessingPayment(false);
          }
        },

        // 6. User closed the popup
        modal: {
          ondismiss: async function () {
            await sendPaymentFailureAlert("Payment was cancelled");
            setIsProcessingPayment(false);
            toast.error("Payment was cancelled.");
            goToFailed("Payment was cancelled");
          },
        },
      };

      const rzp = new window.Razorpay(options);

      // 7. Payment failed inside Razorpay
      rzp.on("payment.failed", async function (failResponse) {
        setIsProcessingPayment(false);
        const failureReason =
          failResponse.error?.description || "Transaction failed";
        await sendPaymentFailureAlert(
          failureReason,
          failResponse.error?.metadata?.payment_id || "",
        );
        toast.error(failureReason);
        goToFailed(failureReason);
      });

      rzp.open();
    } catch (err) {
      console.error("Donation processing error:", err);
      toast.error(
        err?.data?.message || err?.message || "Failed to initiate payment.",
      );
      setIsProcessingPayment(false);
    }
  };

  const syncUserToStore = (customerID) => {
    dispatch(
      updateUser({
        CustomerID: customerID,
        CustomerName: userFormData.CustomerName.trim(),
        CustomerEmailID: userFormData.CustomerEmailID.trim(),
        CustomerMobileNo: userFormData.CustomerMobileNo.trim(),
        CustomerPanCardNo: userFormData.CustomerPanCardNo.trim() || "",
        CustomerFullAddress: userFormData.CustomerFullAddress?.trim() || "",
        CustomerDOB: userFormData.CustomerDOB || "",
        CustomerPincode:
          user?.CustomerPincode ??
          user?.customerPincode ??
          user?.LocationPinCode ??
          "",
        LocationID: userFormData.LocationID || 0,
        IsAnonymous: isAnonymous,
      }),
    );
  };

  const handleProceedToPay = async () => {
    if (citizenship === "foreigner") return;
    // if (!currentAmount || Number(currentAmount) < 100) {
    //   toast.error("Minimum donation amount is ₹100.");
    //   return;
    // }
    const { valid, errors } = validateForm();
    if (!valid) {
      if (errors.CustomerMobileNo) {
        toast.error(errors.CustomerMobileNo);
      } else if (errors.CustomerEmailID) {
        toast.error(errors.CustomerEmailID);
      } else if (errors.CustomerDOB) {
        toast.error(errors.CustomerDOB);
      } else if (errors.CustomerPanCardNo) {
        toast.error(errors.CustomerPanCardNo);
      } else if (errors.CustomerFullAddress) {
        toast.error(errors.CustomerFullAddress);
      } else {
        toast.error("Please fill all required details correctly.");
      }
      return;
    }

    if (isLoggedIn && (user?.CustomerID || user?.customerID)) {
      try {
        await executePlaceOrder(
          user.CustomerID || user.customerID,
          userFormData.CustomerName.trim(),
        );
      } catch (err) {
        toast.error(
          err?.data?.message || err?.message || "Failed to process donation.",
        );
      }
      return;
    }

    try {
      /* Temporarily disabled: account lookup before guest registration.
            const checkRes = await checkLogin({
              customerEmailID:
                userFormData.CustomerMobileNo?.trim() ||
                userFormData.CustomerEmailID?.trim(),
            }).unwrap();
            if (checkRes?.data === "1") {
              toast.error(
                "This account already exists. Please sign in before donating.",
              );
              return;
            }
            if (checkRes?.data === "3") {
              toast.error(
                checkRes?.message || "This contact belongs to an NGO account.",
              );
              return;
            }
            if (checkRes?.data !== "2") {
              toast.error(checkRes?.message || "Failed to check account status.");
              return;
            }
            */

      const customerRegistrationPayload = {
        customerName: userFormData.CustomerName.trim(),
        customerMobileNo: userFormData.CustomerMobileNo.trim(),
        customerEmailID: userFormData.CustomerEmailID.trim(),
        customerPanCardNo: userFormData.CustomerPanCardNo.trim(),
        customerFullAddress: userFormData.CustomerFullAddress.trim(),
        isAnonymous: isAnonymous,
        customerDOB: userFormData.CustomerDOB || "",
        locationID: userFormData.LocationID || 0,
      };
      /* Temporarily disabled: legacy customer signup API.
            const signupRes = await signup({
              CustomerName: customerRegistrationPayload.customerName,
              CustomerMobileNo: customerRegistrationPayload.customerMobileNo,
              CustomerEmailID: customerRegistrationPayload.customerEmailID,
              CustomerPanCardNo: customerRegistrationPayload.customerPanCardNo,
              CustomerFullAddress: customerRegistrationPayload.customerFullAddress,
              IsAnonymous: customerRegistrationPayload.isAnonymous,
              CustomerDOB: customerRegistrationPayload.customerDOB
                ? new Date(customerRegistrationPayload.customerDOB).toISOString()
                : "",
              LocationID: customerRegistrationPayload.locationID,
            }).unwrap();
            const legacyCustomerID =
              signupRes?.customerID ||
              signupRes?.CustomerID ||
              signupRes?.data?.customerID ||
              signupRes?.data?.CustomerID;
            */
      const registerPageRes = await registerCustomerByDonateNowPage(
        customerRegistrationPayload,
      ).unwrap();
      /* Legacy signup response was previously used for this ID.
            const customerID = legacyCustomerID ||
              registerPageRes?.customerID ||
              registerPageRes?.CustomerID ||
              registerPageRes?.data?.customerID ||
              registerPageRes?.data?.CustomerID;
            */
      const customerID =
        registerPageRes?.customerID ||
        registerPageRes?.CustomerID ||
        registerPageRes?.data?.customerID ||
        registerPageRes?.data?.CustomerID;
      if (!registerPageRes?.success && !customerID) {
        throw new Error(
          registerPageRes?.message || "Registration failed. Please try again.",
        );
      }
      if (!customerID) {
        throw new Error(
          "Registration succeeded but no customer ID was returned.",
        );
      }
      await executePlaceOrder(customerID, userFormData.CustomerName.trim());
    } catch (err) {
      toast.error(
        err?.data?.message || err?.message || "Failed to process donation.",
      );
    }
  };

  return (
    <div className="dn-page">
      <main className="dn-main">
        <div className="dn-grid">
          <aside className="dn-aside">
            <div className="dn-campaign-card">
              <div className="dn-campaign-hero">
                {donationImage ? (
                  <Image
                    alt={donationTitle || "Donation Campaign"}
                    className="dn-hero-img"
                    src={donationImage}
                    width={600}
                    height={350}
                  />
                ) : (
                  <img
                    alt="Rural school students gathered with Donify mission"
                    className="dn-hero-img"
                    src="/assets/images/hamburger/ham-pop-img.png"
                  />
                )}
                <div className="dn-hero-overlay"></div>

                <div className="dn-hero-title-area"></div>
              </div>

              <div className="dn-campaign-content">
                <div className="dn-milestones">
                  <h3 className="dn-milestones-title">
                    Verified Direct Outcomes
                  </h3>
                  <div className="dn-milestone-list">
                    <div className="dn-milestone-item">
                      <div className="dn-milestone-icon dn-icon-orange">
                        <span className="material-symbols-outlined">
                          <img
                            src="/assets/images/donate-now/Container.svg"
                            alt=""
                          />
                        </span>
                      </div>
                      <div className="dn-milestone-text">
                        <p className="dn-milestone-heading">
                          {donationTitle || ""}
                        </p>
                        <p className="dn-milestone-desc">
                          Eligible for 50% Tax Exemption
                        </p>
                      </div>
                    </div>
                    <div className="dn-milestone-item">
                      <div className="dn-milestone-icon dn-icon-orange-light">
                        <span className="material-symbols-outlined">
                          <img src="/assets/images/rupee.svg" alt="" />
                        </span>
                      </div>
                      <div className="dn-milestone-text">
                        <div className="donation-amount">
                          <span>Donation Amount</span> ₹{" "}
                          {currentAmount.toLocaleString("en-IN")}
                        </div>
                        <div className="tip-amount">
                          <span>
                            + Tip{" "}
                            {!customTipAmount && tipPercent !== null
                              ? `(${tipPercent}%)`
                              : ""}
                          </span>{" "}
                          ₹ {tipVal.toLocaleString("en-IN")}
                        </div>
                        <div className="total-amount">
                          <span>Total</span> ₹ {total.toLocaleString("en-IN")}{" "}
                          {isMonthly ? " / M" : ""}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          <section className="dn-checkout">
            <div className="dn-checkout-card">
              <div className="donor-details">
                <div className="dn-checkout-header">
                  <div className="colA">
                    <h2 className="dn-checkout-title">
                      Donor <span>Details</span>
                    </h2>
                  </div>
                </div>

                <div className="nationalism">
                  <div className="dn-citizenship-toggles">
                    <button
                      type="button"
                      className={`dn-citizenship-btn ${citizenship === "indian" ? "active" : ""}`}
                      onClick={() => setCitizenship("indian")}
                    >
                      <span className="dn-radio">
                        <span className="dn-radio-inner"></span>
                      </span>
                      <span>Indian National</span>
                    </button>
                    <button
                      type="button"
                      className={`dn-citizenship-btn ${citizenship === "foreigner" ? "active" : ""}`}
                      onClick={() => setCitizenship("foreigner")}
                    >
                      <span className="dn-radio">
                        <span className="dn-radio-inner"></span>
                      </span>
                      <span>Foreign National</span>
                    </button>
                  </div>

                  {citizenship === "indian" && (
                    <span className="dn-tax-badge">
                      Eligible for 50% Tax Exemption
                    </span>
                  )}
                </div>

                {citizenship === "indian" && (
                  <div className="form-sec">
                    <form
                      action=""
                      className="form form-grid"
                      onSubmit={(e) => e.preventDefault()}
                    >
                      <div className="form-group full-name-feild label-up">
                        <input
                          type="text"
                          name="CustomerName"
                          className="form-control"
                          id="CustomerName"
                          placeholder="Rohan Sharma"
                          value={userFormData.CustomerName}
                          onChange={(e) =>
                            handleUserFormInput("CustomerName", e.target.value)
                          }
                          onBlur={() => handleFieldBlur("CustomerName")}
                        />
                        <label htmlFor="CustomerName">
                          Full Name<span className="c-primary">*</span>
                        </label>
                        {userFormErrors.CustomerName && (
                          <span className="error-message">
                            {userFormErrors.CustomerName}
                          </span>
                        )}
                        <label className="dn-checkbox-group donation-anonymous">
                          <input
                            type="checkbox"
                            checked={isAnonymous === 1}
                            onChange={(e) =>
                              setIsAnonymous(e.target.checked ? 1 : 0)
                            }
                          />
                          <span>Make my donation anonymous</span>
                        </label>
                      </div>

                      {/* Email */}
                      <div className="form-group with-checkbox label-up">
                        <input
                          type="email"
                          name="CustomerEmailID"
                          className="form-control"
                          id="CustomerEmailID"
                          placeholder="rohan.sharma@gmail.com"
                          value={userFormData.CustomerEmailID}
                          disabled={isLoggedIn}
                          onChange={(e) =>
                            handleUserFormInput(
                              "CustomerEmailID",
                              e.target.value,
                            )
                          }
                          onBlur={() => handleFieldBlur("CustomerEmailID")}
                        />
                        <label htmlFor="CustomerEmailID">
                          Email<span className="c-primary">*</span>
                        </label>
                        {userFormErrors.CustomerEmailID && (
                          <span className="error-message">
                            {userFormErrors.CustomerEmailID}
                          </span>
                        )}
                      </div>

                      {/* Phone */}
                      <div className="form-group with-checkbox phone-wrap label-up">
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
                          maxLength={10}
                          placeholder="9876543210"
                          value={userFormData.CustomerMobileNo}
                          disabled={isLoggedIn}
                          onChange={(e) =>
                            handleUserFormInput(
                              "CustomerMobileNo",
                              e.target.value,
                            )
                          }
                          onBlur={() => handleFieldBlur("CustomerMobileNo")}
                        />
                        <label htmlFor="CustomerMobileNo">
                          Phone<span className="c-primary">*</span>
                        </label>
                        {userFormErrors.CustomerMobileNo && (
                          <span className="error-message">
                            {userFormErrors.CustomerMobileNo}
                          </span>
                        )}
                        {/* <div className="dn-checkbox-group donation-anonymous">
                                                    <figure>
                                                        <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        width="1em"
                                                        height="1em"
                                                        viewBox="0 0 24 24"
                                                        >
                                                        <path d="M0 0h24v24H0z" fill="none" />
                                                        <g fill="none" stroke="#666" strokeWidth="2">
                                                            <circle cx="12" cy="12" r="10" />
                                                            <path strokeLinecap="round" d="M12 7h.01" />
                                                            <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="M10 11h2v5m-2 0h4"
                                                            />
                                                        </g>
                                                        </svg>
                                                    </figure>
                                                    <span>
                                                        Payment updates will be sent on this number
                                                    </span>
                                                    </div> */}
                      </div>

                      {/* Temporarily hidden: DOB field retained for later use.
                                                <div className="form-group label-up dateofbirth">
                                                    <input
                                                    type="date"
                                                    name="CustomerDOB"
                                                    className="form-control"
                                                    id="CustomerDOB"
                                                    max={new Date().toISOString().split("T")[0]}
                                                    value={userFormData.CustomerDOB}
                                                    onChange={(e) =>
                                                        handleUserFormInput("CustomerDOB", e.target.value)
                                                    }
                                                    onBlur={() =>
                                                        setUserFormErrors((prev) => ({
                                                        ...prev,
                                                        CustomerDOB: getDOBValidationError(
                                                            userFormData.CustomerDOB,
                                                            { required: true },
                                                        ),
                                                        }))
                                                    }
                                                    />
                                                    <label htmlFor="CustomerDOB">
                                                    Date of Birth<span className="c-primary">*</span>
                                                    </label>
                                                    {userFormErrors.CustomerDOB && (
                                                    <span className="error-message">
                                                        {userFormErrors.CustomerDOB}
                                                    </span>
                                                    )}
                                                </div>
                                                */}

                      {/* Pan number field */}
                      <div className="form-group with-checkbox pan-num-feild label-up">
                        <input
                          type="text"
                          name="CustomerPanCardNo"
                          className="form-control"
                          id="CustomerPanCardNo"
                          autoComplete="off"
                          maxLength={10}
                          placeholder="AAAPZ1234C"
                          value={userFormData.CustomerPanCardNo || ""}
                          onChange={(e) =>
                            handleUserFormInput(
                              "CustomerPanCardNo",
                              e.target.value,
                            )
                          }
                        />
                        <label htmlFor="CustomerPanCardNo">
                          PAN Number
                          {isPanMandatory && (
                            <span className="c-primary">*</span>
                          )}
                          {isPanMandatory
                            ? " (REQUIRED FOR 80G)"
                            : " (OPTIONAL)"}
                        </label>

                        {userFormErrors.CustomerPanCardNo && (
                          <span className="error-message">
                            {userFormErrors.CustomerPanCardNo}
                          </span>
                        )}
                        {isPanVerifying && (
                          <span
                            className="error-message"
                            style={{ color: "#666" }}
                          >
                            Verifying PAN...
                          </span>
                        )}
                        {isPanVerified && (
                          <span
                            className="error-message"
                            style={{ color: "#2e7d32" }}
                          >
                            PAN verified
                            {panVerifiedName ? `: ${panVerifiedName}` : ""}
                          </span>
                        )}
                        <p
                          className="dn-checkbox-group pan-note checkbox-label"
                          style={{
                            fontSize: "10px",
                            marginTop: "6px",
                            color: "#4a453f",
                            gap: "4px",
                          }}
                        >
                          Note:
                          <i>
                            {" "}
                            A valid PAN is required to claim 80G tax
                            benefit.{" "}
                          </i>
                        </p>
                      </div>

                      <div className="form-group with-checkbox label-up full">
                        <input
                          type="text"
                          name="CustomerFullAddress"
                          className="form-control"
                          id="CustomerFullAddress"
                          placeholder="123 Main St, Delhi, Delhi - 110001"
                          value={userFormData.CustomerFullAddress}
                          onChange={(e) =>
                            handleUserFormInput(
                              "CustomerFullAddress",
                              e.target.value,
                            )
                          }
                          onBlur={() => handleFieldBlur("CustomerFullAddress")}
                        />
                        <label htmlFor="CustomerFullAddress">
                          Address<span className="c-primary">*</span>
                        </label>
                        {userFormErrors.CustomerFullAddress && (
                          <span className="error-message">
                            {userFormErrors.CustomerFullAddress}
                          </span>
                        )}
                      </div>
                    </form>

                    {/* <p style={{ fontSize: "11px", opacity: "0.7", marginTop: "6px" }} >
                                            Note: <i>A valid PAN is required to claim 80G tax benefit.</i>
                                        </p> */}

                    <label className="dn-checkbox-group g-checkbox">
                      <input
                        type="checkbox"
                        checked={whatsappConsent}
                        onChange={(e) => setWhatsappConsent(e.target.checked)}
                      />
                      <span>Send my 80G tax exemption receipt</span>
                    </label>
                  </div>
                )}
              </div>

              {citizenship === "indian" && (
                <div className="donation-amount">
                  <div className="dn-section">
                    <div className="dn-section-header dn-amount-header">
                      <div>
                        <h3 className="dn-section-title">
                          Donation <span>Amount</span>
                        </h3>
                        <p className="dn-section-desc">Choose an Amount</p>
                      </div>
                    </div>
                    {isMonthly && (
                      <div className="dn-tip-grid">
                        {monthlyDurationOptions.map((duration) => (
                          <button
                            key={duration.value}
                            type="button"
                            className={`dn-tip-btn ${duration.value === monthlyDuration ? "active" : ""}`}
                            onClick={() => setMonthlyDuration(duration.value)}
                          >
                            {duration.label}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="dn-amount-grid">
                      {amounts.map((amt) => (
                        <button
                          key={amt.value}
                          type="button"
                          className={`dn-amount-btn ${(selectedAmount === amt.value && !customAmount) || (!selectedAmount && !customAmount && amt.popular) ? "active" : ""}`}
                          onClick={() => {
                            setSelectedAmount(amt.value);
                            setCustomAmount("");
                          }}
                        >
                          {amt.popular && (
                            <span className="dn-amount-popular">Popular</span>
                          )}
                          <div className="dn-amount-value">
                            ₹ {amt.value.toLocaleString("en-IN")}
                          </div>
                        </button>
                      ))}
                    </div>
                    <div className="dn-custom-amount">
                      <span className="dn-custom-label">Custom Amount (₹)</span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        placeholder="Or enter other amount (₹ 7,500)"
                        value={formatIndianNumber(customAmount)}
                        maxLength={11}
                        onChange={(e) => {
                          // commas hata ke sirf digits rakho, max 7 digits
                          const raw = e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 11);
                          setCustomAmount(raw);
                          setSelectedAmount(null);
                        }}
                      />
                    </div>
                  </div>

                  <div className="dn-section">
                    <div className="dn-section-header">
                      <div>
                        <h3 className="dn-section-title">
                          Platform Support Fees (Tip)
                        </h3>
                        <p className="dn-section-desc">
                          100% optional! Your tip helps us keep Donify running
                          smoothly
                        </p>
                      </div>
                      <span className="dn-tip-preview">
                        ₹{tipVal.toLocaleString("en-IN")}{" "}
                        {!customTipAmount &&
                          tipPercent !== null &&
                          `(${tipPercent}%)`}
                      </span>
                    </div>
                    <div
                      className="dn-tip-grid"
                      style={{
                        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                      }}
                    >
                      {[3, 6, 9, 10].map((tip) => (
                        <button
                          key={tip}
                          type="button"
                          className={`dn-tip-btn ${tipPercent === tip && !customTipAmount ? "active" : ""}`}
                          onClick={() => {
                            setTipPercent(tip);
                            setCustomTipAmount("");
                          }}
                        >
                          {tip}%
                        </button>
                      ))}
                    </div>
                    {isMonthly && (
                      <label className="dn-checkbox-group dn-tip-monthly-checkbox">
                        <input
                          type="checkbox"
                          checked={tipIncluded}
                          onChange={(e) => setTipIncluded(e.target.checked)}
                        />
                        <span>
                          Include this tip until I stop my monthly donation
                        </span>
                      </label>
                    )}
                    <div
                      className="dn-custom-amount"
                      style={{ marginTop: "0.75rem" }}
                    >
                      <span className="dn-custom-label">Custom Amount (₹)</span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        placeholder="Or enter other amount (₹ 500)"
                        value={formatIndianNumber(customTipAmount)}
                        maxLength={11}
                        onChange={(e) => {
                          const raw = e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 11);
                          setCustomTipAmount(raw);
                          setTipPercent(null);
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {citizenship === "foreigner" && (
                <div className="dn-fcra-notice">
                  <h3 className="dn-fcra-title">
                    Thank You for Your Generosity
                  </h3>
                  <p className="dn-fcra-desc">
                    We are deeply touched by your willingness to support our
                    cause. Unfortunately, as per the Foreign Contribution
                    (Regulation) Act, 2010 (FCRA), we are currently{" "}
                    <strong>
                      unable to accept donations from foreign nationals.
                    </strong>
                  </p>
                  <p className="dn-fcra-sub">
                    Your kind thoughts mean the world to us. We encourage you to
                    spread the word and support our mission in other ways. Thank
                    you for reaching out!
                  </p>
                  <div className="dn-fcra-actions">
                    <button
                      type="button"
                      className="dn-btn-share"
                      onClick={() => {
                        const donateType =
                          customerDonate?.CustomerDonateType || type;
                        let shareUrl = window.location.href;

                        if (donateType === "Monthly") {
                          shareUrl = `${window.location.origin}/donate/${Url}`;
                        } else if (donateType === "Fund") {
                          shareUrl = `${window.location.origin}/donate-now/${Url}`;
                        }

                        navigator.clipboard?.writeText(shareUrl);
                        toast.success("Campaign link copied to clipboard!");
                      }}
                    >
                      <span className="material-symbols-outlined">
                        <img
                          src="/assets/images/donate-now/share.svg"
                          alt="ico"
                        />
                      </span>{" "}
                      Share This Cause
                    </button>
                    <button
                      type="button"
                      className="dn-btn-switch"
                      onClick={() => setCitizenship("indian")}
                    >
                      I am an Indian Citizen / Passport Holder
                    </button>
                  </div>
                </div>
              )}

              {citizenship === "indian" && (
                <div className="dn-checkout-footer">
                  <div className="dn-total-box">
                    <div>
                      <span className="dn-total-label">
                        Total <span>Donation</span>
                      </span>
                      <span className="dn-total-note">
                        {isMonthly
                          ? "Billed monthly until paused"
                          : "One-time payment"}
                      </span>
                    </div>
                    <div className="dn-total-right">
                      <span className="dn-total-value">
                        ₹ {total.toLocaleString("en-IN")}
                        {isMonthly ? " / M" : ""}
                      </span>
                      <span className="dn-total-breakdown">
                        (Base ₹{currentAmount.toLocaleString("en-IN")} + Tip ₹
                        {tipVal.toLocaleString("en-IN")})
                      </span>
                    </div>
                  </div>
                  <label className="dn-checkbox-group">
                    <input
                      type="checkbox"
                      checked={sendUpdates}
                      onChange={(e) => setSendUpdates(e.target.checked)}
                    />
                    <span>
                      Send me updates and notifications via Email/WhatsApp
                    </span>
                  </label>
                  <button
                    type="button"
                    className="dn-pay-btn"
                    disabled={citizenship === "foreigner" || isSubmitting}
                    onClick={handleProceedToPay}
                  >
                    <span>
                      {citizenship === "foreigner" ? (
                        "Not Available for Foreign Donors"
                      ) : isSubmitting ? (
                        <>
                          <Loading show={true} />
                          Processing...
                        </>
                      ) : (
                        `Proceed to Pay ₹ ${total.toLocaleString("en-IN")}${isMonthly ? " / Month" : ""}`
                      )}
                    </span>
                  </button>
                  <div className="dn-trust-guarantees">
                    <span>
                      <span className="material-symbols-outlined icon teal">
                        <img
                          src="/assets/images/donate-now/lock.svg"
                          alt="ico"
                        />
                      </span>
                      100% Secure Transaction
                    </span>
                    <span>
                      <span className="material-symbols-outlined icon brand">
                        <img
                          src="/assets/images/donate-now/recipt.svg"
                          alt="ico"
                        />
                      </span>
                      Instant Donation Receipt
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

const DonateNowPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <DonateNowContent />
    </Suspense>
  );
};
export default DonateNowPage;
