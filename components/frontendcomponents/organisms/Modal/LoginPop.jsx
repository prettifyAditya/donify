"use client";
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useModalStore } from "@/store/modelStore";
import { useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { useEmailSender } from "@/utils/email";
import {
  PAN_REGEX,
  PAN_VERIFY_DELAY_MS,
  getDOBValidationError,
  verifyPAN,
} from "@/utils/panVerification";
import {
  useCheckLoginMutation,
  useSignupMutation,
  useLoginwithotpMutation,
  useLazyGetLocationPageByPincodeQuery,
  useLazyGetCustomerByIDQuery,
} from "@/store/backendSlice/customerAPISlice";
import { login } from "@/store/slices/authSlice";
import toast from "react-hot-toast";
import Loader from "../../atoms/Loader";
import CustomDatePicker from "../../atoms/CustomDatePicker";
// import Loading from "@/app/loading";

const nameRegex = /^[A-Za-z\s]{2,}$/;
const looksLikeEmail = (value) => /[a-zA-Z@]/.test(value);
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAN_REQUIRED = false;
const OTP_EXPIRY_MS = 5 * 60 * 1000;

const generateOtp = () => {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(1000 + (arr[0] % 9000));
};

const onlyDigits = (value, max = 10) => value.replace(/\D/g, "").slice(0, max);

// Removes the "+91 " prefix so APIs receive only the 10-digit number
const stripCountryCode = (value) => value.replace(/^\+91\s?/, "");

const LoginPop = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const isOpen = useModalStore((state) => state.isLoginOpen);
  const closeLogin = useModalStore((state) => state.closeLogin);
  const openEnrollNGO = useModalStore((state) => state.openEnrollNGO);
  const { sendEmail } = useEmailSender();

  const [checkLogin, { isLoading: isCheckingLogin }] = useCheckLoginMutation();
  const [signup, { isLoading: isSigningUp }] = useSignupMutation();
  const [verifyOtp, { isLoading: isVerifyingOtpApi }] =
    useLoginwithotpMutation();
  const [triggerGetLocation, { isFetching: isFetchingLocation }] =
    useLazyGetLocationPageByPincodeQuery();
  const [triggerGetCustomerByID] = useLazyGetCustomerByIDQuery();
  const otpRef = useRef({ code: "", expiresAt: 0 });
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  useEffect(() => {
    let timerId;
    if (resendTimer > 0) {
      timerId = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timerId) clearInterval(timerId);
    };
  }, [resendTimer]);

  const isLoading =
    isCheckingLogin || isSigningUp || isVerifyingOtpApi || isSendingOtp;
  const [multipleAccounts, setMultipleAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [showOTP, setShowOTP] = useState(false);
  const [isSignUp, setIsSignUp] = useState(0);
  const [identifierType, setIdentifierType] = useState(null);
  const [mobileNo, setMobileNo] = useState("");
  const [formError, setFormError] = useState("");

  const inputsSingUpOTPRef = useRef([]);
  const [signupOtpError, setSignupOtpError] = useState("");
  const [isSignupOtpVerified, setIsSignupOtpVerified] = useState(false);
  const loginOtpRefs = useRef([]);
  const [loginOtp, setLoginOtp] = useState(["", "", "", ""]);
  const [loginOtpError, setLoginOtpError] = useState("");

  const [formErrors, setFormErrors] = useState({});
  const [isPanVerified, setIsPanVerified] = useState(false);
  const [isPanVerifying, setIsPanVerifying] = useState(false);
  const [panVerifiedName, setPanVerifiedName] = useState("");
  const panReqRef = useRef(0);
  const [formData, setFormData] = useState({
    customerName: "",
    customerMobileNo: "",
    customerEmailID: "",
    customerPanCardNo: "",
    customerFullAddress: "",
    customerDOB: "",
    pincode: "",
    locationID: 0,
    stateName: "",
    cityName: "",
  });
  const [pincodeError, setPincodeError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setResendTimer(0);
      panReqRef.current++;
      setIsPanVerified(false);
      setIsPanVerifying(false);
      setPanVerifiedName("");
    }
  }, [isOpen]);

  // useEffect(() => {
  //     const inputBoxes = document.querySelectorAll(".form-control");
  //     const handleFocus = function () {
  //         this.closest(".form-group")?.classList.add("active");
  //         this.classList.add("valid");
  //     };
  //     const handleBlur = function () {
  //         if (!this.value.trim()) {
  //             this.closest(".form-group")?.classList.remove("active");
  //             this.classList.remove("valid");
  //         }
  //     };
  //     inputBoxes.forEach((inputBox) => {
  //         inputBox.addEventListener("focus", handleFocus);
  //         inputBox.addEventListener("blur", handleBlur);
  //         if (inputBox.value.trim()) {
  //             inputBox.closest(".form-group")?.classList.add("active");
  //             inputBox.classList.add("valid");
  //         }
  //     });
  //     return () => {
  //         inputBoxes.forEach((inputBox) => {
  //             inputBox.removeEventListener("focus", handleFocus);
  //             inputBox.removeEventListener("blur", handleBlur);
  //         });
  //     };
  // }, [isSignUp, showOTP, isSignupOtpVerified]);

  const moveNext = (e, index) => {
    const otpInputs = document.querySelectorAll(".otp-box input");
    const value = e.target.value;
    if (value.length === 1 && index < otpInputs.length - 1) {
      otpInputs[index + 1].focus();
    }
    if (e.key === "Backspace" && index > 0) {
      otpInputs[index - 1].focus();
      otpInputs[index - 1].value = "";
    }
  };

  const parseIdentifier = (rawInput) => {
    const value = rawInput.trim();
    const rawValue = value.replace(/^\+91\s?/, "");
    if (looksLikeEmail(rawValue)) {
      const email = rawValue.toLowerCase().slice(0, 100);
      if (!emailRegex.test(email)) {
        return {
          type: "email",
          value: email,
          error: "Please enter a valid email address.",
        };
      }
      return { type: "email", value: email, error: null };
    }
    const digits = rawValue.replace(/\D/g, "").slice(0, 10);
    if (digits.length !== 10 || !/^[6-9]\d{9}$/.test(digits)) {
      return {
        type: "phone",
        value: digits,
        error: "Please enter a valid 10-digit mobile number.",
      };
    }
    return { type: "phone", value: `+91 ${digits}`, error: null };
  };

  const handleMobileChange = (e) => {
    const { value, error } = parseIdentifier(e.target.value);
    setMobileNo(value);
    setFormError(error || "");
  };

  const sendOtp = async (type, value) => {
    const code = generateOtp();
    setIsSendingOtp(true);
    try {
      if (type === "email") {
        const result = await sendEmail("otp", value, { otp: code }, "");
        if (!result.success) {
          toast.error("Failed to send OTP. Please try again.");
          return false;
        }
        otpRef.current = { code, expiresAt: Date.now() + OTP_EXPIRY_MS };
        toast.success("OTP sent to your email.");
        setResendTimer(60);
        return true;
      } else {
        const digits = value.replace(/\D/g, "").slice(-10);
        const res = await fetch("/api/send-sms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: digits, otp: code }),
        });
        const data = await res.json();
        if (!data.success) {
          toast.error(
            data.message || "Failed to send SMS OTP. Please try again.",
          );
          return false;
        }
        otpRef.current = { code, expiresAt: Date.now() + OTP_EXPIRY_MS };
        toast.success("OTP sent to your mobile number.");
        setResendTimer(60);
        return true;
      }
    } catch (err) {
      console.error("sendOtp error:", err);
      toast.error("Failed to send OTP. Please try again.");
      return false;
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    setLoginOtp(["", "", "", ""]);
    setLoginOtpError("");
    await sendOtp(identifierType, mobileNo);
    loginOtpRefs.current[0]?.focus();
  };

  const handleResendSignupOtp = async () => {
    inputsSingUpOTPRef.current.forEach((i) => {
      if (i) i.value = "";
    });
    setSignupOtpError("");
    await sendOtp(identifierType, mobileNo);
    inputsSingUpOTPRef.current[0]?.focus();
  };

  const handleModelChange = async () => {
    const input = mobileNo.trim();
    if (!input) {
      setFormError("Please enter your phone no. / email id.");
      return;
    }
    const { type, value, error } = parseIdentifier(input);
    if (error) {
      setFormError(error);
      return;
    }
    setIdentifierType(type);
    // API gets the number without +91
    const payload = {
      customerEmailID: type === "phone" ? stripCountryCode(value) : value,
    };
    try {
      const res = await checkLogin(payload).unwrap();

      if (res?.data === "2") {
        setFormError("");
        // Fresh signup: OTP must be verified again before fields are shown
        setIsSignupOtpVerified(false);
        setSignupOtpError("");
        setFormErrors({});
        setFormData((prev) => ({
          ...prev,
          customerName: "",
          customerMobileNo: type === "phone" ? value : "",
          customerEmailID: type === "email" ? value : "",
          customerPanCardNo: "",
          customerFullAddress: "",
          customerDOB: "",
          pincode: "",
          locationID: 0,
          stateName: "",
          cityName: "",
        }));
        if (!(await sendOtp(type, value))) return;
        setIsSignUp(1);
        return;
      }

      if (res?.data === "3") {
        toast.error(
          res?.message ||
          "This email or mobile number is already registered as an NGO. Please login as NGO.",
        );
        closeLogin();
        setTimeout(() => {
          openEnrollNGO();
        }, 500);
        return;
      }

      if (!res?.success && res?.data !== "1") {
        toast.error(res?.message || "Something went wrong.");
        return;
      }
      if (!(await sendOtp(type, value))) return;
      setShowOTP(true);
      setFormError("");
    } catch (err) {
      if (err?.data?.success === false && err?.data?.data === "2") {
        toast.error("Email or mobile already registered but inactive.");
        return;
      }
      if (err?.data?.success === false && err?.data?.data === "3") {
        toast.error(
          err?.data?.message ||
          "This email or mobile number is already registered as an NGO. Redirecting to Enroll Now...",
        );
        closeLogin();
        router.push("/enroll-your-ngo");
        return;
      }
      toast.error(err?.data?.message || "Something went wrong.");
    }
  };

  const verifyIdentifierOtp = (code) =>
    code === otpRef.current.code && Date.now() < otpRef.current.expiresAt;

  // const loginAndDispatch = async (type, value) => {
  //     const payload = type === "email" ? { customerEmailID: value, customerMobileNo: "" } : { customerEmailID: "", customerMobileNo: stripCountryCode(value) };
  //     const res = await verifyOtp(payload).unwrap();
  //     console.log("loginAndDispatch response:", res);
  //     if (!res?.success || !res?.data) {
  //         throw new Error(res?.message || "Login failed. Please try again.");
  //     }
  //     if(res.data.length > 1){
  //         alert("Multiple accounts found. Please contact support.");
  //     }
  //     else if(res.data.length === 1) {
  //         dispatch(login({ user: res.data, loginMethod: type }));
  //         return res.data;
  //     }
  //     else{
  //         throw new Error("Invalid login credentials.");
  //     }
  // };
  const loginAndDispatch = async (type, value) => {
    const payload =
      type === "email"
        ? { customerEmailID: value, customerMobileNo: "" }
        : { customerEmailID: "", customerMobileNo: stripCountryCode(value) };
    const res = await verifyOtp(payload).unwrap();
    if (!res?.success || !res?.data) {
      throw new Error(res?.message || "Login failed. Please try again.");
    }
    if (res.data.length > 1) {
      setMultipleAccounts(res.data);
      setSelectedAccount(null);
      return {
        multipleAccounts: true,
        accounts: res.data,
      };
    }
    // Single account
    if (res.data.length === 1) {
      const accountData = res.data[0];
      const accountId = accountData.CustomerID ?? accountData.CustomerId ?? accountData.customerID;

      // Fetch full customer profile
      let fullUser = accountData;
      if (accountId) {
        try {
          const profileRes = await triggerGetCustomerByID(accountId).unwrap();
          if (profileRes?.success && profileRes?.data) {
            fullUser = profileRes.data;
          }
        } catch (err) {
          console.error("Failed to fetch full profile for single account:", err);
        }
      }

      dispatch(
        login({
          user: fullUser,
          accounts: res.data,
          loginMethod: type,
        }),
      );
      return {
        multipleAccounts: false,
        account: fullUser,
      };
    }
    throw new Error("Invalid login credentials.");
  };

  const handleSignupOtpChange = (e) => {
    e.target.value = onlyDigits(e.target.value, 1);
    const otpValue = inputsSingUpOTPRef.current
      .map((i) => i?.value || "")
      .join("");
    if (otpValue.length > 3) {
      if (verifyIdentifierOtp(otpValue)) {
        setSignupOtpError("");
        setIsSignupOtpVerified(true);
      } else {
        toast.error("Invalid OTP.");
        setSignupOtpError("Wrong OTP");
        setIsSignupOtpVerified(false);
      }
    } else {
      setSignupOtpError("Enter 4 Digit OTP");
    }
  };

  const handleSignupInput = (field, value) => {
    const fieldMap = {
      CustomerName: "customerName",
      customerMobileNo: "customerMobileNo",
      customerEmailID: "customerEmailID",
      customerPanCardNo: "customerPanCardNo",
      customerFullAddress: "customerFullAddress",
      customerDOB: "customerDOB",
    };
    const formField = fieldMap[field] || field;
    if (formField === "customerPanCardNo") {
      value = value.toUpperCase().slice(0, 10);
    }
    if (
      ["customerPanCardNo", "customerName", "customerDOB"].includes(formField)
    ) {
      panReqRef.current++;
      setIsPanVerified(false);
      setIsPanVerifying(false);
      setPanVerifiedName("");
      setFormErrors((prev) => ({ ...prev, customerPanCardNo: "" }));
    }
    setFormData((prev) => ({
      ...prev,
      [formField]: value,
    }));
    if (formErrors[formField]) {
      setFormErrors((prev) => ({
        ...prev,
        [formField]: "",
      }));
    }
  };

  const verifyPanCard = async (panValue) => {
    if (!PAN_REGEX.test(panValue)) return;
    const name = formData.customerName.trim();
    const dob = formData.customerDOB;
    if (!name || !dob) return;
    const pan = panValue.trim().toUpperCase();

    const reqId = ++panReqRef.current;
    setIsPanVerifying(true);
    setFormErrors((prev) => ({ ...prev, customerPanCardNo: "" }));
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
        setFormErrors((prev) => ({
          ...prev,
          customerPanCardNo: data.message || "PAN verification failed.",
        }));
        toast.error(data.message || "PAN verification failed.");
      }
    } catch {
      if (reqId !== panReqRef.current) return;
      setIsPanVerified(false);
      setPanVerifiedName("");
      setFormErrors((prev) => ({
        ...prev,
        customerPanCardNo:
          "Verification service unavailable. Please try again.",
      }));
    } finally {
      if (reqId === panReqRef.current) setIsPanVerifying(false);
    }
  };

  useEffect(() => {
    const pan = formData.customerPanCardNo.trim();
    const name = formData.customerName.trim();
    if (!isSignupOtpVerified || isPanVerified) return;
    if (
      !PAN_REGEX.test(pan) ||
      !nameRegex.test(name) ||
      getDOBValidationError(formData.customerDOB, {
        required: true,
        minAge: 18,
        maxAge: 120,
      })
    ) {
      return;
    }

    const timer = setTimeout(() => verifyPanCard(pan), PAN_VERIFY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [
    formData.customerPanCardNo,
    formData.customerName,
    formData.customerDOB,
    isSignupOtpVerified,
    isPanVerified,
  ]);

  // ---- Pincode -> Location lookup ----
  const handlePincodeChange = async (e) => {
    const digits = onlyDigits(e.target.value, 6);
    setFormData((prev) => ({
      ...prev,
      pincode: digits,
      locationID: 0,
      stateName: "",
      cityName: "",
    }));
    if (formErrors.pincode) {
      setFormErrors((prev) => ({ ...prev, pincode: "" }));
    }
    setPincodeError("");

    if (digits.length === 6) {
      try {
        const res = await triggerGetLocation(digits).unwrap();
        const loc = res?.location?.[0];
        if (res?.success && loc) {
          setFormData((prev) => ({
            ...prev,
            locationID: loc.LocationID,
            stateName: loc.StateName,
            cityName: loc.CityName,
          }));
          setPincodeError("");
        } else {
          setPincodeError("No location found for this pincode.");
        }
      } catch (err) {
        setPincodeError("Unable to fetch location for this pincode.");
      }
    }
  };

  const handleLoginOtpChange = (e, index) => {
    const digit = onlyDigits(e.target.value, 1);
    setLoginOtp((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (loginOtpError) setLoginOtpError("");
    if (digit && index < loginOtpRefs.current.length - 1) {
      loginOtpRefs.current[index + 1].focus();
    }
  };

  const handleLoginOtpKeyDown = (e, index) => {
    if (e.key === "Backspace" && !loginOtp[index] && index > 0) {
      loginOtpRefs.current[index - 1].focus();
    }
  };

  useEffect(() => {
    const code = loginOtp.join("");
    if (code.length !== 4) return;
    (async () => {
      setLoginOtpError("");
      if (!verifyIdentifierOtp(code)) {
        setLoginOtpError("Invalid OTP. Please try again.");
        toast.error("Invalid OTP. Please try again.");
        setLoginOtp(["", "", "", ""]);
        loginOtpRefs.current[0]?.focus();
        return;
      }
      try {
        const result = await loginAndDispatch(identifierType, mobileNo);
        if (result?.multipleAccounts) {
          // Don't login yet.
          // Show account selection UI.
          return;
        }
        toast.success("Logged in successfully.");
        router.push("/my-dashboard");
        closeLogin();
        //await loginAndDispatch(identifierType, mobileNo);
        //toast.success("Logged in successfully.");
        // router.push("/my-dashboard");
        // closeLogin();
      } catch (err) {
        const msg =
          err?.data?.message ||
          err?.message ||
          "Invalid OTP. Please try again.";
        setLoginOtpError(msg);
        toast.error(msg);
        setLoginOtp(["", "", "", ""]);
        loginOtpRefs.current[0]?.focus();
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loginOtp]);

  const handleCreateAccount = async () => {
    const errors = {};
    const pan = formData.customerPanCardNo.trim().toUpperCase();

    // Customer name
    if (!nameRegex.test(formData.customerName.trim())) {
      errors.customerName = "Please enter a valid name.";
    }

    // Mobile
    if (
      !/^[6-9]\d{9}$/.test(
        formData.customerMobileNo.trim().replace(/^\+91\s?/, ""),
      )
    ) {
      errors.customerMobileNo =
        "Mobile number must be 10 digits and start with 6-9.";
    }

    // Email
    if (!emailRegex.test(formData.customerEmailID.trim())) {
      errors.customerEmailID = "Please enter a valid email id.";
    }

    // DOB validation disabled - optional
    // const dobError = getDOBValidationError(formData.customerDOB, {
    //   required: true,
    //   minAge: 18,
    //   maxAge: 120,
    // });
    // if (dobError) {
    //   errors.customerDOB = dobError;
    // }

    // PAN
    if (!pan) {
      if (PAN_REQUIRED) {
        errors.customerPanCardNo = "Please enter your PAN number.";
      }
    } else if (!PAN_REGEX.test(pan)) {
      errors.customerPanCardNo = "Invalid PAN Card.";
    } else if (!isPanVerified) {
      errors.customerPanCardNo = isPanVerifying
        ? "Please wait for PAN verification to complete."
        : "Please verify your PAN card before submitting.";
    }

    // Full Address
    if (!formData.customerFullAddress.trim()) {
      errors.customerFullAddress = "Please enter your full address.";
    }
    // Pincode / Location
    if (!/^\d{6}$/.test(formData.pincode)) {
      errors.pincode = "Please enter a valid 6-digit pincode.";
    } else if (!formData.locationID) {
      errors.pincode = "Please enter a valid pincode to fetch location.";
    }

    setFormErrors(errors);

    // OTP
    if (!isSignupOtpVerified) {
      setSignupOtpError("Please verify the OTP first.");
      return;
    }

    if (Object.keys(errors).length > 0) {
      return;
    }

    const dobDate = new Date(formData.customerDOB);
    const customerDOB = isNaN(dobDate.getTime()) ? "" : dobDate.toISOString();

    const payload = {
      customerName: formData.customerName.trim(),
      customerMobileNo: formData.customerMobileNo.replace(/\D/g, "").slice(-10),
      customerEmailID: formData.customerEmailID.trim(),
      customerPanCardNo: pan,
      customerFullAddress: formData.customerFullAddress.trim(),
      customerDOB,
      locationID: formData.locationID,
    };

    try {
      const res = await signup(payload).unwrap();
      if (res?.success === true) {
        toast.success(res.message || "Account created successfully.");

        if (payload.customerEmailID) {
          sendEmail("donor_registration", payload.customerEmailID, {
            DonorName: payload.customerName,
            Email: payload.customerEmailID,
            RegistrationDate: new Date().toLocaleDateString("en-IN"),
            DonorID: res.CustomerID,
          });
        }

        try {
          const loginVal =
            identifierType === "email"
              ? payload.customerEmailID
              : payload.customerMobileNo;
          await loginAndDispatch(identifierType, loginVal);
        } catch (loginErr) {
          console.error("Auto-login error after signup:", loginErr);
          const fallbackUser = {
            CustomerID: res.CustomerID,
            CustomerName: payload.customerName,
            CustomerEmailID: payload.customerEmailID,
            CustomerMobileNo: payload.customerMobileNo,
            CustomerPanCardNo: payload.customerPanCardNo,
            LocationID: payload.locationID,
          };
          dispatch(login({ user: fallbackUser, loginMethod: identifierType }));
        }

        closeLogin();
        router.push("/my-dashboard");
        return;
      }
      toast.error(res?.message || "Failed to register customer.");
    } catch (err) {
      toast.error(err?.data?.message || "Something went wrong.");
    }
  };

  const handleBack = (e) => {
    if (e) e.preventDefault();
    setShowOTP(false);
    setLoginOtp(["", "", "", ""]);
    setLoginOtpError("");
  };

  // The "other" contact field on the signup form (opposite of what was used to log in)
  const secondaryField =
    identifierType === "email" ? "customerMobileNo" : "customerEmailID";
  const isPhoneField = secondaryField === "customerMobileNo";

  return (
    <div className={`model login-pop ${isOpen ? "is-open" : ""}`}>
      <button className="close" type="button" onClick={closeLogin}>
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0.75 0.75L23.25 23.25M0.75 23.25L23.25 0.75"
            stroke="black"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div className={`model-body ${showOTP ? "hide-model" : ""}`}>
        <div className="title">
          <div className="icon">
            <div className="logo-wrapper">
              <div className="circle-wrapper">
                <Image
                  className="rotate-infinite-slow"
                  src="/assets/images/logo/logo-donify-circle.svg"
                  width={405}
                  height={372}
                  alt="circle-logo"
                ></Image>
                <Image
                  className="d-donify"
                  src="/assets/images/logo/logo-donify-d.svg"
                  width={121}
                  height={131}
                  alt="d-logo"
                ></Image>
              </div>
            </div>
          </div>
          <h2>Login</h2>
        </div>

        {/* Step 1: enter email / phone */}
        <div className={`form form-grid ${isSignUp === 0 ? "" : "hide-model"}`}>
          <div className={`form-group ${mobileNo ? "label-up" : ""}`}>
            <input
              type="text"
              name="text"
              className="form-control"
              value={mobileNo}
              onChange={handleMobileChange}
            />
            <label htmlFor="text">Enter Email OR Phone no</label>
            {formError && <p className="verify">{formError}</p>}
          </div>
          <div className="sbmt-btn-div">
            <button
              type="button"
              className="btn secondary-btn"
              onClick={handleModelChange}
              disabled={isLoading}
            >
              {isSendingOtp ? (
                <>
                  <Loader show={true} /> SENDING MAIL...
                </>
              ) : isCheckingLogin ? (
                "PLEASE WAIT..."
              ) : (
                "CONTINUE"
              )}
            </button>

            <div className="login-donor-ngo">
              <h4>Are you an NGO?</h4>
              <button
                type="button"
                className="btn secondary-border"
                onClick={() => {
                  closeLogin();
                  // router.push("/enroll-your-ngo");
                  setTimeout(() => {
                    openEnrollNGO();
                  }, 500);
                }}
              >
                Switch to NGO Login
                <span>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="1em"
                    height="1em"
                    viewBox="0 0 24 24"
                  >
                    <path d="M0 0h24v24H0z" fill="none" />
                    <path
                      fill="#173254"
                      fillRule="evenodd"
                      d="M13.483 4.47a.75.75 0 0 1 1.06 0l6.988 7a.75.75 0 0 1 0 1.06l-6.988 7a.75.75 0 0 1-1.061-1.06l5.709-5.719L3 12.762a.75.75 0 0 1-.002-1.5l16.194-.01l-5.711-5.722a.75.75 0 0 1 0-1.06"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              </button>
            </div>
          </div>
        </div>
        {/* Step 2 (new user): OTP first, then signup fields only after OTP is verified */}
        <div
          className={`form form-grid otp-model-body ${isSignUp === 1 ? "" : "hide-model"}`}
        >
          <Link
            href="#"
            className="back-btn-login"
            onClick={(e) => {
              e.preventDefault();
              setIsSignUp(0);
            }}
          >
            <Image
              src="/assets/icon/back-btn.svg"
              width={9}
              height={16}
              alt="back btn"
            ></Image>
            <p>Back</p>
          </Link>

          <div className="form form-grid">
            <div className={`form-group ${mobileNo ? "label-up" : ""}`}>
              <input
                type="text"
                name="text"
                className="form-control"
                value={mobileNo}
                readOnly
                disabled
              />
              <label htmlFor="text">
                {identifierType === "email"
                  ? "Enter Your Email ID"
                  : "Enter Your Phone"}
              </label>
            </div>

            <div className="otp-box">
              {[0, 1, 2, 3].map((i) => (
                <input
                  key={i}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength="1"
                  disabled={isSignupOtpVerified}
                  ref={(el) => (inputsSingUpOTPRef.current[i] = el)}
                  onChange={handleSignupOtpChange}
                  onKeyUp={(e) => moveNext(e, i)}
                />
              ))}
            </div>
            {signupOtpError && <p className="verify">{signupOtpError}</p>}
            {isSignupOtpVerified && <p className="verify">OTP verified</p>}
            {!isSignupOtpVerified && (
              <div className="resend-otp">
                <p>
                  Not received your code?{" "}
                  {resendTimer > 0 ? (
                    <span style={{ color: "#999", marginLeft: "5px" }}>
                      Resend code in {resendTimer}s
                    </span>
                  ) : (
                    <Link
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        handleResendSignupOtp();
                      }}
                    >
                      Resend code
                    </Link>
                  )}
                </p>
              </div>
            )}

            {/* Everything below is rendered ONLY after the OTP is verified */}
            {isSignupOtpVerified && (
              <>
                {/* Name */}
                <div
                  className={`form-group ${formData.customerName ? "label-up" : ""}`}
                >
                  <input
                    type="text"
                    id="CustomerName"
                    name="CustomerName"
                    className="form-control"
                    value={formData.customerName}
                    onChange={(e) =>
                      handleSignupInput("CustomerName", e.target.value)
                    }
                  />
                  <label htmlFor="CustomerName">
                    Enter Your Name<span className="c-primary">*</span>
                  </label>
                  {formErrors.customerName && (
                    <p className="verify">{formErrors.customerName}</p>
                  )}
                </div>

                {/* Secondary contact (phone if they used email, email if they used phone) */}
                <div
                  className={`form-group ${formData[secondaryField] ? "label-up" : ""}`}
                >
                  <input
                    type={isPhoneField ? "tel" : "email"}
                    inputMode={isPhoneField ? "numeric" : "email"}
                    maxLength={isPhoneField ? 10 : 100}
                    id="contact"
                    name="contact"
                    className="form-control"
                    value={formData[secondaryField]}
                    onChange={(e) =>
                      handleSignupInput(
                        secondaryField,
                        isPhoneField
                          ? onlyDigits(e.target.value)
                          : e.target.value,
                      )
                    }
                  />
                  <label htmlFor="contact">
                    {isPhoneField ? "Enter Your Phone" : "Enter Your Email ID"}
                  </label>
                  {(formErrors.customerMobileNo ||
                    formErrors.customerEmailID) && (
                      <p className="verify">
                        {formErrors.customerMobileNo ||
                          formErrors.customerEmailID}
                      </p>
                    )}
                </div>

                {/* PAN */}
                <div
                  className={`form-group ${formData.customerPanCardNo ? "label-up" : ""}`}
                >
                  <input
                    type="text"
                    id="CustomerPanCardNo"
                    name="CustomerPanCardNo"
                    className="form-control"
                    maxLength={10}
                    style={{ textTransform: "uppercase" }}
                    value={formData.customerPanCardNo}
                    onChange={(e) =>
                      handleSignupInput(
                        "customerPanCardNo",
                        e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                      )
                    }
                  />
                  <label htmlFor="CustomerPanCardNo">
                    Enter Your Pan No.{PAN_REQUIRED ? "*" : ""}
                  </label>
                  {formErrors.customerPanCardNo && (
                    <p className="verify">{formErrors.customerPanCardNo}</p>
                  )}
                  {isPanVerifying && <p className="verify">Verifying PAN...</p>}
                  {isPanVerified && (
                    <p className="verify">
                      PAN verified
                      {panVerifiedName ? `: ${panVerifiedName}` : ""}
                    </p>
                  )}
                </div>

                {/* DOB */}
                <div className="form-group label-up">
                  <CustomDatePicker
                    className="form-control p-0 border-0"
                    maxDate={new Date()}
                    value={
                      formData.customerDOB
                        ? new Date(formData.customerDOB)
                        : null
                    }
                    onChange={(date) => {
                      if (date) {
                        const yyyy = date.getFullYear();
                        const mm = String(date.getMonth() + 1).padStart(2, "0");
                        const dd = String(date.getDate()).padStart(2, "0");
                        handleSignupInput("customerDOB", `${yyyy}-${mm}-${dd}`);
                      } else {
                        handleSignupInput("customerDOB", "");
                      }
                    }}
                    placeholder="Enter Your Date of Birth"
                  />
                  {/* <input
                                        type="date"
                                        id="CustomerDOB"
                                        name="CustomerDOB"
                                        className="form-control"
                                        max={new Date().toISOString().split("T")[0]}
                                        value={formData.customerDOB}
                                        onChange={(e) =>
                                            handleSignupInput("customerDOB", e.target.value)
                                        }
                                    /> */}
                  <label htmlFor="CustomerDOB">Enter Your Date of Birth</label>
                  {formErrors.customerDOB && (
                    <p className="verify">{formErrors.customerDOB}</p>
                  )}
                </div>

                {/* Pincode */}
                <div
                  className={`form-group pincode-group ${formData.pincode ? "label-up" : ""}`}
                >
                  <input
                    type="text"
                    id="Pincode"
                    name="Pincode"
                    inputMode="numeric"
                    maxLength={6}
                    className="form-control"
                    value={formData.pincode}
                    onChange={handlePincodeChange}
                  />
                  <label htmlFor="Pincode">
                    Enter Your Pincode<span className="c-primary">*</span>
                  </label>
                  {isFetchingLocation && (
                    <p className="verify">Fetching location...</p>
                  )}
                  {pincodeError && <p className="verify">{pincodeError}</p>}
                  {formErrors.pincode && (
                    <p className="verify verify-second">{formErrors.pincode}</p>
                  )}
                </div>

                {/* State (auto-filled) */}
                <div
                  className={`form-group ${formData.stateName ? "label-up" : ""}`}
                >
                  <input
                    type="text"
                    id="StateName"
                    name="StateName"
                    className="form-control"
                    value={formData.stateName}
                    readOnly
                    disabled
                  />
                  <label htmlFor="StateName">State</label>
                </div>

                {/* City (auto-filled) */}
                <div
                  className={`form-group ${formData.cityName ? "label-up" : ""}`}
                >
                  <input
                    type="text"
                    id="CityName"
                    name="CityName"
                    className="form-control"
                    value={formData.cityName}
                    readOnly
                    disabled
                  />
                  <label htmlFor="CityName">City</label>
                </div>

                {/* Full Address */}
                <div
                  className={`form-group ${formData.customerFullAddress ? "label-up" : ""}`}
                >
                  <input
                    type="text"
                    id="CustomerFullAddress"
                    name="CustomerFullAddress"
                    className="form-control"
                    value={formData.customerFullAddress}
                    onChange={(e) =>
                      handleSignupInput("customerFullAddress", e.target.value)
                    }
                  />
                  <label htmlFor="CustomerFullAddress">
                    Enter Your Full Address<span className="c-primary">*</span>
                  </label>
                  {formErrors.customerFullAddress && (
                    <p className="verify">{formErrors.customerFullAddress}</p>
                  )}
                </div>

                <div className="sbmt-btn-div">
                  <button
                    type="button"
                    className="btn secondary-btn"
                    onClick={handleCreateAccount}
                    disabled={isLoading}
                  >
                    Create Account
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Login OTP screen (existing users) */}
      <div
        className={`model-body otp-model-body ${showOTP ? "" : "hide-model"}`}
      >
        {multipleAccounts?.length === 0 && (
          <>
            <Link href="#" className="back-btn" onClick={handleBack}>
              <Image
                src="/assets/icon/back-btn.svg"
                width={9}
                height={16}
                alt="back btn"
              ></Image>
              <p>Back</p>
            </Link>

            <div className="title">
              <h4>Please enter the OTP sent to</h4>
              <p>{mobileNo}</p>
            </div>

            <div className="form form-grid">
              <div className="otp-box">
                {loginOtp.map((digit, index) => (
                  <input
                    key={index}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength="1"
                    value={digit}
                    disabled={isLoading}
                    ref={(el) => (loginOtpRefs.current[index] = el)}
                    onChange={(e) => handleLoginOtpChange(e, index)}
                    onKeyDown={(e) => handleLoginOtpKeyDown(e, index)}
                  />
                ))}
              </div>
              {loginOtpError && <p className="verify">{loginOtpError}</p>}
            </div>

            <div className="resend-otp">
              <p>
                Not received your code?{" "}
                {resendTimer > 0 ? (
                  <span style={{ color: "#999", marginLeft: "5px" }}>
                    Resend code in {resendTimer}s
                  </span>
                ) : (
                  <Link
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      handleResendOtp();
                    }}
                  >
                    Resend code
                  </Link>
                )}
              </p>
            </div>
          </>
        )}

        {multipleAccounts?.length > 1 && (
          <div className="multiple-account-section">
            <div className="icon">
              <div className="logo-wrapper">
                <div className="circle-wrapper">
                  <Image
                    className="rotate-infinite-slow"
                    src="/assets/images/logo/logo-donify-circle.svg"
                    width={405}
                    height={372}
                    alt="circle-logo"
                  ></Image>
                  <Image
                    className="d-donify"
                    src="/assets/images/logo/logo-donify-d.svg"
                    width={121}
                    height={131}
                    alt="d-logo"
                  ></Image>
                </div>
              </div>
            </div>
            <h3 className="multiple-account-title">Select Your Profile</h3>

            <p className="multiple-account-description">
              Multiple roles linked to <span>{mobileNo}</span>. Choose the dashboard you wish to access now.
            </p>

            <div className="multiple-account-list">
              {multipleAccounts.map((account, index) => {
                const accountId =
                  account.CustomerID ??
                  account.CustomerId ??
                  account.customerID ??
                  index;

                const name =
                  account.CustomerName ??
                  account.CustomerFullName ??
                  account.customerName ??
                  "Customer";

                const email =
                  account.CustomerEmailID ??
                  account.CustomerEmail ??
                  account.customerEmailID ??
                  "";

                const mobile =
                  account.CustomerMobileNo ??
                  account.CustomerMobile ??
                  account.customerMobileNo ??
                  "";

                const handleAccountLogin = async () => {
                  try {
                    // Fetch the full customer profile using CustomerID
                    const res = await triggerGetCustomerByID(accountId).unwrap();
                    const fullCustomerData = res?.success && res?.data ? res.data : account;

                    dispatch(
                      login({
                        user: fullCustomerData,
                        accounts: multipleAccounts,
                        loginMethod: identifierType,
                      })
                    );
                  } catch (err) {
                    console.error("Failed to fetch full profile, using login data:", err);
                    // Fallback: use the account data from the login response
                    dispatch(
                      login({
                        user: account,
                        accounts: multipleAccounts,
                        loginMethod: identifierType,
                      })
                    );
                  }

                  toast.success("Logged in successfully.");

                  router.push("/my-dashboard");
                  closeLogin();
                };

                return (
                  <button
                    type="button"
                    key={accountId}
                    onClick={handleAccountLogin}
                    className="multiple-account-item"
                  >
                    <div className="account-info">
                      <div className="account-name">
                        {name}
                      </div>

                      {email && (
                        <div className="account-email">
                          {email}
                        </div>
                      )}

                      {mobile && (
                        <div className="account-mobile">
                          {mobile}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default LoginPop;
