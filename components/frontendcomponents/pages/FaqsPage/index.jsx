import React from 'react'
import "@/uploads/styles/faq/faq.css"
import "@/uploads/styles/component/component.css"
import Accordion from '../../molecules/Accordion';

const FaqsPage = () => {

    const AccordianData = [
        {
            mainTitle: "Do I need to enter my PAN while making a donation?",
            description: `<p>Yes, if you wish to claim tax deductions on your contribution. Under current Indian tax regulations, providing your PAN is required so we can issue your Form 10BE certificate of donation. If you do not require a tax certificate, you can skip this step, though providing your PAN helps us maintain complete regulatory compliance.</p>`
        },
        {
            mainTitle: "Will I get a tax deduction certificate (Form 10BE) for my donation?",
            description: `<p>Yes. For all eligible donations made with a valid PAN, Donify processes your tax deduction documentation using Form 10BE (the official certificate issued under Section 80G by the Income Tax Department). Your Form 10BE certificate will be emailed to you and made available in your account dashboard at the end of the financial year.</p>`
        },
        {
            mainTitle: "Is my personal information safe with Donify?",
            description: `<p>Yes, absolutely. We treat your privacy with the highest level of security. Your personal and contact details are stored using strict encryption protocols and are never shared with third-party advertisers.</p>`
        },
        {
            mainTitle: "Is my payment safe and secure?",
            description: `<p>Yes. All transactions are processed through bank-grade, industry-standard encrypted payment gateways. Donify does not capture or store your sensitive card details, bank credentials, or UPI PINs on our servers.</p>`
        },
        {
            mainTitle: "What currencies and payment methods do you accept?",
            description: `<p>Donations are accepted strictly in Indian Rupees (INR). You can pay seamlessly using UPI, Indian credit or debit cards, and net banking.</p>`
        },
        {
            mainTitle: "Can foreign nationals make a donation on Donify?",
            description: `<p>No. At present, we accept contributions only from Indian citizens using Indian bank accounts or payment instruments. We do not accept donations from foreign nationals or foreign currency transactions.</p>`
        },
        {
            mainTitle: "Can I make an anonymous donation?",
            description: `<p>Yes. If you prefer to keep your contribution private, select the \"Make Anonymous\" option during checkout. Your name will not appear on public donor walls or campaign pages, though your support still directly reaches the cause.</p>`
        },
        {
            mainTitle: "What should I do if I make a mistake while donating or have payment issues?",
            description: `<p>If you made an accidental mistake while donating, experienced a double debit due to a network glitch, or have any other concerns, please reach out to us right away at support@donify.in. Our team will assist you in resolving the issue promptly.</p>`
        },
        {
            mainTitle: "I can't find my donation receipt. How can I access it?",
            description: `<p>All your transaction receipts are stored in your Donify account dashboard under the Donation History tab for instant download. If you checked out as a guest, check your email inbox for the confirmation email containing your downloadable receipt link.</p>`
        },
        {
            mainTitle: "How does Donify select the non-profits featured on the platform?",
            description: `<p>We thoroughly vet grassroots organizations operating directly on the frontlines of social development. We focus on finding dedicated, high-intent non-profits that deliver measurable impact in their communities but lack the digital infrastructure to reach potential donors on their own.</p>`
        },
        {
            mainTitle: "Why is there an optional tip at checkout?",
            description: `<p>Leaving a tip is completely optional and goes directly toward covering Donify’s operational costs—such as running the platform, maintaining bank-grade security, and building digital tools for grassroots teams. Please note that the tip amount goes to Donify and does not reach the NGO. You can easily adjust or opt out of the tip amount at any point during checkout.</p>`
        },
        {
            mainTitle: "Can I request a refund for my donation?",
            description: `<p>Donations made to Donify are Non-refundable. However, we consider refund requests in cases of duplicate transactions or technical issues caused by Razorpay.</p> <p><b>To request a refund:</b></p><ul><li>Email <a href="mailto:support@donify.in">support@donify.in</a> within 7 days of the donation date.</li><li>Include your payment proof or transaction receipt.</li></ul> <p><strong>Note:</strong> Requests submitted after 7 days will not be eligible for a refund.</p>`
        },

    ];

    return (
        <>
            <section>
                <div className="faq-banner">
                    <h1>Frequently Asked Questions</h1>
                    <p>Have questions? Find quick answers about Donify and our fundraising platform.</p>
                </div>
                <div className="container">
                    <div className="faq-secA">
                        <Accordion data={AccordianData} />
                    </div> 
                </div>
            </section>
        </>
    )
}

export default FaqsPage