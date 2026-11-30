"use client"


import React, { useEffect } from 'react'
import Image from 'next/image'
import useEnquiry from "@/hooks/useEnquiry";
import Loader from "../../atoms/Loader";


const FormSec = ({ title = "Take the First Step Towards Change", leadType = "General Enquiry", onSuccess }) => {
    const { formData, errors, handleChange, handleBlur, handleSubmit, isLoading } =
        useEnquiry(leadType, { skipNameInUrl: true });
    const isPartnerNGOSupport = leadType === "Partner NGO Support";


    const handleFormSubmit = (e) => {
        handleSubmit(e, onSuccess);
    };

    useEffect(() => {
        const inputBoxes = document.querySelectorAll(".form-control");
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
        const handleBlurLabel = function () {
            checkInputValue(this);
        };
        inputBoxes.forEach((inputBox) => {
            checkInputValue(inputBox);


            inputBox.addEventListener("focus", handleFocus);
            inputBox.addEventListener("blur", handleBlurLabel);
        });
        return () => {
            inputBoxes.forEach((inputBox) => {
                inputBox.removeEventListener("focus", handleFocus);
                inputBox.removeEventListener("blur", handleBlurLabel);
            });
        };
    }, [formData]);


    return (
        <>
            <Loader show={isLoading} />
            <div className="form-sec">
                <h2>{title}</h2>
                <form onSubmit={handleFormSubmit} className="form form-grid" noValidate>
                    {isPartnerNGOSupport ? (
                        <>
                            <div className="form-group">
                                <input
                                    type="text"
                                    name="ngoName"
                                    className="form-control"
                                    id="ngoName"
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    value={formData.ngoName || ""}
                                />
                                <label htmlFor="ngoName">NGO Name<span className="c-primary">*</span></label>
                                <span className="error-message">{errors.ngoName}</span>
                            </div>
                            <div className="form-group">
                                <input
                                    type="text"
                                    name="contactPersonName"
                                    className="form-control"
                                    id="contactPersonName"
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    value={formData.contactPersonName || ""}
                                />
                                <label htmlFor="contactPersonName">Contact Person Name<span className="c-primary">*</span></label>
                                <span className="error-message">{errors.contactPersonName}</span>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="form-group">
                                <input
                                    type="text"
                                    name="firstName"
                                    className="form-control"
                                    id="firstName"
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    value={formData.firstName || ""}
                                />
                                <label htmlFor="firstName">First Name<span className="c-primary">*</span></label>
                                <span className="error-message">{errors.firstName}</span>
                            </div>
                            <div className="form-group">
                                <input
                                    type="text"
                                    name="lastName"
                                    className="form-control"
                                    id="lastName"
                                    onChange={handleChange}
                                    value={formData.lastName || ""}
                                />
                                <label htmlFor="lastName">Last Name</label>
                                <span className="error-message">{errors.lastName}</span>
                            </div>
                        </>
                    )}

                    <div className="form-group phone-wrap">
                        <div className="country-code">
                            <Image src="/assets/images/indian-flag.png" alt="India" width={350} height={332} />
                            <span>+91</span>
                        </div>
                        <input
                            type="tel"
                            name="phone"
                            className="form-control"
                            id="phone"
                            onChange={handleChange}
                            onBlur={handleBlur}
                            value={formData.phone || ""}
                        />
                        <label htmlFor="phone">Phone No.<span className="c-primary">*</span></label>
                        <span className="error-message">{errors.phone}</span>
                    </div>

                    <div className="form-group">
                        <input
                            type="text"
                            name="city"
                            className="form-control"
                            id="city"
                            onChange={handleChange}
                            value={formData.city || ""}
                        />
                        <label htmlFor="city">City</label>
                        <span className="error-message">{errors.city}</span>
                    </div>

                    <div className="form-group full">
                        <input
                            type="email"
                            name="email"
                            className="form-control"
                            id="email"
                            onChange={handleChange}
                            onBlur={handleBlur}
                            value={formData.email || ""}
                        />
                        <label htmlFor="email">Email ID<span className="c-primary">*</span></label>
                        <span className="error-message">{errors.email}</span>
                    </div>

                    <div className="form-group full custom-textarea">
                        <textarea
                            name="message"
                            id="message"
                            className="form-control"
                            onChange={handleChange}
                            onBlur={handleBlur}
                            value={formData.message || ""}
                            maxLength={200}
                        ></textarea>
                        <label htmlFor="message">Message<span className="c-primary">*</span></label>
                        <div className="char-counter">
                            {200 - (formData.message || "").length} characters remaining
                        </div>
                        <span className="error-message">{errors.message}</span>
                    </div>
                    <div className="submit-btn full">
                        <button className="btn secondary-btn" type="submit">Submit</button>
                    </div>
                </form>
            </div>
        </>
    )
}


export default FormSec