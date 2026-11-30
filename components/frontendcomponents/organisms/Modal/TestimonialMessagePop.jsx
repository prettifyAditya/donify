"use client";

import React, { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { useModalStore } from "@/store/modelStore";
import { useSaveTestimonialMutation } from "@/store/backendSlice/testimonialAPISlice";
import { useSaveNewCustomerPushNotificationMutation } from "@/store/backendSlice/customerAPISlice";
import "@/uploads/styles/ContactUs/ContactUs.css";

import Select from "../../atoms/Select";
const CATEGORY_OPTIONS = [
    "Donors",
    "NGO Partners",
    "Impact Beneficiaries",
    "Volunteers",
];

const INITIAL_FORM = {
    userName: "",
    designation: "",
    message: "",
    image: null,
    category: "",
};

const TestimonialMessagePop = () => {
    const router = useRouter();
    const fileInputRef = useRef(null);
    const isOpen = useModalStore((state) => state.isTestimonialMessageOpen);
    const closeTestimonialMessage = useModalStore(
        (state) => state.closeTestimonialMessage,
    );

    // Logged-in customer (may be empty for guest visitors)
    const { user } = useSelector((state) => state.auth);

    const [saveTestimonial, { isLoading: isSaving }] =
        useSaveTestimonialMutation();
    const [saveCustomerPush] = useSaveNewCustomerPushNotificationMutation();

    const [formData, setFormData] = useState({ ...INITIAL_FORM });
    const [formErrors, setFormErrors] = useState({});
    const [isUploading, setIsUploading] = useState(false);

    // Push notification saved for the customer.
    // Wrapped in try/catch so a failed notification never blocks the submission.
    const sendPush = async (title, message) => {
        try {
            const customerID = Number(user?.CustomerID || user?.customerID || 0);
            if (!customerID) return; // guest user -> no notification
            await saveCustomerPush({
                customerID,
                customerPushNotificationTitle: title,
                customerPushNotificationMessage: message,
                customerPushNotificationPage: "https://www.donify.in/donify-admin/manage-testimonials",
            }).unwrap();
        } catch (err) {

            console.error("Testimonial push notification failed:", err);
        }
    };

    const handleChange = (e) => {
        const { name, value, files } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: files ? files[0] : value,
        }));
        if (formErrors[name]) {
            setFormErrors((prev) => {
                const next = { ...prev };
                delete next[name];
                return next;
            });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const errors = {};
        if (!formData.userName.trim()) errors.userName = "Please enter name.";
        if (!formData.category) errors.category = "Please select category.";
        if (!formData.message.trim()) errors.message = "Please enter message.";
        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            toast.error("Please fill required fields.");
            return;
        }
        setFormErrors({});
        try {
            let imageName = "";
            if (formData.image) {
                setIsUploading(true);
                const uploadData = new FormData();
                uploadData.append("file", formData.image);
                uploadData.append("folder", "uploads/onlineImages/TestimonialImages");
                uploadData.append("fileName", formData.image.name);
                const uploadRes = await fetch("/api/upload", {
                    method: "POST",
                    body: uploadData,
                });
                const result = await uploadRes.json();
                if (result.success) {
                    imageName = result.fileName;
                }
                setIsUploading(false);
            }
            const payload = {
                TestimonialType: formData.category,
                TestimonialTitle: formData.userName.trim(),
                TestimonialPunchline: formData.designation.trim(),
                TestimonialImage: imageName,
                TestimonialDescription: formData.message.trim(),
                DisplayOrder: 1,
                ActiveStatus: 0,
                DisplayOnHome: 0,
                TestimonialVideo: "",
                TestimonialHeading: "",
                TestimonialUniversityName: "",
                TestimonialUniversityPunchline: "",
                createdBy: formData.userName.trim() || "Website User",
            };

            const res = await saveTestimonial(payload).unwrap();
            if (res.success) {
                // Push notification to the customer
                await sendPush(
                    "Thank You for Your Voice Matters",
                    `Thank you ${formData.userName.trim()}! Your ${formData.category} testimonial has been received and is under review.`,
                );

                toast.success("Thank you! Your message has been submitted.");
                const nameQuery = formData.userName?.trim() ? `&name=${encodeURIComponent(formData.userName.trim())}` : '';
                setFormData({ ...INITIAL_FORM });
                setFormErrors({});
                if (fileInputRef.current) fileInputRef.current.value = "";
                closeTestimonialMessage();
                router.push(`/thank-you?type=voice${nameQuery}`);
            } else {
                toast.error(res.message || "Failed to submit.");
            }
        } catch (error) {
            console.error("Feedback Submit Error:", error);
            toast.error(error?.data?.message || "Something went wrong");
            setIsUploading(false);
        }
    };

    useEffect(() => {
        if (!isOpen) {
            setFormData({ ...INITIAL_FORM });
            setFormErrors({});
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    }, [isOpen]);

    useEffect(() => {
        const inputBoxes = document.querySelectorAll(
            ".testimonial-pop .form-control",
        );
        const checkInputValue = function (inputBox) {
            if (inputBox.value && inputBox.value.trim()) {
                inputBox.classList.add("valid");
                inputBox.closest(".form-group")?.classList.add("active");
            } else {
                inputBox.classList.remove("valid");
                inputBox.closest(".form-group")?.classList.remove("active");
            }
        };
        const handleFocus = function () {
            this.closest(".form-group")?.classList.add("active");
            if (this.value && this.value.trim()) {
                this.classList.add("valid");
            }
        };
        const handleBlur = function () {
            checkInputValue(this);
        };
        inputBoxes.forEach((inputBox) => {
            checkInputValue(inputBox);
            inputBox.addEventListener("focus", handleFocus);
            inputBox.addEventListener("blur", handleBlur);
        });
        return () => {
            inputBoxes.forEach((inputBox) => {
                inputBox.removeEventListener("focus", handleFocus);
                inputBox.removeEventListener("blur", handleBlur);
            });
        };
    }, [formData]);

    const isBusy = isSaving || isUploading;


    const getLabelPrefix = () => {
        switch (formData.category) {
            case "Donors": return "Donor";
            case "NGO Partners": return "NGO";
            case "Impact Beneficiaries": return "Beneficiary";
            case "Volunteers": return "Volunteer";
            default: return "User";
        }
    };
    const labelPrefix = getLabelPrefix();

    return (
        <div className={`model testimonial-pop ${isOpen ? "is-open" : ""}`}>
            <button className="close" type="button" onClick={closeTestimonialMessage}>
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
            <div className="model-body">
                <div className="form-sec">
                    <div className="heading">
                        <h2>Your Voice Matters</h2>
                        <p>Your feedback inspires us to do better and helps us create a greater impact in the communities we serve.</p>
                    </div>
                    <form onSubmit={handleSubmit} className="form form-grid">
                        <div className="form-group">
                            <Select
                                label={<>Category<span className="c-primary">*</span></>}
                                name="category"
                                id="t_category"
                                value={formData.category}
                                onChange={handleChange}
                                options={CATEGORY_OPTIONS}
                                className="select-dropdown"
                            />
                            {formErrors.category && (
                                <p className="error">{formErrors.category}</p>
                            )}
                        </div>
                        <div className="form-group">
                            <input
                                type="text"
                                name="userName"
                                className="form-control"
                                id="t_userName"
                                onChange={handleChange}
                                value={formData.userName}
                            />
                            <label htmlFor="t_userName">{labelPrefix} Name<span className="c-primary">*</span></label>
                            {formErrors.userName && (
                                <p className="error">{formErrors.userName}</p>
                            )}
                        </div>
                        <div className="form-group">
                            <input
                                type="text"
                                name="designation"
                                className="form-control"
                                id="t_designation"
                                onChange={handleChange}
                                value={formData.designation}
                            />
                            <label htmlFor="t_designation">Designation</label>
                        </div>

                        <div className="form-group file-input">
                            <div className="file-wrap">
                                <div className="file-name">
                                    <div className="file-img">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 1024 1024">
                                            <path d="M0 0h1024v1024H0z" fill="none" />
                                            <path fill="#666" d="M400 317.7h73.9V656c0 4.4 3.6 8 8 8h60c4.4 0 8-3.6 8-8V317.7H624c6.7 0 10.4-7.7 6.3-12.9L518.3 163a8 8 0 0 0-12.6 0l-112 141.7c-4.1 5.3-.4 13 6.3 13M878 626h-60c-4.4 0-8 3.6-8 8v154H214V634c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v198c0 17.7 14.3 32 32 32h684c17.7 0 32-14.3 32-32V634c0-4.4-3.6-8-8-8" />
                                        </svg>
                                    </div>
                                    {formData.image ? formData.image.name : "Upload Photo"}
                                </div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    name="image"
                                    className="form-control"
                                    id="t_image"
                                    onChange={handleChange}
                                    accept="image/png, image/jpeg"
                                />
                            </div>
                            <p className="help-text">PNG & JPG only</p>
                        </div>
                        <div className="form-group full custom-textarea">
                            <textarea
                                name="message"
                                id="t_message"
                                className="form-control"
                                onChange={handleChange}
                                value={formData.message}
                                maxLength={200}
                            ></textarea>
                            <label htmlFor="t_message">Message<span className="c-primary">*</span></label>
                            <div className="char-counter">
                                {200 - formData.message.length} characters remaining
                            </div>
                            {formErrors.message && (
                                <p className="error">{formErrors.message}</p>
                            )}
                        </div>

                        <div className="submit-btn full">
                            <button
                                className="btn secondary-btn"
                                type="submit"
                                disabled={isBusy}
                            >
                                {isBusy ? "Submitting..." : "Submit"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default TestimonialMessagePop;