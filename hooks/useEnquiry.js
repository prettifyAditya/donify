"use client";
import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { errorToast, successToast } from "../lib/toast";
import { useSubmitLeadMutation } from "@/store/frontendSlice/frontEndHomeAPISlice";
import { useRouter } from "next/navigation";
import { useEmailSender, ADMIN_EMAIL } from "@/utils/email";


const useEnquiry = (leadType = "General Enquiry", options = {}) => {
  const { skipNameInUrl = false } = options;
  const isPartnerNGOSupport = leadType === "Partner NGO Support";
  const router = useRouter();
  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const { sendEmail } = useEmailSender();



  const getInitialName = () => {
    if (isLoggedIn && user?.CustomerName) {
      const parts = user.CustomerName.trim().split(" ");
      return {
        name: user.CustomerName,
        firstName: parts[0] || "",
        lastName: parts.slice(1).join(" ") || "",
      };
    }
    return { name: "", firstName: "", lastName: "" };
  };

  const initialNameData = getInitialName();
  const initialState = {
    name: initialNameData.name,
    firstName: initialNameData.firstName,
    lastName: initialNameData.lastName,
    ngoName: "",
    contactPersonName: initialNameData.name,
    email: isLoggedIn && user ? user.CustomerEmailID || "" : "",
    phone: isLoggedIn && user ? user.CustomerMobileNo || "" : "",
    city: "",
    location: "",
    message: "",
  };
  const [formData, setFormData] = useState(initialState);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isLoggedIn && user) {
      setFormData((prev) => {
        const parts = user.CustomerName ? user.CustomerName.trim().split(" ") : [];
        const userFirstName = parts[0] || "";
        const userLastName = parts.slice(1).join(" ") || "";
        const needsUpdate =
          (!prev.name && user.CustomerName) ||
          (!prev.firstName && userFirstName) ||
          (!prev.lastName && userLastName) ||
          (!prev.email && user.CustomerEmailID) ||
          (!prev.phone && user.CustomerMobileNo);
        if (needsUpdate) {
          return {
            ...prev,
            name: prev.name || user.CustomerName || "",
            firstName: prev.firstName || userFirstName || "",
            lastName: prev.lastName || userLastName || "",
            contactPersonName: prev.contactPersonName || user.CustomerName || "",
            email: prev.email || user.CustomerEmailID || "",
            phone: prev.phone || user.CustomerMobileNo || "",
          };
        }
        return prev;
      });
    }
  }, [isLoggedIn, user]);

  const [submitLead, { isLoading }] = useSubmitLeadMutation();

  // Validate shared enquiry fields and NGO-specific fields when applicable.
  const validate = () => {
    const newErrors = {};
    if (isPartnerNGOSupport) {
      if (!formData.ngoName.trim()) {
        newErrors.ngoName = "Please enter the NGO name.";
      }
      if (!formData.contactPersonName.trim()) {
        newErrors.contactPersonName = "Please enter a contact name..";
      } else if (formData.contactPersonName.trim().length < 2) {
        newErrors.contactPersonName = "Contact person name must be at least 2 characters.";
      }
    } else {
      if (formData.firstName !== undefined && formData.firstName !== "") {
        if (formData.firstName.trim().length < 2) {
          newErrors.firstName = "First name must be at least 2 characters.";
        }
      } else if (formData.name !== undefined && formData.name.trim()) {
        if (formData.name.trim().length < 2) {
          newErrors.name = "Name must be at least 2 characters.";
        }
      } else {
        newErrors.firstName = "Please enter your first name.";
        newErrors.name = "Please enter your name.";
      }
    }
    if (!formData.email || !formData.email.trim()) {
      newErrors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email =
        "Please provide a valid email format.";
    }
    if (!formData.phone || !formData.phone.trim()) {
      newErrors.phone = "Please provide your phone number.";
    } else if (!/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = "Enter a valid 10-digit phone number.";
    }
    if (!formData.message || !formData.message.trim()) {
      newErrors.message = "Please enter your message.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };


  // ORIGINAL handleChange (unchanged)
  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "phone" && value.length > 10) return;


    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErr = { ...prev };
        delete newErr[name];
        return newErr;
      });
    }
  };


  // Same messages as validate(), but runs when the user leaves the field
  const handleBlur = (e) => {
    const { name, value } = e.target;
    const v = String(value ?? "").trim();
    let err = "";


    if (name === "firstName") {
      if (v) {
        if (v.length < 2) err = "First name must be at least 2 characters.";
      } else if (!formData.name?.trim()) {
        err = "Please enter your first name.";
      }
    } else if (name === "ngoName") {
      if (!v) err = "Please enter the NGO name.";
    } else if (name === "contactPersonName") {
      if (!v) err = "Please enter a contact name..";
      else if (v.length < 2) err = "Contact person name must be at least 2 characters.";
    } else if (name === "email") {
      if (!v) err = "Please enter your email address.";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
        err = "Please provide a valid email format (e.g., name@example.com).";
    } else if (name === "phone") {
      if (!v) err = "Please provide your phone number.";
      else if (!/^\d{10}$/.test(v)) err = "Enter a valid 10-digit phone number.";
    } else if (name === "message") {
      if (!v) err = "Please enter your message.";
    } else {
      return;
    }


    setErrors((prev) => {
      const next = { ...prev };
      if (err) next[name] = err;
      else delete next[name];
      return next;
    });
  };


  const [isEmailSending, setIsEmailSending] = useState(false);


  const handleSubmit = async (e, callback) => {
    if (e) e.preventDefault();
    if (!validate()) {
      return;
    }
    try {
      const calculatedFullName = isPartnerNGOSupport
        ? formData.contactPersonName.trim()
        : formData.name?.trim()
          ? formData.name.trim()
          : `${formData.firstName || ""} ${formData.lastName || ""}`.trim();
      const leadMessage = isPartnerNGOSupport
        ? `NGO Name: ${formData.ngoName.trim()}\nContact Person Name: ${calculatedFullName}\n\nMessage:\n${formData.message.trim()}`
        : formData.message || "";
      const payload = {
        leadType: leadType || "General Enquiry",
        leadFor: formData.city || "",
        leadLocation: formData.location || "",
        leadFullName: calculatedFullName,
        leadMobileNo: String(formData.phone || ""),
        leadEmailID: formData.email || "",
        leadMessage,
        pageUrl:
          typeof window !== "undefined" && window.location.pathname
            ? window.location.pathname
            : "/contact-us",
      };
      const response = await submitLead(payload).unwrap();
      if (response) {
        setIsEmailSending(true);
        try {
          const emailData = {
            FullName: payload.leadFullName,
            EmailID: payload.leadEmailID,
            PhoneNo: payload.leadMobileNo,
            CountryName: "-",
            EnquiryType: payload.leadType,
            EnquiryFor: payload.leadFor || payload.leadType,
            PageName: payload.pageUrl,
            Message: payload.leadMessage,
            PostedDate: new Date().toLocaleString("en-IN"),
          };
          const results = await Promise.all([
            sendEmail("user_enquiry", payload.leadEmailID, emailData, ""),
            sendEmail("admin_enquiry", ADMIN_EMAIL, emailData),
          ]);
          results.forEach((r) => {
            if (!r.success) console.error("Failed to send enquiry email:", r.error);
          });
        } catch (emailErr) {
          console.error("Failed to send enquiry email:", emailErr);
        } finally {
          setIsEmailSending(false);
        }
        successToast("Inquiry submitted successfully!");
        setFormData(initialState);
        setErrors({});
        let redirectType = "enquiry";
        if (leadType === "Partner NGO Support") {
          redirectType = "ngo-support";
        } else if (leadType === "Donor Support") {
          redirectType = "donor-support";
        }
        const nameQuery =
          !skipNameInUrl && calculatedFullName
            ? `&name=${encodeURIComponent(calculatedFullName)}`
            : "";
        router.push(`/thank-you?type=${redirectType}${nameQuery}`);
        if (callback) callback();
      }
    } catch (err) {
      errorToast(
        err?.data?.message ||
        "Oops! Failed to submit your inquiry. Please try again.",
      );
    }
  };


  return {
    formData,
    errors,
    handleChange,
    handleBlur,
    handleSubmit,
    isLoading: isLoading || isEmailSending,
    setFormData,
  };
};


export default useEnquiry;