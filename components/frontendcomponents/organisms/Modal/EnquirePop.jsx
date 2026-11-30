import React from 'react'
import "@/uploads/styles/ContactUs/ContactUs.css"
import "@/uploads/styles/component/custom-dropdown/custom-dropdown.css"
import { useModalStore } from "@/store/modelStore";
import FormSec from "../../pages/ContactUs/FormSec";

const EnquirePop = () => {
    const isOpen = useModalStore((state) => state.isEnquireOpen);
    const closeEnquire = useModalStore((state) => state.closeEnquire);
    const enquireType = useModalStore((state) => state.enquireType) || "General Enquiry";
    const enquireTitle = useModalStore((state) => state.enquireTitle) || "Enquire Now";

    return (
        <>
            <div className={`model enquire-pop ${isOpen ? "is-open" : ""}`}>
                <button className="close" type="button" onClick={closeEnquire}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0.75 0.75L23.25 23.25M0.75 23.25L23.25 0.75" stroke="black" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </button>
                <div className="model-body">
                    <FormSec key={isOpen ? `${enquireType}-open` : "closed"} title={enquireTitle} leadType={enquireType} onSuccess={closeEnquire} />
                </div>
            </div>
        </>
    )
}

export default EnquirePop