import React from "react";
import Button from "../../atoms/Button";
import Image from "next/image";
import Accordion from "../../molecules/Accordion";

const FaqSection = () => {
  const AccordianData = [
    {
      mainTitle: "Who can register as an NGO on this platform?",
      paragraph:
        "<p>Any legally recognized non-profit entity operating in India—including Registered Trusts, Societies, and Section 8 Companies—possessing a valid PAN Card and NGO Registration Certificate.</p>",
    },
    {
      mainTitle: "Is there any fee to register our NGO?",
      paragraph:
        "<p>Yes, there is a one-time onboarding charge, which is a pass-through expense for third-party verification. This covers setting up your dashboard, campaign tools, and legal background verification.</p>",
    },
    {
      mainTitle: "What documents are required for registration?",
      paragraph:
        "<p>To complete verification and activate your account, you need to upload:<ul> <li>NGO Registration Certificate (Trust Deed, MOA/AOA, or Society Registration Certificate) & NGO PAN Card</li> <li>12A / 12AB & 80G Exemption Certificates</li> <li>Cancelled Cheque or Bank Passbook copy (for the NGOs official account)</li> <li>Other basic NGO details</li> </ul></p>",
    },
    {
      mainTitle: "How long does the verification process take?",
      paragraph:
        "<p>Once the onboarding fee is settled and your documents are submitted, Team Donify verifies your credentials and background within <b>3 to 4 business days</b>. You will receive an email notification as soon as your Verified Status is active.</p>",
    },
    {
      mainTitle: "How are 80G tax exemption receipts issued to donors?",
      paragraph:
        "<p>All 80G tax exemption receipts are issued directly by <b>Donify Foundation Trust</b> to the donors. Partner NGOs do not need to issue individual tax receipts for contributions raised through the platform.</p>",
    },
    {
      mainTitle: "When can we launch our first fundraising campaign?",
      paragraph:
        "<p>Immediately after Team Donify grants your profile Verified Status. You can access your real-time dashboard to create, publish, and manage campaigns right away.</p>",
    },
    {
      mainTitle:
        "How and when are the raised funds transferred to our NGO bank account?",
      paragraph:
        "<p>Funds raised through your campaigns are settled directly into your NGO’s verified bank account on a regular schedule, with full, transparent tracking available on your dashboard.</p>",
    },
  ];
  return (
    <>
      <section>
        <div className="faq-sec" id="Faqs">
          <div className="vector-img rotate-infinite">
            <Image
              className=""
              src="/assets/vector/logo-vector-2.png"
              width={436}
              height={404}
              alt="vector"
            ></Image>
          </div>
          <div className="container">
            <div className="flex-box">
              <div className="col">
                <h2>Frequently Asked Questions</h2>
                <Button href="/contact-us" className="btn secondary-border">
                  Contact Us
                </Button>
              </div>
              <div className="col">
                <Accordion description={true} data={AccordianData} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default FaqSection;
