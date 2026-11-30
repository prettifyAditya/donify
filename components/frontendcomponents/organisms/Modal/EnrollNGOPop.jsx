'use client';
import React, { useEffect, useRef, useState } from 'react'
import Image from "next/image"
import Link from "next/link"
import { useModalStore } from '@/store/modelStore';
import { useDispatch } from 'react-redux';
import { useRouter } from 'next/navigation';
import {
    // useCheckLoginMutation,
    useNgoCheckEmailOrPhoneAlreadyExistsMutation,
    useSaveCustomerMutation,
    useLoginwithotpMutation,
    useLogwithpasswordMutation,
    useForgotPasswordMutation,
    useSaveNewCustomerPushNotificationMutation,
} from "@/store/backendSlice/customerAPISlice";
import { useSaveNGOMutation } from "@/store/backendSlice/ngoAPISlice";
import { login } from "@/store/slices/authSlice";
import toast from 'react-hot-toast';
import { useEmailSender, ADMIN_EMAIL } from "@/utils/email";
import {
    PAN_REGEX,
    PAN_VERIFY_DELAY_MS,
    getDOBValidationError,
    verifyPAN,
} from "@/utils/panVerification";
import Loader from '../../atoms/Loader';
const nameRegex = /^[A-Za-z\s]{2,}$/;
const looksLikeEmail = (value) => /[a-zA-Z@]/.test(value);
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const REGEX = {
    MOBILE: /^\d{10}$/,
    PAN: PAN_REGEX,
    AADHAR: /^\d{12}$/,
    NITI: /^.+$/
};
const REGEX_MESSAGES = {
    MOBILE: "Enter a valid 10-digit mobile number.",
    PAN: "Enter a valid PAN (e.g. ABCDE1234F).",
    AADHAR: "Enter a valid 12-digit Aadhar number.",
    NITI: "Enter a valid Darpan ID (e.g. MH/2015/0123456).",
};
const MIN_AGE_YEARS = 18;
const MAX_AGE_YEARS = 120;
const generateSlug = (text) => (text || "").toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");

const generateOtp = () => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return String(1000 + (arr[0] % 9000));
};

const floatedLabelStyle = {
    position: "absolute",
    top: "-9px",
    left: "12px",
    fontSize: "12px",
    background: "#fff",
    padding: "0 6px",
    color: "#666",
    pointerEvents: "none",
};

const staticLabelStyle = {
    position: "static",
    display: "block",
    marginBottom: "6px",
    fontSize: "12px",
    color: "#666",
};

const styles = {
    formGroup: {
        marginBottom: "0px",
        display: "flex",
        flexDirection: "column",
        position: "relative",
    },
    label: {
        fontSize: "13px",
        fontWeight: "600",
        color: "#333333",
        marginBottom: "6px",
        display: "block",
    },
    input: {
        width: "100%",
        padding: "10px 14px",
        fontSize: "14px",
        color: "#222222",
        backgroundColor: "#fcfcfc",
        border: "1px solid #cccccc",
        borderRadius: "6px",
        outline: "none",
        boxSizing: "border-box",
        transition: "border-color 0.2s ease",
    },
    errorText: {
        color: "#d9534f",
        fontSize: "12px",
        marginTop: "4px",
    },
    sectionHeading: {
        fontSize: "16px",
        fontWeight: "700",
        color: "#0f2a4a",
        marginTop: "20px",
        marginBottom: "14px",
        paddingBottom: "6px",
        borderBottom: "2px solid #eaeaea",
    },
    fileUploadBox: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        padding: "10px 14px",
        border: "1px dashed #0f2a4a",
        borderRadius: "6px",
        backgroundColor: "#f4f7fa",
        cursor: "pointer",
    },
};

const LoginPop = () => {
    const router = useRouter();
    const dispatch = useDispatch();
    const isOpen = useModalStore((state) => state.isEnrollNGOOpen);
    const closeLogin = useModalStore((state) => state.closeEnrollNGO);
    const openLogin = useModalStore((state) => state.openLogin);
    const { sendEmail } = useEmailSender();

    const [isSignUp, setIsSignUp] = useState(0);
    const [isForgotPassword, setIsForgotPassword] = useState(false);
    const [forgotEmail, setForgotEmail] = useState("");
    const [forgotError, setForgotError] = useState("");
    const [forgotSuccess, setForgotSuccess] = useState("");
    const [isForgotLoading, setIsForgotLoading] = useState(false);

    const [showLoginPassword, setShowLoginPassword] = useState(false);
    const [loginIdentifier, setLoginIdentifier] = useState("");
    const [loginPassword, setLoginPassword] = useState("");
    const [loginFormError, setLoginFormError] = useState("");

    // const [checkLogin, { isLoading: isChecking }] = useCheckLoginMutation();
    const [checkNGOEmailOrPhone, { isLoading: isChecking }] =
        useNgoCheckEmailOrPhoneAlreadyExistsMutation();
    const [verifyOtp, { isLoading: isVerifyingOtpApi }] = useLoginwithotpMutation();
    const [logWithPassword, { isLoading: isLoggingIn }] = useLogwithpasswordMutation();
    const [saveCustomer, { isLoading: isSavingCustomer }] = useSaveCustomerMutation();
    const [saveNGO, { isLoading: isSavingNGO }] = useSaveNGOMutation();
    const [forgotPasswordApi, { isLoading: isSubmittingForgotPassword }] = useForgotPasswordMutation();
    const [saveNewCustomerPushNotification] = useSaveNewCustomerPushNotificationMutation();
    const [isUploadingLogo, setIsUploadingLogo] = useState(false);
    const [isSubmittingAccount, setIsSubmittingAccount] = useState(false);
    const [isPanVerified, setIsPanVerified] = useState(false);
    const [isPanVerifying, setIsPanVerifying] = useState(false);
    const [panVerifiedName, setPanVerifiedName] = useState("");
    const panReqRef = useRef(0); // ignores old verify responses if the user changed something meanwhile

    const otpRef = useRef({ code: "", expiresAt: 0 });
    // Remembers what was already saved in DB so a retry never creates duplicate records
    const pendingSignupRef = useRef({ identifier: "", customerID: 0, ngoSaved: false, ngoID: "" });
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

    const isSignupLoading = isChecking || isVerifyingOtpApi || isSavingCustomer || isSavingNGO || isUploadingLogo || isSendingOtp || isSubmittingForgotPassword || isForgotLoading || isSubmittingAccount;
    const todayISO = new Date().toISOString().split("T")[0];

    const [signupStep, setSignupStep] = useState(0);
    const [identifierType, setIdentifierType] = useState(null);
    const [mobileNo, setMobileNo] = useState("");
    const [formError, setFormError] = useState("");
    const inputsSingUpOTPRef = useRef([]);
    const signupOtpBoxRef = useRef(null);
    const [signupOtpError, setSignupOtpError] = useState("");
    const [isSignupOtpVerified, setIsSignupOtpVerified] = useState(false);
    const [formErrors, setFormErrors] = useState({});
    const [formData, setFormData] = useState({
        customerName: "",
        customerMobileNo: "",
        customerEmailID: "",
        customerDOB: "",
        ngoName: "",
        nitiNo: "", // holds the Darpan ID (sent to the API as NGODarpanID)
        ngoEstablished: "",
        ngoFullAddress: "",
        customerPanCardNo: "",
        customerAadharCardNo: "",
        ngoLogo: "",
    });
    const [selectedLogoFile, setSelectedLogoFile] = useState(null);
    const [previewLogo, setPreviewLogo] = useState(null);

    const resetForm = () => {
        panReqRef.current++; // discard any in-flight PAN verify response
        setResendTimer(0);
        setIsSignUp(0);
        setIsForgotPassword(false);
        setForgotEmail("");
        setForgotError("");
        setForgotSuccess("");
        setShowLoginPassword(false);
        setLoginIdentifier("");
        setLoginPassword("");
        setLoginFormError("");
        setSignupStep(0);
        setIdentifierType(null);
        setMobileNo("");
        setFormError("");
        setSignupOtpError("");
        setIsSignupOtpVerified(false);
        setIsPanVerified(false);
        setIsPanVerifying(false);
        setPanVerifiedName("");
        setFormErrors({});
        setFormData({
            customerName: "",
            customerMobileNo: "",
            customerEmailID: "",
            customerDOB: "",
            ngoName: "",
            nitiNo: "",
            ngoEstablished: "",
            ngoFullAddress: "",
            customerPanCardNo: "",
            customerAadharCardNo: "",
            ngoLogo: "",
        });
        setSelectedLogoFile(null);
        setPreviewLogo(null);
        if (inputsSingUpOTPRef.current) {
            inputsSingUpOTPRef.current.forEach((input) => {
                if (input) input.value = "";
            });
        }
    };

    useEffect(() => {
        if (!isOpen) {
            resetForm();
        }
    }, [isOpen]);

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

    const moveNext = (e, index) => {
        const otpInputs = signupOtpBoxRef.current?.querySelectorAll("input");
        if (!otpInputs || otpInputs.length === 0) return;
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
                return { type: "email", value: email, error: "Please enter a valid email address." };
            }
            return { type: "email", value: email, error: null };
        }
        const digits = rawValue.replace(/\D/g, "").slice(0, 10);
        if (digits.length !== 10 || !REGEX.MOBILE.test(digits)) {
            return { type: "phone", value: digits, error: REGEX_MESSAGES.MOBILE };
        }
        return { type: "phone", value: `+91 ${digits}`, error: null };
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
                    toast.error(data.message || "Failed to send SMS OTP. Please try again.");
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

    const verifyIdentifierOtp = (code) =>
        code === otpRef.current.code && Date.now() < otpRef.current.expiresAt;

    const handleLoginIdentifierChange = (e) => {
        setLoginIdentifier(e.target.value);
        if (loginFormError) setLoginFormError("");
    };

    const handleLoginSubmit = async () => {
        const input = loginIdentifier.trim();
        if (!input) {
            setLoginFormError("Please enter your phone no. / email id.");
            return;
        }
        const { type, value, error } = parseIdentifier(input);
        if (error) {
            setLoginFormError(error);
            return;
        }
        if (!loginPassword) {
            setLoginFormError("Please enter your password.");
            return;
        }
        try {
            const payload = { customerEmailID: value, customerPassword: loginPassword };
            const res = await logWithPassword(payload).unwrap();
            if (!res?.success || !res?.data) {
                setLoginFormError(res?.message || "Invalid email/phone or password.");
                toast.error(res?.message || "Invalid email/phone or password.");
                return;
            }
            dispatch(login({ user: res.data, loginMethod: type }));
            toast.success("Logged in successfully.");
            closeLogin();
            router.push("/my-dashboard");
        } catch (err) {
            const msg = err?.data?.message || err?.message || "Invalid email/phone or password.";
            setLoginFormError(msg);
            toast.error(msg);
        }
    };

    const handleForgotPasswordSubmit = async () => {
        const trimmedEmail = (forgotEmail || "").trim();
        if (!trimmedEmail) {
            setForgotError("Please enter your registered email ID.");
            return;
        }
        if (!emailRegex.test(trimmedEmail)) {
            setForgotError("Please enter a valid email address.");
            return;
        }

        setForgotError("");
        setForgotSuccess("");
        setIsForgotLoading(true); // loader ON

        try {
            const res = await forgotPasswordApi({
                customerEmailID: trimmedEmail,
                customerMobileNo: "",
            }).unwrap();

            if (res?.success && res?.data) {
                const customerData = res.data;
                if (Number(customerData.ActiveStatus) === 1) {
                    const mailRes = await sendEmail("forgot_password", customerData.CustomerEmailID || trimmedEmail, {
                        CustomerName: customerData.NGOName || "Partner",
                        CustomerEmailID: customerData.CustomerEmailID || trimmedEmail,
                        CustomerPassword: customerData.CustomerPassword,
                    });

                    if (mailRes?.success) {
                        toast.success("Your password has been sent to your registered email ID.");
                    } else {
                        toast.success("Password retrieved! Please check your email inbox.");
                    }
                    setIsForgotPassword(false);
                    setLoginIdentifier(trimmedEmail);
                    setLoginPassword("");
                    setLoginFormError("");
                    setForgotEmail("");
                    setForgotError("");
                    setForgotSuccess("");
                } else {
                    const inactiveMsg = "Your account is in inactive state. Please email us support@donify.in for any support.";
                    setForgotError(inactiveMsg);
                }
            } else {
                const notFoundMsg = "No NGO account found with this email.";
                setForgotError(notFoundMsg);
            }
        } catch (err) {
            console.error("Forgot password error:", err);
            const errMsg = "Unfortunately we couldn't find a NGO account. Please sign up or email us support@donify.in for any support.";
            setForgotError(errMsg);
        } finally {
            setIsForgotLoading(false); // loader OFF (success or error)
        }
    };

    const handleMobileChange = (e) => {
        const { value, error } = parseIdentifier(e.target.value);
        setMobileNo(value);
        setFormError(error || "");
    };

    const handleSignupContinue = async () => {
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
        if (type === "email") {
            setFormData(prev => ({ ...prev, customerEmailID: value }));
        } else if (type === "phone") {
            setFormData(prev => ({ ...prev, customerMobileNo: value.replace(/^\+91\s?/, "") }));
        }

        const payload = { customerEmailID: value };
        try {
            const isResumingPending =
                pendingSignupRef.current.customerID &&
                pendingSignupRef.current.identifier === value;
            if (!isResumingPending) {
                const res = await checkNGOEmailOrPhone(payload).unwrap();
                if (!res?.success || String(res?.data) !== "3") {
                    toast.error(res?.message || "Unable to verify email or mobile number.");
                    return;
                }
            }
            if (!(await sendOtp(type, value))) return;
            setSignupStep(1);
            setFormError("");
        } catch (err) {
            toast.error(err?.data?.message || "Something went wrong.");
        }
    };

    const handleResendSignupOtp = async () => {
        inputsSingUpOTPRef.current.forEach((i) => {
            if (i) i.value = "";
        });
        setSignupOtpError("");
        await sendOtp(identifierType, mobileNo);
        inputsSingUpOTPRef.current[0]?.focus();
    };

    const handleSignupOtpChange = () => {
        const otpValue = inputsSingUpOTPRef.current.map((i) => i?.value || "").join("");
        if (otpValue.length > 3) {
            if (verifyIdentifierOtp(otpValue)) {
                setSignupOtpError("");
                setIsSignupOtpVerified(true);
            } else {
                toast.error("Wrong OTP");
                setSignupOtpError("Wrong OTP");
                setIsSignupOtpVerified(false);
            }
        } else {
            setSignupOtpError("Enter 4 Digit OTP");
        }
    };



    const handleFormInput = (field, value) => {
        if (field === "customerMobileNo") {
            value = value.replace(/\D/g, "").slice(0, 10);
        }
        if (field === "customerPanCardNo") {
            value = value.toUpperCase().slice(0, 10);
        }
        if (field === "customerAadharCardNo") {
            value = value.replace(/\D/g, "").slice(0, 12);
        }
        if (field === "nitiNo") {
            value = value.toUpperCase();
        }
        if (field === "customerPanCardNo" || field === "customerName") {
            panReqRef.current++;
            setIsPanVerifying(false);
            if (isPanVerified) {
                setIsPanVerified(false);
                setPanVerifiedName("");
            }
            setFormErrors((prev) => ({ ...prev, customerPanCardNo: "" }));
        }
        setFormData((prev) => ({ ...prev, [field]: value }));
        if (formErrors[field]) {
            setFormErrors((prev) => ({ ...prev, [field]: "" }));
        }
    };

    const handleLogoFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const ext = file.name.split('.').pop();
        const slug = generateSlug(formData.ngoName) || 'ngo';
        const newFile = new File([file], `${slug}-logo.${ext}`, { type: file.type });
        setFormData((prev) => ({ ...prev, ngoLogo: newFile.name }));
        setSelectedLogoFile(newFile);
        setPreviewLogo(URL.createObjectURL(newFile));
        if (formErrors.ngoLogo) {
            setFormErrors((prev) => ({ ...prev, ngoLogo: "" }));
        }
    };

    const verifyPanCard = async (panValue) => {
        if (!panValue || !REGEX.PAN.test(panValue)) return;
        const name = formData.customerName.trim();
        if (!name) return;
        const pan = panValue.trim().toUpperCase();

        const reqId = ++panReqRef.current;
        setIsPanVerifying(true);
        setFormErrors(prev => ({ ...prev, customerPanCardNo: "" }));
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
                setFormErrors(prev => ({ ...prev, customerPanCardNo: data.message || 'PAN verification failed.' }));
                toast.error(data.message || 'PAN verification failed.');
            }
        } catch (err) {
            if (reqId !== panReqRef.current) return;
            setIsPanVerified(false);
            setFormErrors(prev => ({ ...prev, customerPanCardNo: 'Verification service unavailable. Please try again.' }));
        } finally {
            if (reqId === panReqRef.current) setIsPanVerifying(false);
        }
    };

    // Auto PAN verify effect disabled — DOB removed, PAN is now optional
    // useEffect(() => {
    //     const pan = formData.customerPanCardNo.trim();
    //     const name = formData.customerName.trim();
    //     if (!isSignupOtpVerified || isPanVerified) return;
    //     if (!REGEX.PAN.test(pan) || !nameRegex.test(name)) return;
    //     const timer = setTimeout(() => verifyPanCard(pan), PAN_VERIFY_DELAY_MS);
    //     return () => clearTimeout(timer);
    // }, [
    //     formData.customerPanCardNo,
    //     formData.customerName,
    //     isSignupOtpVerified,
    //     isPanVerified,
    // ]);

    const handleSignupBack = () => {
        inputsSingUpOTPRef.current.forEach((i) => {
            if (i) i.value = "";
        });
        setSignupStep(0);
        setIsSignupOtpVerified(false);
        setSignupOtpError("");
    };

    const handleCreateAccount = async () => {
        if (isPanVerifying) return;

        const finalEmail = (formData.customerEmailID || (identifierType === "email" ? mobileNo : "")).trim();
        const finalMobile = (formData.customerMobileNo || mobileNo)
            .replace(/\D/g, "")
            .slice(-10);
        let errors = {};
        if (!formData.ngoName.trim()) {
            errors.ngoName = "Company Name is required.";
        }
        if (!nameRegex.test(formData.customerName.trim())) {
            errors.customerName = "Please enter a valid name.";
        }
        if (!REGEX.MOBILE.test(finalMobile)) {
            errors.customerMobileNo = REGEX_MESSAGES.MOBILE;
        }
        if (!emailRegex.test(finalEmail)) {
            errors.customerEmailID = "Please enter a valid email id.";
        }
        // DOB validation disabled — field is hidden
        // const dobError = getDOBValidationError(formData.customerDOB, {
        //     required: true,
        //     minAge: MIN_AGE_YEARS,
        //     maxAge: MAX_AGE_YEARS,
        // });
        // if (dobError) {
        //     errors.customerDOB = dobError;
        // }
        if (!REGEX.NITI.test(formData.nitiNo.trim())) {
            errors.nitiNo = REGEX_MESSAGES.NITI;
        }
        // NGO Established Date is hidden for now - validation disabled
        // if (!formData.ngoEstablished) {
        //     errors.ngoEstablished = "Please select the NGO establishment date.";
        // }
        if (!formData.ngoFullAddress.trim()) {
            errors.ngoFullAddress = "Full Address is required.";
        }
        // NGO Logo upload is hidden for now - validation disabled
        // if (!formData.ngoLogo) {
        //     errors.ngoLogo = "NGO Logo is required.";
        // }
        // PAN Card validation disabled — field is now optional
        if (formData.customerPanCardNo.trim() && !REGEX.PAN.test(formData.customerPanCardNo.trim())) {
            errors.customerPanCardNo = REGEX_MESSAGES.PAN;
        }
        if (formData.customerAadharCardNo && !REGEX.AADHAR.test(formData.customerAadharCardNo.trim())) {
            errors.customerAadharCardNo = REGEX_MESSAGES.AADHAR;
        }
        if (!isSignupOtpVerified) {
            setSignupOtpError("Please verify the OTP first.");
            return;
        }
        setFormErrors(errors);
        if (Object.keys(errors).length > 0) {
            return;
        }

        if (isSubmittingAccount) return; // block double clicks
        setIsSubmittingAccount(true);

        const pending = pendingSignupRef.current;
        const identifierValue = identifierType === "email" ? finalEmail : `+91 ${finalMobile}`;
        // New identifier => forget any previous half-finished signup
        if (pending.identifier !== identifierValue) {
            pendingSignupRef.current = { identifier: identifierValue, customerID: 0, ngoSaved: false, ngoID: "" };
        }

        const customerPayload = {
            customerName: formData.customerName.trim(),
            CustomerName: formData.customerName.trim(),
            customerMobileNo: finalMobile,
            CustomerMobileNo: finalMobile,
            customerEmailID: finalEmail,
            CustomerEmailID: finalEmail,
            customerDOB: formData.customerDOB,
            CustomerDOB: formData.customerDOB,
            ngoName: formData.ngoName.trim(),
            NgoName: formData.ngoName.trim(),
            // nitiNo: formData.nitiNo.trim(),
            // NitiNo: formData.nitiNo.trim(),
            customerPanCardNo: formData.customerPanCardNo.trim(),
            CustomerPanCardNo: formData.customerPanCardNo.trim(),
            customerAadharCardNo: formData.customerAadharCardNo.trim(),
            CustomerAadharCardNo: formData.customerAadharCardNo.trim(),
            activeStatus: 0,
            ActiveStatus: 0,
            createdBy: formData.customerName.trim(),
            CreatedBy: formData.customerName.trim(),
        };

        try {
            // STEP 1: upload the logo FIRST (no DB row yet, so a failure here leaves nothing behind)
            let finalLogoName = formData.ngoLogo;
            if (selectedLogoFile) {
                setIsUploadingLogo(true);
                const uploadData = new FormData();
                uploadData.append('file', selectedLogoFile);
                uploadData.append('folder', 'uploads/onlineImages/NGOImages');
                uploadData.append('fileName', selectedLogoFile.name);
                try {
                    const uploadRes = await fetch('/api/upload', { method: 'POST', body: uploadData });
                    const uploadResult = await uploadRes.json();
                    if (!uploadResult.success) {
                        toast.error(uploadResult.message || "NGO Logo upload failed.");
                        return;
                    }
                    finalLogoName = uploadResult.fileName;
                } catch {
                    toast.error("Error uploading NGO Logo.");
                    return;
                } finally {
                    setIsUploadingLogo(false);
                }
            }

            // STEP 2: save customer ONLY if it was not already saved in a previous attempt
            let customerID = pendingSignupRef.current.customerID;
            if (!customerID) {
                const custRes = await saveCustomer(customerPayload).unwrap();
                if (custRes?.success === false || custRes?.success === 0 || !custRes?.success) {
                    const errorMsg = custRes?.message || custRes?.Message || "Failed to create Customer.";
                    toast.error(errorMsg);
                    return;
                }
                customerID = custRes.CustomerID || custRes.customerID || custRes.data?.CustomerID || 0;
                if (!customerID) {
                    toast.error("Customer created but ID was not returned. Please contact support@donify.in.");
                    return;
                }
                pendingSignupRef.current.customerID = customerID; // remember for retry
            }

            // STEP 3: save NGO ONLY if it was not already saved in a previous attempt
            let savedNgoID = pendingSignupRef.current.ngoID;
            if (!pendingSignupRef.current.ngoSaved) {
                const ngoPayload = {
                    CustomerID: customerID,
                    CountryID: 1,
                    NGOName: formData.ngoName.trim(),
                    NGONameURL: generateSlug(formData.ngoName),
                    NGODarpanID: formData.nitiNo.trim(), // Darpan ID sent to saveNGO
                    NGOLogo: finalLogoName,
                    // NGOEstablished field is hidden for now
                    // NGOEstablished: formData.ngoEstablished,
                    NGOFullAddress: formData.ngoFullAddress.trim(),
                    NGODateOfRegistratation: "",
                    ActiveStatus: 0,
                    DisplayOnHome: 0,
                    DisplayOnEnrollNGOPage: 1,
                    CreatedBy: formData.customerName.trim(),
                };
                const ngoRes = await saveNGO(ngoPayload).unwrap();
                if (ngoRes?.success === false || ngoRes?.success === 0 || !ngoRes?.success) {
                    const errorMsg = ngoRes?.message || ngoRes?.Message || "NGO save failed.";
                    toast.error(`${errorMsg} Your details are kept - please click Create Account again.`);
                    return;
                }
                savedNgoID = ngoRes.NGOID || ngoRes.ngoID || ngoRes.data?.NGOID || "";
                pendingSignupRef.current.ngoSaved = true;
                pendingSignupRef.current.ngoID = savedNgoID;
            }
            const ngoRes = { NGOID: savedNgoID };

            const ngoName = formData.ngoName.trim();
            try {
                await saveNewCustomerPushNotification({
                    customerID: customerID || 0,
                    customerPushNotificationTitle: "New NGO Registration",
                    customerPushNotificationMessage: `New NGO "${ngoName}" has registered by ${formData.customerName.trim()} and is pending approval.`,
                    customerPushNotificationPage: `https://www.donify.in/donify-admin/manage-ngo`,
                }).unwrap();
            } catch (pushErr) {
                console.error("Failed to save push notification for NGO registration:", pushErr);
            }

            const emailResult = await sendEmail(
                "ngo_registration_request_received",
                finalEmail,
                {
                    NGOName: ngoName,
                    NGOID: ngoRes.NGOID || ngoRes.ngoID || ngoRes.data?.NGOID || "",
                    UpdatedOn: new Date().toLocaleDateString("en-IN"),
                    NitiNo: formData.nitiNo.trim(),
                },
                "",
            );
            if (!emailResult.success) {
                console.error("Failed to send NGO registration confirmation email:", emailResult.error);
            }

            const adminEmailResult = await sendEmail(
                "new_ngo_registration",
                ADMIN_EMAIL,
                {
                    NGOName: ngoName,
                    NGOID: ngoRes.NGOID || "",
                    NitiNo: formData.nitiNo.trim(),
                    ContactPerson: formData.customerName.trim(),
                    Email: finalEmail,
                    Mobile: finalMobile,
                    Address: formData.ngoFullAddress.trim(),
                    UpdatedOn: new Date().toLocaleDateString("en-IN"),
                },
                "",
            );
            if (!adminEmailResult.success) {
                console.error("Failed to send admin NGO registration email:", adminEmailResult.error);
            }

            pendingSignupRef.current = { identifier: "", customerID: 0, ngoSaved: false, ngoID: "" }; // fully done
            closeLogin();
            router.push(`/thank-you?type=ngo-registration&name=${encodeURIComponent(ngoName)}`);
        } catch (err) {
            const errorMsg = err?.data?.message || err?.data?.Message || err?.message || "Something went wrong.";
            toast.error(`${errorMsg} Your details are kept - please click Create Account again.`);
        } finally {
            setIsSubmittingAccount(false);
        }
    };

    return (
        <>
            <Loader show={isSignupLoading || isLoggingIn || isSubmittingForgotPassword || isForgotLoading} />
            <div className={`model login-pop ngo-login ${isOpen ? "is-open" : ""}`}>
                <button className="close" type="button" onClick={() => { setIsForgotPassword(false); closeLogin(); }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0.75 0.75L23.25 23.25M0.75 23.25L23.25 0.75" stroke="black" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </button>

                <div className={`model-body ${isSignUp === 1 && signupStep === 1 ? "hide-model" : ""}`}>
                    <div className="title">
                        <div className="icon">
                            <div className="logo-wrapper">
                                <div className="circle-wrapper">
                                    <Image className="rotate-infinite-slow" src="/assets/images/logo/logo-donify-circle.svg" width={405} height={372} alt="circle-logo"></Image>
                                    <Image className="d-donify" src="/assets/images/logo/logo-donify-d.svg" width={121} height={131} alt="d-logo"></Image>
                                </div>
                                <Image className="connecting-communitites-donify" src="/assets/images/logo/logo-donify-connecting-communities-2.svg" width={313} height={86} alt="d-logo"></Image>
                            </div>
                        </div>
                        <ul className="tab-nav">
                            <li className={isSignUp === 0 && !isForgotPassword ? "active" : ""} onClick={() => { setIsSignUp(0); setIsForgotPassword(false); }}>Login</li>
                            <li className={isSignUp === 1 ? "active" : ""} onClick={() => { setIsSignUp(1); setIsForgotPassword(false); }}>Signup</li>
                        </ul>
                    </div>

                    <div className={`form-wrapper login-form ${isSignUp === 0 && !isForgotPassword ? "" : "hide-model"} `} >
                        <div className="form form-grid">
                            <div className={`form-group ${loginIdentifier ? "active" : ""}`}>
                                <input type="text" name="text" className={`form-control ${loginIdentifier ? "valid" : ""}`} value={loginIdentifier} onChange={handleLoginIdentifierChange} />
                                <label htmlFor="text">Enter NGO email id </label>
                                {loginFormError && <p className="verify">{loginFormError}</p>}
                            </div>

                            <div className={`form-group password-icon ${loginPassword ? "active" : ""}`}>
                                <input
                                    type={showLoginPassword ? "text" : "password"}
                                    name="password"
                                    className={`form-control ${loginPassword ? "valid" : ""}`}
                                    value={loginPassword}
                                    onChange={(e) => {
                                        setLoginPassword(e.target.value);
                                        if (loginFormError) setLoginFormError("");
                                    }}
                                />
                                <label htmlFor="password">Password</label>

                                <div className="eyes-close-open">
                                    <Image src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iY3VycmVudENvbG9yIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS13aWR0aD0iMiI+CgkJPHBhdGggZD0iTTIxLjI1NyAxMC45NjJjLjQ3NC42Mi40NzQgMS40NTcgMCAyLjA3NkMxOS43NjQgMTQuOTg3IDE2LjE4MiAxOSAxMiAxOXMtNy43NjQtNC4wMTMtOS4yNTctNS45NjJhMS42OSAxLjY5IDAgMCAxIDAtMi4wNzZDNC4yMzYgOS4wMTMgNy44MTggNSAxMiA1czcuNzY0IDQuMDEzIDkuMjU3IDUuOTYyIiAvPgoJCTxjaXJjbGUgY3g9IjEyIiBjeT0iMTIiIHI9IjMiIC8+Cgk8L2c+Cjwvc3ZnPgo=" width={24} height={24} alt='eyes-open' className={`${showLoginPassword ? "hide-model" : ""}`} onClick={() => setShowLoginPassword(true)} ></Image>
                                    <Image src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSItMiAtMiAyNCAyNCI+Cgk8cGF0aCBkPSJNLTIgLTJoMjR2MjRILTJ6IiBmaWxsPSJub25lIiAvPgoJPHBhdGggZmlsbD0iY3VycmVudENvbG9yIiBkPSJtMTUuMzk4IDcuMjNsMS40NzItMS40NzJDMTguNzQ5IDYuODQyIDIwIDguMzQgMjAgMTBjMCAzLjMxNC00Ljk1OCA1Ljk5My0xMCA2YTE0LjcgMTQuNyAwIDAgMS0zLjA1My0uMzJsMS43NDctMS43NDZxLjY0LjA2NyAxLjMwMy4wNjZoLjAwMmMtLjQxNSAwLS44MTUtLjA2My0xLjE5MS0uMThsMS45ODEtMS45ODJjLjQ3LS4yMDIuODQ3LS41NzkgMS4wNS0xLjA0OWwxLjk4LTEuOTgxQTQgNCAwIDAgMSAxMC4wMjIgMTRDMTQuMjY3IDEzLjk4NSAxOCAxMS44MTYgMTggMTBjMC0uOTQzLTEuMDIyLTEuOTg2LTIuNjAyLTIuNzdtLTkuMzAyIDMuNjQ1QTQgNCAwIDAgMSA5Ljk5MyA2QzUuNzc1IDUuOTg1IDIgOC4xNzggMiAxMGMwIC44OTYuOTA0IDEuODc3IDIuMzI3IDIuNjQ0TDIuODY5IDE0LjFDMS4xMzQgMTMuMDI4IDAgMTEuNTg1IDAgMTBjMC0zLjMxNCA0Ljk4NC02LjAxNyAxMC02Yy45MTQuMDAzIDEuODI3LjA5NCAyLjcwOS4yNjJsLTEuNzc3IDEuNzc2cS0uNDM1LS4wMzMtLjg4LS4wMzhxLjQyNC4wMDcuODIzLjA5NmwtNC43OCA0Ljc3OXpNMTkuMDkyLjcwN2ExIDEgMCAwIDEgMCAxLjQxNGwtMTYuOTcgMTYuOTdhMSAxIDAgMSAxLTEuNDE1LTEuNDEzTDE3LjY3Ny43MDhhMSAxIDAgMCAxIDEuNDE1IDB6IiAvPgo8L3N2Zz4K" width={24} height={24} alt='eyes-open' className={`${showLoginPassword ? "" : "hide-model"}`} onClick={() => setShowLoginPassword(false)} ></Image>
                                </div>
                                <button
                                    type="button"
                                    className="btm-text frgt-pswrd"
                                    onClick={() => {
                                        setIsForgotPassword(true);
                                        setForgotEmail(loginIdentifier);
                                        setForgotError("");
                                        setForgotSuccess("");
                                    }}
                                >
                                    Forgot Password?
                                </button>
                            </div>
                            <div className="sbmt-btn-div">
                                <button type="button" className="btn secondary-btn" onClick={handleLoginSubmit} disabled={isLoggingIn}>
                                    {isLoggingIn ? (
                                        <>
                                            <Loader show={true} /> PLEASE WAIT...
                                        </>
                                    ) : (
                                        "CONTINUE"
                                    )}
                                </button>
                                <div className="login-donor-ngo">
                                    <h4>Are you a Donor?</h4>
                                    <button
                                        className="btn secondary-border"
                                        type="button"
                                        onClick={() => {
                                            closeLogin();
                                            // router.push("/");
                                            setTimeout(() => {
                                                openLogin();
                                            }, 500);
                                        }}
                                    >
                                        Switch to Donor Login
                                        <span>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24">
                                                <path d="M0 0h24v24H0z" fill="none" />
                                                <path fill="#173254" fillRule="evenodd" d="M13.483 4.47a.75.75 0 0 1 1.06 0l6.988 7a.75.75 0 0 1 0 1.06l-6.988 7a.75.75 0 0 1-1.061-1.06l5.709-5.719L3 12.762a.75.75 0 0 1-.002-1.5l16.194-.01l-5.711-5.722a.75.75 0 0 1 0-1.06" clipRule="evenodd" />
                                            </svg>
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className={`form-wrapper login-form ${isSignUp === 0 && isForgotPassword ? "" : "hide-model"} `} >
                        <div className="form form-grid">
                            <div style={{ marginBottom: "10px" }}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsForgotPassword(false);
                                        setForgotError("");
                                        setForgotSuccess("");
                                    }}
                                    style={{
                                        background: "none",
                                        border: "none",
                                        cursor: "pointer",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "6px",
                                        color: "#0f2a4a",
                                        fontWeight: "600",
                                        fontSize: "13px",
                                        padding: 0
                                    }}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="15 18 9 12 15 6" />
                                    </svg>
                                    Back to Login
                                </button>
                            </div>

                            <div className={`form-group ${forgotEmail ? "active" : ""}`}>
                                <input
                                    type="text"
                                    name="forgotEmail"
                                    className={`form-control ${forgotEmail ? "valid" : ""}`}
                                    value={forgotEmail}
                                    onChange={(e) => {
                                        setForgotEmail(e.target.value);
                                        if (forgotError) setForgotError("");
                                        if (forgotSuccess) setForgotSuccess("");
                                    }}
                                />
                                <label htmlFor="forgotEmail">Enter registered email id </label>
                                {forgotError && <p className="verify" style={{ color: "#dc2626" }}>{forgotError}</p>}
                                {forgotSuccess && <p className="verify" style={{ color: "#16a34a" }}>{forgotSuccess}</p>}
                            </div>

                            <div className="sbmt-btn-div">
                                <button
                                    type="button"
                                    className="btn secondary-btn"
                                    onClick={handleForgotPasswordSubmit}
                                    disabled={isSubmittingForgotPassword || isForgotLoading}
                                >
                                    {isSubmittingForgotPassword || isForgotLoading ? (
                                        <>
                                            <Loader show={true} /> SENDING PASSWORD...
                                        </>
                                    ) : (
                                        "GET YOUR PASSWORD"
                                    )}
                                </button>
                                <div className="login-donor-ngo">
                                    <h4>Are you a Donor?</h4>
                                    <button
                                        className="btn secondary-border"
                                        type="button"
                                        onClick={() => {
                                            closeLogin();
                                            setTimeout(() => {
                                                openLogin();
                                            }, 500);
                                        }}
                                    >
                                        Switch to Donor Login
                                        <span>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24">
                                                <path d="M0 0h24v24H0z" fill="none" />
                                                <path fill="#173254" fillRule="evenodd" d="M13.483 4.47a.75.75 0 0 1 1.06 0l6.988 7a.75.75 0 0 1 0 1.06l-6.988 7a.75.75 0 0 1-1.061-1.06l5.709-5.719L3 12.762a.75.75 0 0 1-.002-1.5l16.194-.01l-5.711-5.722a.75.75 0 0 1 0-1.06" clipRule="evenodd" />
                                            </svg>
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className={`form-wrapper signup-form ${isSignUp === 1 && signupStep === 0 ? "" : "hide-model"} `} >
                        <div className="form form-grid">
                            <div className="form-group">
                                <input type="text" name="text" className="form-control" value={mobileNo} onChange={handleMobileChange} />
                                <label htmlFor="text">Enter email  OR Phone no </label>
                                {formError && <p className="verify">{formError}</p>}
                            </div>
                            <div className="sbmt-btn-div">
                                <button type="button" className="btn secondary-btn" onClick={handleSignupContinue} disabled={isChecking || isSendingOtp || isPanVerifying}>
                                    {isSendingOtp ? (
                                        <>
                                            <Loader show={true} /> SENDING MAIL...
                                        </>
                                    ) : isChecking ? (
                                        <>
                                            <Loader show={true} /> PLEASE WAIT...
                                        </>
                                    ) : (
                                        "CONTINUE"
                                    )}
                                </button>
                                <div className="login-donor-ngo">
                                    <h4>Are you a Donor?</h4>
                                    <button
                                        className="btn secondary-border"
                                        type="button"
                                        onClick={() => {
                                            closeLogin();
                                            // router.push("/");
                                            setTimeout(() => {
                                                openLogin();
                                            }, 500);
                                        }}
                                    >
                                        Switch to Donor Login
                                        <span>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24">
                                                <path d="M0 0h24v24H0z" fill="none" />
                                                <path fill="#173254" fillRule="evenodd" d="M13.483 4.47a.75.75 0 0 1 1.06 0l6.988 7a.75.75 0 0 1 0 1.06l-6.988 7a.75.75 0 0 1-1.061-1.06l5.709-5.719L3 12.762a.75.75 0 0 1-.002-1.5l16.194-.01l-5.711-5.722a.75.75 0 0 1 0-1.06" clipRule="evenodd" />
                                            </svg>
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className={`model-body otp-model-body ${isSignUp === 1 && signupStep === 1 ? "" : "hide-model"}`}>
                    <Link href="#" className="back-btn" onClick={(e) => { e.preventDefault(); handleSignupBack(); }}>
                        <Image src="/assets/icon/back-btn.svg" width={9} height={16} alt="back btn"></Image>
                        <p>Back</p>
                    </Link>
                    <div className="title">
                        <h4>Please enter the OTP sent to</h4>
                        <p>{mobileNo}</p>
                    </div>

                    <div className="form form-grid ngo-signup-form">
                        <div className="form-group">
                            <input
                                type="text"
                                name="text"
                                className="form-control"
                                value={mobileNo}
                                disabled
                            />
                            <label htmlFor="text" style={floatedLabelStyle}>Enter Your Mobile/Email ID<span className="c-primary">*</span></label>
                        </div>

                        <div className="otp-box" ref={signupOtpBoxRef} style={{ margin: "15px 0" }}>
                            <input type="text" maxLength="1" disabled={isSignupOtpVerified} ref={(el) => (inputsSingUpOTPRef.current[0] = el)} onChange={handleSignupOtpChange} onKeyUp={(e) => moveNext(e, 0)} />
                            <input type="text" maxLength="1" disabled={isSignupOtpVerified} ref={(el) => (inputsSingUpOTPRef.current[1] = el)} onChange={handleSignupOtpChange} onKeyUp={(e) => moveNext(e, 1)} />
                            <input type="text" maxLength="1" disabled={isSignupOtpVerified} ref={(el) => (inputsSingUpOTPRef.current[2] = el)} onChange={handleSignupOtpChange} onKeyUp={(e) => moveNext(e, 2)} />
                            <input type="text" maxLength="1" disabled={isSignupOtpVerified} ref={(el) => (inputsSingUpOTPRef.current[3] = el)} onChange={handleSignupOtpChange} onKeyUp={(e) => moveNext(e, 3)} />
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
                        <h4 style={styles.sectionHeading}>NGO Information</h4>
                        <div className="form-group label-up">
                            <input
                                type="text"
                                id="ngoName"
                                name="ngoName"
                                className="form-control"
                                value={formData.ngoName}
                                onChange={e => handleFormInput("ngoName", e.target.value)}
                                disabled={!isSignupOtpVerified}
                                placeholder="e.g. Donify Foundation"
                            />
                            <label htmlFor="ngoName">NGO Name<span className="c-primary">*</span></label>
                            {formErrors.ngoName && <p className="verify">{formErrors.ngoName}</p>}
                        </div>

                        <div className="form-group label-up">
                            <input
                                type="text"
                                id="NGODarpanID"
                                name="NGODarpanID"
                                maxLength={15}
                                className="form-control"
                                value={formData.nitiNo}
                                onChange={e => handleFormInput("nitiNo", e.target.value)}
                                disabled={!isSignupOtpVerified}
                                placeholder="e.g. MH/2015/0123456"
                            />
                            <label htmlFor="NGODarpanID">Darpan ID <span className="c-primary">*</span></label>
                            {formErrors.nitiNo && <p className="verify">{formErrors.nitiNo}</p>}
                        </div>

                        <div className="form-group label-up">
                            <input
                                type="text"
                                id="customerName"
                                name="customerName"
                                className="form-control"
                                value={formData.customerName}
                                onChange={e => handleFormInput("customerName", e.target.value)}
                                disabled={!isSignupOtpVerified}
                                placeholder="Rahul Sharma"
                            />
                            <label htmlFor="customerName">Contact Person Name<span className="c-primary">*</span></label>
                            {formErrors.customerName && <p className="verify">{formErrors.customerName}</p>}
                        </div>

                        <div className="form-group label-up">
                            <input
                                type="tel"
                                id="customerMobileNo"
                                name="customerMobileNo"
                                className="form-control"
                                value={identifierType === "email" ? formData.customerMobileNo : mobileNo.replace(/^\+91\s?/, "")}
                                onChange={e => handleFormInput("customerMobileNo", e.target.value)}
                                disabled={!isSignupOtpVerified || identifierType === "phone"}
                                placeholder="Mobile Number"
                            />
                            <label htmlFor="customerMobileNo">Contact Person Mobile Number<span className="c-primary">*</span></label>
                            {formErrors.customerMobileNo && <p className="verify">{formErrors.customerMobileNo}</p>}
                        </div>

                        <div className="form-group label-up">
                            <input
                                type="email"
                                id="customerEmailID"
                                name="customerEmailID"
                                className="form-control"
                                value={identifierType === "phone" ? formData.customerEmailID : mobileNo}
                                onChange={e => handleFormInput("customerEmailID", e.target.value)}
                                disabled={!isSignupOtpVerified || identifierType === "email"}
                                placeholder="Email Address"
                            />
                            <label htmlFor="customerEmailID">NGO Email ID<span className="c-primary">*</span></label>
                            {formErrors.customerEmailID && <p className="verify">{formErrors.customerEmailID}</p>}
                        </div>

                        {/* DOB field hidden for now */}
                        {/* <div style={styles.formGroup}>
                            <label style={styles.label} htmlFor="customerDOB">Enter Your Date of Birth<span className="c-primary">*</span></label>
                            <input
                                type="date"
                                id="customerDOB"
                                name="customerDOB"
                                style={styles.input}
                                value={formData.customerDOB}
                                max={todayISO}
                                onChange={e => handleFormInput("customerDOB", e.target.value)}
                                onBlur={() => {
                                    const dobError = getDOBValidationError(formData.customerDOB, {
                                        required: true,
                                        minAge: MIN_AGE_YEARS,
                                        maxAge: MAX_AGE_YEARS,
                                    });
                                    setFormErrors(prev => ({ ...prev, customerDOB: dobError || "" }));
                                }}
                                disabled={!isSignupOtpVerified}
                            />
                            {formErrors.customerDOB && <p style={styles.errorText}>{formErrors.customerDOB}</p>}
                        </div> */}


                        {/* <div className='form-group label-up'>
                            <input
                                type="text"
                                id="customerPanCardNo"
                                name="customerPanCardNo"
                                maxLength={10}
                                value={formData.customerPanCardNo}
                                disabled={!isSignupOtpVerified}
                                onChange={e => handleFormInput("customerPanCardNo", e.target.value)}
                                onBlur={() => {
                                    const value = formData.customerPanCardNo.trim();
                                    if (value && !REGEX.PAN.test(value)) {
                                        setFormErrors(prev => ({ ...prev, customerPanCardNo: "Invalid PAN Card format." }));
                                    } else {
                                        setFormErrors(prev => ({ ...prev, customerPanCardNo: "" }));
                                    }
                                }}
                                placeholder="e.g. ABCDE1234F"
                            />
                            <label htmlFor="customerPanCardNo">Enter Your PAN Card No.</label>
                            {formErrors.customerPanCardNo && <p className="verify">{formErrors.customerPanCardNo}</p>}
                        </div> */}

                        <div className='form-group label-up'>
                            <textarea
                                id="ngoFullAddress"
                                name="ngoFullAddress"
                                className="form-control"
                                rows={3}
                                value={formData.ngoFullAddress}
                                onChange={e => handleFormInput("ngoFullAddress", e.target.value)}
                                disabled={!isSignupOtpVerified}
                                placeholder="Full Address"
                            />
                            <label htmlFor="ngoFullAddress">NGO Registered Address<span className="c-primary">*</span></label>
                            {formErrors.ngoFullAddress && <p className="verify">{formErrors.ngoFullAddress}</p>}
                        </div>

                        <div className="sbmt-btn-div">
                            <button type="button" className="btn secondary-btn" onClick={handleCreateAccount} disabled={!isSignupOtpVerified || isSignupLoading || isSubmittingAccount}>
                                {isSubmittingAccount || isSavingCustomer || isSavingNGO || isUploadingLogo ? (
                                    <>
                                        <Loader show={true} /> SUBMITTING...
                                    </>
                                ) : (
                                    "Create Account"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}


export default LoginPop