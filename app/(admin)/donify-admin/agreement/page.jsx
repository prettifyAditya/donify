"use client";

const formatCurrency = (value) => {
  if (value === null || value === undefined || value === "") return "Nil";
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  return `₹${n.toLocaleString("en-IN")}`;
};

const formatPercentage = (value) => {
  if (value === null || value === undefined || value === "") return "Nil";
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  return `${n}%`;
};

const sheetValue = (value, fallback = "-") => {
  if (value === null || value === undefined || value === "") return fallback;
  return String(value);
};

export default function AgreementPdfPage({ values = {} }) {
  const ngo = values.ngo || {};
  const bank = values.bank || {};
  const fees = values.fees || {};
  const isVerified =
    values.isNGOVerified === 1 ||
    values.isNGOVerified === "1" ||
    values.isVerified === 1 ||
    values.isVerified === true ||
    values.IsNGOVerified === 1 ||
    values.IsNGOVerified === "1";

  const isAgreementActive =
    values.isNGOAgreement === 1 ||
    values.isNGOAgreement === "1" ||
    values.isNGOAgreement === true ||
    values.IsNGOAgreement === 1 ||
    values.IsNGOAgreement === "1" ||
    values.isAgreementActive === 1 ||
    values.isAgreementActive === true;

  const executionDate = new Date();
  const executionDay = executionDate.getDate();
  const executionDaySuffix =
    executionDay % 100 >= 11 && executionDay % 100 <= 13
      ? "th"
      : ["th", "st", "nd", "rd"][Math.min(executionDay % 10, 3)];

  const formatDT = (d) => {
    const obj = d ? new Date(d) : executionDate;
    const valid = isNaN(obj.getTime()) ? executionDate : obj;
    const dateStr = valid.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const timeStr = valid.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    return `${dateStr}, ${timeStr}`;
  };

  const formattedDateTime = formatDT(
    values.verifiedDateTime || values.verifiedDate || ngo.effectiveDate,
  );

  const formattedDate =
    values.verifiedDate ||
    (ngo.effectiveDate
      ? new Date(ngo.effectiveDate).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      : executionDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }));

  const ngoName = ngo.name || "";

  // Separate approval date/time for "Approved by Donify Foundation Trust"
  const approvedFormattedDateTime = values.approvedDateTime
    ? formatDT(values.approvedDateTime)
    : formatDT();

  function PageChrome({ page, total = 31 }) {
    return (
      <>
        <img
          className="page-brand-header"
          src="/assets/images/logo/header.svg"
          alt=""
        />
        <div className="page-footer">
          {isAgreementActive && (
            <span className="approved-by">
              Approved by Donify Foundation Trust | {approvedFormattedDateTime}
            </span>
          )}
          <span className="signature">
            {isVerified && ngoName
              ? `Executed by: ${ngoName} |  ${formattedDateTime}`
              : "Signature________________"}
          </span>
          <img
            className="page-brand-footer"
            src="/assets/images/logo/footer.svg"
            alt=""
          />
          <span className="page-num">Page {page} of {total}</span>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="pdf-root">
        <style>{`
        * { box-sizing: border-box; }

        html, body {
          margin: 0;
          padding: 0;
          background: #e8e8e8;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
          color-adjust: exact;
        }

        body {
          font-family: "Times New Roman", Times, Georgia, serif;
          color: #000;
          font-size: 16px;
          line-height: 28px;
        }

        /* html2canvas mis-reads "normal" letter-spacing and CSS zoom, which
           glues words together (THISAGREEMENT) and overlaps glyphs. */
        .pdf-root, .page, .page p, .page li, .page h1, .page h2, .page h3 {
          font-family: "Times New Roman", Times, Georgia, serif;
          letter-spacing: 0.01px;
          word-spacing: 0.01px;
          font-kerning: none;
          font-variant-ligatures: none;
          text-rendering: geometricPrecision;
        }

        html.pdf-export,
        html.pdf-export body {
          zoom: 1 !important;
          background: #fff;
        }
        html.pdf-export .page {
          margin: 0;
          box-shadow: none;
        }

        .page {
          position: relative;
          width: 816px;
          height: 1056px;
          margin: 20px auto;
          padding: 88px 96px 156px 96px;
          background: #fff;
          box-shadow: 0 1px 4px rgba(0,0,0,.3);
          overflow: hidden;
          break-after: page;
        }
       .pdf-root > .page:last-child {
            break-after: auto;
            page-break-after: auto;
        }

        /* Stretch to the page box; padding is equal on both sides so
           background-position:center is the true X/Y midpoint of the sheet. */
        .page::before {
          content: "";
          position: absolute;
          top: 0;
          right: 0;
          bottom: 0;
          left: 0;
          width: auto;
          height: auto;
          background-image: url("/assets/images/logo/logo-donify-circle.svg");
          background-repeat: no-repeat;
          background-position: center center;
          background-size: 449px auto;
          opacity: 0.08;
          z-index: 0;
          pointer-events: none;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .page > * {
          position: relative;
          z-index: 1;
        }
        .page > .page-brand-header,
        .page > .page-footer {
          position: absolute;
        }

        p {
          margin: 0 0 12px 0;
          text-align: justify;
          text-justify: inter-word;
          font-size: 16px;
          line-height: 28px;
        }

        h1 {
          font-size: 19px;
          font-weight: bold;
          text-align: center;
          margin: 20px 0 20px 0;
          line-height: 28px;
          text-transform: uppercase;
        }
        h2 {
          font-size: 16px;
          font-weight: bold;
          text-align: left;
          margin: 16px 0 10px 0;
          line-height: 28px;
        }
        h3 {
          font-size: 16px;
          font-weight: bold;
          margin: 14px 0 8px 0;
          line-height: 28px;
        }

        .doc-title {
          font-size: 19px;
          font-weight: bold;
          text-align: center;
          margin: 0 0 8px 0;
          line-height: 28px;
          text-transform: uppercase;
        }
        .doc-subtitle {
          font-size: 16px;
          text-align: center;
          font-style: italic;
          margin: 0 0 32px 0;
          line-height: 28px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin: 10px 0 14px 0;
          font-size: 14px;
          line-height: 22px;
        }
        th, td {
          border: 1px solid #000;
          padding: 5px 7px;
          vertical-align: top;
          text-align: left;
        }
        th { background: #d9d9d9; font-weight: bold; }

        /* Table head row: extra padding so head cells have height */
        table thead th {
          padding: 14px 8px;
          height: 70px;
          vertical-align: top;
        }

        ul, ol {
          margin: 6px 0 12px 22px;
          padding: 0;
        }
        li {
          margin: 0 0 6px 0;
          text-align: justify;
          font-size: 16px;
          line-height: 28px;
        }

        /* Sub-points: indent + bold only the number label */
        .sub-point {
          padding-left: 32px;
          margin: 0 0 12px 0;
          text-align: justify;
          font-size: 16px;
          line-height: 28px;
        }
        .sub-point .sp {
          font-weight: bold;
        }

        .page-brand-header {
          position: absolute;
          top: 14px;
          left: 40px;
          height: 54px;
          width: auto;
          max-width: 160px;
          object-fit: contain;
          object-position: left top;
          opacity: 1;
          z-index: 3;
          pointer-events: none;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .page-footer {
          position: absolute;
          left: 48px;
          right: 48px;
          bottom: 8px;
          height: 132px;
          z-index: 2;
          font-size: 13.33px;
          line-height: 18px;
        }
        .page-footer .approved-by {
          position: absolute;
          left: 0;
          top: 0;
          max-width: 48%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 11px;
          font-weight: bold;
          color: #000;
          z-index: 4;
        }
        .page-footer .signature {
          position: absolute;
          right: 0;
          top: 0;
          max-width: 48%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 11px;
          font-weight: bold;
          color: #000;
          z-index: 4;
        }
        .page-brand-footer {
          position: absolute;
          left: auto;
          right: -48px;
          bottom: 20px;
          width: 796px;
          height: 83px;
          max-width: none;
          object-fit: contain;
          object-position: right center;
          opacity: 1;
          pointer-events: none;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .page-footer .page-num {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          text-align: center;
          font-size: 12px;
        }

        .sig-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
          margin-top: 30px;
        }
        .sig-block p {
          margin: 0 0 14px 0;
          text-align: left;
          font-size: 16px;
          line-height: 28px;
          white-space: pre;
        }

        .field-blank {
          display: inline-block;
          min-width: 130px;
          border-bottom: 1px solid #000;
          vertical-align: bottom;
        }

        @media screen and (max-width: 900px) {
          html:not(.pdf-export) body { zoom: 0.85; }
        }
        @media screen and (max-width: 720px) {
          html:not(.pdf-export) body { zoom: 0.75; }
        }

        @media print {
          html, body {
            background: #fff;
            margin: 0;
            padding: 0;
            zoom: 1 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            color-adjust: exact;
          }
          .page {
            margin: 0;
            box-shadow: none;
            page-break-after: always;
            break-after: page;
          }
          
          .page::before,
          .page-brand-header,
          .page-brand-footer {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
        @page {
          size: 816px 1056px;
          margin: 0;
        }
      `}</style>

        {/* PAGE 1 */}
        <div className="page">
          <h1 className="doc-title">MASTER NGO PLATFORM PARTICIPATION AGREEMENT</h1>
          <p className="doc-subtitle">
            (A reusable framework agreement between Donify Foundation Trust and each
            Participating NGO, to be read together with the executed Schedule-A
            applicable to such NGO.)
          </p>

          <p>
            THIS AGREEMENT is made on this {executionDay}{executionDaySuffix} day of{" "}
            {executionDate.toLocaleString("en-IN", { month: "long" })}, {executionDate.getFullYear()} (&quot;Execution Date&quot;) BETWEEN
            DONIFY FOUNDATION TRUST, a public charitable trust registered under the
            Indian Trusts Act, 1882 / applicable State legislation, Registration No –
            2026/10/IV/876 in Book No: IV, Volume No: 5470, having its registered
            office at G-11-B, Kalkaji, New-Delhi - 110019 (&quot;Donify&quot;, which
            expression includes its successors and permitted assigns) of the FIRST
            PARTY;
          </p>

          <p>
            AND the NGO named and described in Schedule-A hereto (&quot;NGO&quot;,
            which expression includes its successors and permitted assigns) of the
            SECOND PARTY. Donify and the NGO are hereinafter individually a
            &quot;Party&quot; and collectively the &quot;Parties&quot;.
          </p>

          <h2>RECITALS</h2>

          <p>
            <strong>A.</strong> Donify owns, operates and manages a digital
            fundraising platform that enables members of the public (the
            &quot;Donors&quot;) to make donation voluntarily, donor-directed
            charitable contributions to eligible non-profit organisations and
            charitable institutions registered on the Platform, subject to the terms
            and conditions governing the Platform and applicable laws.
          </p>

          <p>
            <strong>B.</strong> In providing the Platform, Donify acts as a Platform
            Operator and Fundraising Facilitator. It makes available the underlying
            technology, payment infrastructure and donor interface; it does not
            select the beneficiary NGO on a Donor&apos;s behalf, exercise discretion
            over which NGO receives a given Donation, or carry out the charitable
            activities of any NGO registered on the Platform; and it does not, by
            reason of operating the Platform, become a trustee, owner, member,
            director or controller of any such NGO and in the event a Donor makes a
            general or undesignated donation without specifying a beneficiary NGO,
            the Donor hereby authorises
          </p>

          <PageChrome page={1} />
        </div>

        {/* PAGE 2 */}
        <div className="page">
          <p>
            Donify to allocate such donation, in its sole
            and absolute discretion, to one or more NGOs listed on the Platform,
            including by way of equal distribution or such other allocation
            methodology as Donify may determine in good faith, consistent with the
            charitable purposes of the Platform.
          </p>
          <p>
            <strong>C.</strong> The NGO named in Schedule-A is an independent legal
            entity, duly constituted and registered under the laws of India, carrying
            on genuine charitable activities consistent with its objects, and desires
            to be onboarded onto the Platform to receive Donor-directed Donations
            facilitated by Donify.
          </p>

          <p>
            <strong>D.</strong> The NGO has represented that it possesses all
            registrations, approvals and permissions necessary to lawfully receive
            and utilise charitable donations, and has agreed to comply with the terms
            of this Agreement.
          </p>

          <p>
            <strong>E.</strong> Relying on such representations, and subject to the
            terms of this Agreement, Donify has agreed to onboard the NGO onto the
            Platform and provide the Services.
          </p>

          <p>
            NOW, THEREFORE, in consideration of the mutual covenants contained
            herein, the Parties agree as follows:
          </p>

          <h1>PART I — PRELIMINARY</h1>

          <p>
            <strong>1. Definitions.</strong> The expressions below have the meanings
            assigned to them, and cognate expressions are construed accordingly:
          </p>

          <table>
            <thead>
              <tr>
                <th style={{ width: "30%" }}>Term</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Agreement</td>
                <td>
                  This Master NGO Platform Participation Agreement, including its
                  recitals and Schedules A to F, as amended under Clause 44.
                </td>
              </tr>
              <tr>
                <td>Applicable Law</td>
                <td>
                  All statutes, rules, regulations and directions of a Governmental
                  Authority applicable to the Parties, including the Income Tax Act,
                  2025, FCRA, 2010, the Companies Act, 2013, the IT Act, 2000, the
                  DPDP Act, 2023 and PMLA, 2002.
                </td>
              </tr>

            </tbody>
          </table>

          <PageChrome page={2} />
        </div>

        {/* PAGE 3 */}
        <div className="page">
          <table>
            <tbody>
              <tr>
                <td>Confidential Information</td>
                <td>
                  All non-public information disclosed by a Party in connection with
                  this Agreement, including financial data, Donor information,
                  business strategies, technology and the terms of this Agreement,
                  but excluding information that is or becomes public knowledge
                  through no fault of the receiving Party, was lawfully known to the
                  receiving Party prior to disclosure, or is independently developed
                  without reference to the disclosing Party&apos;s information.
                </td>
              </tr>
              <tr><td style={{ width: "30%" }}>CSR</td><td>Corporate Social Responsibility under Section 135 of the Companies Act, 2013 and rules framed thereunder.</td></tr>
              <tr><td>Delisting Event</td><td>Any of the events described in the second paragraph of Clause 30 entitling Donify to permanently remove the NGO&apos;s profile from the Platform.</td></tr>
              <tr><td>Donation(s)</td><td>A voluntary contribution made by a Donor through the Platform to the NGO selected by such Donor, net of the Platform Service Fee.</td></tr>
              <tr><td>Donify</td><td>Donify Foundation Trust, acting in its capacity as Platform Operator and Fundraising Facilitator under this Agreement.</td></tr>
              <tr><td>Donor(s)</td><td>Any person who accesses the Platform and makes a Donation to an NGO listed on it.</td></tr>
              <tr><td>Effective Date</td><td>The date of execution of Schedule-A by both Parties, from which this Agreement binds the NGO named therein.</td></tr>
              <tr><td>Force Majeure Event</td><td>An event beyond a Party&apos;s reasonable control of the nature described in Clause 36, rendering performance of that Party&apos;s obligations impossible or impracticable.</td></tr>
              <tr><td>Governmental Authority</td><td>Any government, statutory authority, regulator, tribunal or agency having jurisdiction over the Parties, including MHA (FCRA Wing), the Income Tax Department and the RBI.</td></tr>
              <tr><td>Insolvency Event</td><td>In relation to a Party, the passing of a resolution for its winding-up, the appointment of a receiver, liquidator, administrator or resolution professional over the whole or substantially the whole of its assets, the admission of an insolvency petition under the Insolvency and Bankruptcy Code, 2016, or any analogous event under Applicable Law.</td></tr>
            </tbody>
          </table>

          <PageChrome page={3} />
        </div>

        {/* PAGE 4 */}
        <div className="page">
          <table>
            <tbody>
              <tr><td style={{ width: "30%" }}>Key Functionary</td><td>A trustee, director, member of the governing board, chief executive, or authorised signatory of a Party.</td></tr>
              <tr><td>NGO</td><td>The not-for-profit entity described in Schedule-A that has been onboarded onto the Platform.</td></tr>
              <tr><td>Platform</td><td>The website, mobile application, APIs, payment-gateway integrations and allied digital infrastructure through which Donify renders the Services.</td></tr>
              <tr><td>Platform Policies</td><td>The content, brand-usage, refund, grievance-redressal, privacy and fair-fundraising policies of Donify set out or referenced in Schedule-E, as amended from time to time.</td></tr>
              <tr><td>Platform Service Fee</td><td>The aggregate charges payable to Donify as set out in Schedule-B.</td></tr>
              <tr><td>Schedule-A</td><td>The schedule recording the NGO&apos;s particulars, registrations, authorised signatories, Platform Fee and Effective Date.</td></tr>
              <tr><td>Services</td><td>The services described in Clause 6.</td></tr>
              <tr><td>Settlement</td><td>The periodic transfer by Donify to the NGO&apos;s designated bank account of Donations earmarked for it, net of the charges mentioned as per Schedule-B.</td></tr>
              <tr><td>Term</td><td>The period for which this Agreement subsists, as set out in Clause 37.</td></tr>
            </tbody>
          </table>

          <p>
            <strong>2. Interpretation.</strong> In this Agreement: (a) words
            importing the singular include the plural and vice versa; (b) references
            to Clauses and Schedules are to clauses of, and schedules to, this
            Agreement; (c) headings are for convenience only and do not affect
            construction; (d) references to a statute include amendments,
            re-enactments and rules framed thereunder; (e) &quot;include&quot; and
            &quot;including&quot; are illustrative and not limiting; and (f)
            references to a Party include its successors and permitted assigns.
          </p>

          <PageChrome page={4} />
        </div>

        {/* PAGE 5 */}
        <div className="page">
          <p>
            <strong>3. Order of Precedence.</strong> This Agreement, together with
            Schedule-A, constitutes a single, integrated contract as between Donify
            and the specific NGO named in Schedule-A, notwithstanding that the body
            of this Agreement is common to all NGOs onboarded onto the Platform. In
            the event of any conflict: (a) the body of this Agreement prevails over
            Schedules B to F; (b) Schedule-A prevails over the body and over all
            other Schedules solely as to NGO-specific particulars, including name,
            registration numbers, bank details, the applicable fees and any
            exclusivity arrangement; and (c) as between Schedules B to F, each
            governs the specific subject matter it addresses.
          </p>

          <h1>PART II — APPOINTMENT</h1>

          <p>
            <strong>4. Engagement of Platform Services.</strong> Pursuant to this
            Agreement, Donify shall make the Platform available to the NGO and shall
            provide the Services for the limited purpose of facilitating
            Donor-directed Donations to the NGO through the Platform, on a
            non-exclusive basis (unless otherwise expressly agreed in Schedule-A),
            and the NGO shall participate in the Platform subject to the terms and
            conditions of this Agreement.
          </p>

          <h2>5. Nature of Relationship</h2>

          <p>
            The Parties are independent contracting parties, and the following
            provisions record, for the avoidance of regulatory or commercial
            ambiguity, the precise legal character of their relationship:
          </p>

          <p className="sub-point">
            <span className="sp">5.1</span> No Partnership. No partnership, joint
            venture or employment relationship, whether under the Indian Partnership
            Act, 1932 or otherwise, is created between the Parties, and neither
            Party shall represent to any Donor, Governmental Authority or other third
            party that one exists.
          </p>



          <PageChrome page={5} />
        </div>

        {/* PAGE 6 */}
        <div className="page">
          <p className="sub-point">
            <span className="sp">5.2</span> No General Agency. Save for the narrow,
            technical and revocable authority to receive Donations into a collection
            or nodal account and remit the earmarked balance to the NGO under Clause
            12 and Clause 16, Donify is not a general agent of the NGO, and the NGO
            is not an agent of Donify. Neither Party may bind, represent or incur
            liability in the name of the other, except as expressly authorised in
            writing.
          </p>

          <p className="sub-point">
            <span className="sp">5.3</span> No Trusteeship, Ownership or Control. The
            NGO is, and remains, an independent legal entity, separately governed and
            separately accountable under Applicable Law for its own objects,
            governance and utilisation of funds. Donify acquires no ownership,
            trusteeship, directorship, membership or controlling interest in the NGO
            by virtue of this Agreement, and onboarding does not amount to an
            amalgamation, merger or affiliation of the NGO with Donify for any
            legal, regulatory or tax purpose.
          </p>

          <p className="sub-point">
            <span className="sp">5.4</span> Limited Fiduciary Duty. The only
            fiduciary duty created by this Agreement is Donify&apos;s limited duty,
            described in Clause 13, to remit earmarked Donations, net of the
            Platform Service Fee, to the NGO. That duty does not extend to, and
            shall not be construed as extending to, the NGO&apos;s governance,
            programmatic decisions or charitable activities.
          </p>

          <p>
            <strong>6. Scope of Platform Services.</strong> Subject to the terms of
            this Agreement, Donify shall provide and operate the Platform and render
            the following Services to the NGO: (a) a donor-facing profile page; (b)
            payment gateway integration for receipt of Donor-directed Donations; (c)
            donor management and communication; (d) periodic Settlement of
            Donations; (e) marketing and promotional support, at Donify&apos;s sole
            discretion; and (f) general guidance on compliance matters relating to
            Donations routed through the Platform (collectively, the
            &quot;Services&quot;).
          </p>

          <p>
            The Services are limited to facilitating digital fundraising and do not
            extend to the NGO&apos;s governance, administration, charitable
            activities or statutory compliance, all of which shall remain the sole
            responsibility of the NGO. Donify does not guarantee any minimum
            Donations, fundraising target or fundraising success, and all Donations
            are voluntary and made solely at the discretion of Donors. Donify may
            modify, suspend or discontinue any feature of the Platform at its
            discretion, provided that any accrued Settlement obligations remain
            unaffected.
          </p>



          <PageChrome page={6} />
        </div>

        {/* PAGE 7 */}
        <div className="page">
          <h1>PART III — ELIGIBILITY &amp; ONBOARDING</h1>

          <p>
            <strong>7. Eligibility Criteria.</strong> Only entities validly
            registered as a public charitable trust, a society under the Societies
            Registration Act, 1860 (or applicable State legislation), or a Section 8
            company, and holding registration under section 332 and 354 of Income
            Tax Act 2025 (Erstwhile section 12A and 80G of Income Tax Act 1961).
            Donify may prescribe additional eligibility criteria at its discretion,
            including minimum vintage, satisfactory track record, and absence of
            adverse regulatory history.
          </p>
          <p>
            <strong>8. Due Diligence.</strong> Donify may, but is not obliged to,
            conduct due diligence on the NGO before and during the Term, whether
            directly or through third-party verification agencies, including
            verification of registration certificates, financial statements,
            credentials of trustees/directors and past track record. Donify may at
            any time require updated documents or clarifications to verify continued
            eligibility, to be furnished within 15 days of request, failing which
            the NGO&apos;s profile may be suspended pending verification.
          </p>

          <p>
            <strong>9. Onboarding Requirements.</strong> The NGO shall complete the
            onboarding formalities prescribed by Donify, including submission of
            constitutional documents, statutory registrations, the documents listed
            in Schedule-D, bank particulars, and execution of Schedule-A. No
            Donation shall be collected for the NGO until Donify confirms completion
            of onboarding and activates the NGO&apos;s profile.
          </p>

          <h2>10. Representations and Warranties</h2>

          <p>
            Each Party represents and warrants to the other, as at the Execution
            Date and on a continuing basis throughout the Term (the &quot;Repeating
            Warranties&quot;), that it is duly constituted and in good standing
            under Applicable Law, that it has full power and authority to execute
            and perform this Agreement, and that all documents, registrations and
            certificates furnished to the other Party are true, accurate, complete
            and subsisting.
          </p>



          <PageChrome page={7} />
        </div>

        {/* PAGE 8 */}
        <div className="page">
          <p>
            The NGO further represents and warrants, on a Repeating Warranty basis,
            that:
          </p>

          <p className="sub-point">
            <span className="sp">10.1</span> it holds all licences and registrations
            necessary to lawfully receive and utilise the Donations, including
            registration under section 332 and 354 of Income Tax Act 2025 (Erstwhile
            section 12A and 80G of Income Tax Act 1961) and registration under CSR
            regulations of the Companies Act 2013, FCRA registration or prior
            permission, where applicable;
          </p>

          <p className="sub-point">
            <span className="sp">10.2</span> neither it nor any of its Key
            Functionaries are debarred, blacklisted, under investigation, or subject
            to any adverse order of a Governmental Authority;
          </p>

          <p className="sub-point">
            <span className="sp">10.3</span> it shall utilise Donations solely for
            its stated charitable objects and not for any commercial, political or
            unlawful purpose; and
          </p>

          <p className="sub-point">
            <span className="sp">10.4</span> it maintains proper books of account
            and complies with its statutory filing obligations under Applicable Law.
          </p>

          <p>
            Donify further represents and warrants, on a Repeating Warranty basis,
            that:
          </p>

          <p className="sub-point">
            <span className="sp">10.5</span> it holds valid Licenses/Registrations
            including registration under section 332 and 354 of Income Tax Act 2025
            (Erstwhile section 12A and 80G of Income Tax Act 1961) and registration
            under CSR regulations of the Companies Act 2013, FCRA registration or
            prior permission, where applicable;
          </p>

          <p className="sub-point">
            <span className="sp">10.6</span> it has the requisite authority and
            technological capability to operate the Platform and render the
            Services; and
          </p>

          <p className="sub-point">
            <span className="sp">10.7</span> it shall exercise reasonable care and
            diligence in facilitating and settling Donations, subject to the
            disclaimer at Clause 34.
          </p>

          <p>
            A breach of any Repeating Warranty shall be treated as a breach of this
            Agreement occurring on the date on which the underlying facts giving
            rise to such breach first arose, without prejudice to the remedies
            available under Part VIII and Part IX of this Agreement.
          </p>

          <PageChrome page={8} />
        </div>

        {/* PAGE 9 */}
        <div className="page">

          <p>
            <strong>11. Continuing Obligations.</strong> The NGO shall promptly
            inform Donify of any change in its registration status, legal status,
            key functionaries or bank account particulars, and shall furnish the KYC
            documents in Schedule-D at onboarding and update them upon material
            change; Donify may decline to onboard, or may suspend, any NGO with
            incomplete or unsatisfactory KYC. Each Party shall promptly disclose to
            the other any actual or potential conflict of interest arising in
            connection with this Agreement, including where a trustee, director or
            key functionary of one Party holds a material interest in the other, and
            shall recuse itself from decisions materially affected by such conflict.
          </p>
          <h1>PART IV — DONATIONS &amp; SETTLEMENT</h1>

          <p>
            <strong>12. Donation Collection.</strong> Donations made by Donors
            through the Platform in favour of the NGO shall be received by Donify
            into its own bank account, solely for the administrative convenience of
            aggregating multi-NGO collections through a single payment-gateway
            integration and processing Settlement in an orderly manner. Where
            mutually agreed and recorded in Schedule-B, Donify may instead route
            Donations through any other payment collection or settlement system
            maintained with a scheduled bank or authorised payment aggregator, in
            compliance with the guidelines issued by the Government of India /
            Reserve Bank of India from time to time.
          </p>

          <p>
            <strong>13. Ownership of Donations.</strong> Each Donation is earmarked
            for the NGO selected by the Donor, and beneficial ownership vests in
            that NGO from the moment of successful payment, subject only to
            deduction of the Platform Service Fee. Pending Settlement, Donify holds
            earmarked Donations as a limited fiduciary for the benefit of the
            respective NGO, as described in Clause 5.3; such amounts do not form
            part of Donify&apos;s general funds and are not available to its
            creditors.
          </p>

          <p>
            <strong>14. Platform Service Fee.</strong> Donify shall be entitled to
            deduct the Platform Service Fee, calculated per Schedule-B, as
            consideration for the Services, prior to Settlement of the balance to

          </p>

          <PageChrome page={9} />
        </div>

        {/* PAGE 10 */}
        <div className="page">
          <p>
            the NGO. The fee structure may be revised by Donify on not less than
            thirty (30) days&apos; prior written notice, without retrospective
            effect on Donations already collected, and the aggregate charges levied
            on any single Donation shall be disclosed to the NGO with reasonable
            transparency. The NGO shall not solicit a Donor introduced through the
            Platform to donate outside the Platform, nor shall either Party
            otherwise act to circumvent the fee structure recorded in this Clause 14
            and Schedule-B, save where a Donor independently and without
            solicitation chooses an unconnected channel.
          </p>
          <p>
            <strong>15. Taxes.</strong> The Platform Service Fee is consideration
            for taxable services rendered by Donify and is subject to Goods and
            Services Tax at the applicable rate, reflected in Donify&apos;s tax
            invoice. Each Party is independently responsible for its own GST
            registration, compliance and return filing obligations, and for any
            withholding-tax or other tax obligation applicable to it under
            Applicable Law. Where the NGO is required by Applicable Law to deduct
            tax at source from any amount payable to Donify, it shall deduct only
            such amount as is legally required, remit the deducted amount to the
            appropriate Governmental Authority within the prescribed timelines, and
            furnish Donify with the corresponding tax deduction certificate; no such
            deduction shall be treated as a reduction of the Platform Service Fee
            actually earned by Donify for accounting purposes under Clause 16.
          </p>

          <p>
            <strong>16. Settlement Mechanism.</strong> Subject to satisfactory
            reconciliation, Donify shall remit to the NGO&apos;s bank account
            (Schedule-C) the net Donation amount, after deduction of the Platform
            Service Fee, within the Settlement cycle specified in Schedule-B,
            subject to applicable banking timelines and to no chargeback, dispute or
            regulatory hold being pending. Donify shall maintain a transaction-wise
            ledger and provide reconciliation statements, in the format at
            Schedule-F. Donify shall account for earmarked Donations as third-party
            funds rather than its own income, save for the Platform Service Fee,
            which alone is recognised as Donify&apos;s income. Each Party shall
            maintain accurate books of account for the period prescribed under
            Applicable Law, or seven (7) years, whichever is longer.
          </p>



          <PageChrome page={10} />
        </div>

        {/* PAGE 11 — moved 19 and part of 21 to next page */}
        <div className="page">
          <p>
            <strong>17. Refunds and Chargebacks.</strong> Where a Donor seeks a
            refund within seven (7) days of a Donation (or such other period as
            Schedule-E may specify) for payment error, unauthorised transaction or
            Platform malfunction, Donify may refund from undisbursed funds; where
            the amount is already settled, the NGO shall promptly remit it back on
            request. The NGO bears ultimate financial responsibility for chargebacks
            or reversals on Donations already settled to it, recoverable by
            deduction from future Settlements or direct demand. A Donation subject
            to a bona fide dispute as to intended recipient, consent, or regulatory
            permissibility may be held in abeyance pending resolution, without
            liability for delayed Settlement.
          </p>

          <h1>PART V — REGULATORY COMPLIANCE</h1>

          <p>
            <strong>18. Income Tax Compliance.</strong> The NGO shall, throughout
            the Term, maintain valid registration under section 332 and 354 of
            Income Tax Act 2025 (Erstwhile section 12A and 80G of Income Tax Act
            1961) and promptly furnish Donify copies of renewal orders and Income
            Tax Department communications affecting the same; lapse of either
            entitles Donify to suspend the NGO&apos;s profile under Clause 30. The
            NGO shall comply with all applicable Income Tax Act obligations,
            including returns of income, Form 10B/10BB audit reports, and Form 10BD
            statements and Form 10BE certificates for 80G-eligible Donations, within
            statutory timelines. Donify is solely responsible for issuing valid
            Section 80G receipts bearing its own particulars, whether directly or
            through the Platform&apos;s receipt-generation tool where authorised,
            and shall furnish accurate signatory and registration particulars for
            that purpose; Donify is not liable for receipt defects caused by
            inaccurate particulars furnished by the Donor.
          </p>

          <p>
            <strong>19. FCRA Compliance.</strong> Where the NGO receives or proposes
            to receive Donations from a foreign source within the meaning of the
            Foreign Contribution (Regulation) Act, 2010, the NGO warrants that it
            holds valid FCRA registration or prior permission and maintains a
            designated FCRA bank account. Donify shall not route, and the NGO shall
            not accept through the Platform, any foreign-sourced Donation unless
            FCRA compliance has been verified; any foreign contribution
            inadvertently received shall be dealt with strictly per FCRA and MHA
            directions, including return where legally required.
          </p>

          <PageChrome page={11} />
        </div>

        {/* PAGE 12 — moved CSR onwards */}
        <div className="page">
          <p>
            <strong>20. CSR Contributions.</strong> Where the NGO wishes to be held
            out as eligible to receive CSR contributions under Section 135 of the
            Companies Act, 2013, it shall furnish proof of Form CSR1 registration.
            Donify may display such CSR-eligibility status based solely on the
            documents furnished, without independently vouching for continued
            eligibility, responsibility for which remains solely the NGO&apos;s.
          </p>


          <h2>21. KYC / AML</h2>

          <p>
            The NGO shall furnish the KYC documents at Schedule-D at onboarding and
            update them promptly on material change. Without limiting the generality
            of the foregoing, each Party undertakes as follows:
          </p>

          <p className="sub-point">
            <span className="sp">21.1</span> Anti-Money Laundering. Both Parties
            shall comply with applicable anti-money-laundering and
            counter-terrorist-financing norms, including under the Prevention of
            Money Laundering Act, 2002, and shall cooperate with each other and with
            Governmental Authorities in respect of reporting obligations arising
            from suspicious transactions routed through the Platform.
          </p>

          <p className="sub-point">
            <span className="sp">21.2</span> Anti-Bribery and Anti-Corruption.
            Neither Party, nor its Key Functionaries, employees or agents, shall
            offer, give, solicit or accept any bribe or improper benefit, or engage
            in any corrupt, fraudulent, coercive or collusive practice, in
            connection with this Agreement, and each Party shall maintain adequate
            internal controls to prevent the same.
          </p>

          <p className="sub-point">
            <span className="sp">21.3</span> Sanctions. The NGO warrants that
            neither it nor any of its Key Functionaries is subject to any sanctions,
            debarment or watch-list designation by the United Nations Security
            Council, the Government of India, or any other competent authority, and
            that Donations shall not be utilised in a manner that would violate
            applicable sanctions or counter-terrorism-financing laws.
          </p>





          <PageChrome page={12} />
        </div>

        {/* PAGE 13 — 21.3 onwards */}
        <div className="page">
          <p>
            <strong>22. Reporting and Audit.</strong> The NGO shall submit periodic
            reports, in the format at Schedule-F, on utilisation of Platform-sourced
            Donations and material developments affecting its registration status,
            at least quarterly or as specifically required by the donor or whichever
            is earlier. Where a Donation is designated for a specific project or CSR
            purpose, the NGO shall furnish a signed utilisation certificate with
            expenditure statements, not later than the end of the following
            financial year or as required by the donor and on not less than seven
            (7) days&apos; written notice, Donify (directly or through an appointed
            Chartered Accountant / Independent Auditor) may audit the NGO&apos;s
            utilisation of Platform-sourced Donations and inspect the NGO&apos;s
            registered office, project sites and related records during normal
            business hours, and the NGO shall extend full cooperation, limited to
            such Donations.
          </p>


          <h1>PART VI — DATA &amp; INTELLECTUAL PROPERTY</h1>

          <p>
            <strong>23. Intellectual Property.</strong> All intellectual property in
            the Platform, including its software, source code, design, database,
            algorithms and Platform-generated analytics, is and remains
            Donify&apos;s exclusive property. All intellectual property in the
            NGO&apos;s own content, project materials and pre-existing brand assets
            remains the NGO&apos;s exclusive property. Content uploaded by the NGO
            is licensed to Donify on a non-exclusive, royalty-free basis solely for
            display on the Platform and related marketing during the term where the
            NGO has provided its consent in Schedule A.
          </p>

          <p>
            Donify shall be entitled to rely on such consent and shall assume that
            the NGO has obtained all necessary permissions, consents, licences, and
            approvals from the relevant persons or rights holders for the use of all
            photographs, videos, testimonials, logos, and other content uploaded or
            provided by the NGO, including their use for fundraising and marketing
            purposes. Donify shall not be responsible or liable for any claim
            arising from the NGO&apos;s failure to obtain such permissions or
            approvals.
          </p>

          <p>
            <strong>24. Branding.</strong> Donify grants the NGO a limited,
            non-exclusive, non-transferable, royalty-free right to state that it is
            registered on the Platform, subject to the brand guidelines at
            Schedule-E;
          </p>

          <PageChrome page={13} />
        </div>

        {/* PAGE 14 */}
        <div className="page">
          <p>
            the NGO shall not represent that it is owned or controlled
            by Donify. Either Party may use the other&apos;s name and logo strictly
            to identify the NGO&apos;s Platform participation, subject to prior
            written approval; such licence is personal, revocable and
            non-sub-licensable, terminates automatically on termination of this
            Agreement (whereupon the using Party shall cease all such usage within
            fifteen (15) days), and neither Party shall register, or assist in
            registering, the other&apos;s marks or any deceptively similar mark.
          </p>


          <p>
            <strong>25. Confidentiality.</strong> Each Party shall keep confidential
            all non-public information disclosed by the other in connection with
            this Agreement, including financial data, Donor information, business
            strategies and technology, and use it only for purposes connected with
            this Agreement, save where disclosure is legally required or the
            information is or becomes public through no fault of the receiving
            Party. Each Party is responsible for ensuring its personnel and
            representatives observe confidentiality obligations no less stringent
            than those in this Clause 25.
          </p>

          <p>
            <strong>26. Data Protection.</strong> Each Party shall process personal
            data of Donors and other individuals collected through the Platform in
            accordance with the Digital Personal Data Protection Act, 2023, the IT
            Act, 2000 and applicable rules. Donify acts as primary data fiduciary
            for Donor data collected via the payment interface; the NGO acts as an
            independent/joint data fiduciary for data shared with it for receipts
            and donor communication, and shall not use such data for any unrelated
            or unsolicited commercial purpose, nor retain it for longer than is
            necessary for such purposes and any applicable statutory retention
            requirement. Both Parties shall maintain a compliant, publicly
            accessible privacy policy, obtain necessary consents, and promptly
            notify each other and, where required, the relevant Governmental
            Authority and affected Data Principals, of any personal data breach,
            without undue delay. Any cross-border transfer of Donor personal data by
            either Party shall be undertaken only in a manner permitted under the
            Digital Personal Data Protection Act, 2023 and any notification issued
            by the Central Government thereunder.
          </p>

          <p>
            <strong>27. Cyber Security.</strong> Donify shall implement reasonable,
            industry-standard cyber-security measures to protect the Platform,
            including encryption of payment data, access controls and
          </p>

          <PageChrome page={14} />
        </div>



        {/* PAGE 16 — Part VII + 29 sub-points overflow moved to next page */}
        <div className="page">
          <p>
            periodic security audits, in keeping with the Information Technology (Reasonable
            Security Practices and Procedures and Sensitive Personal Data or
            Information) Rules, 2011 or successor rules. The NGO shall similarly
            maintain reasonable security over any Platform credentials, dashboards
            or APIs issued to it, and shall promptly report any suspected
            unauthorised access or security incident to Donify.
          </p>
          <h1>PART VII — PLATFORM GOVERNANCE</h1>

          <p>
            <strong>28. Platform Rules.</strong> The NGO shall comply with the
            Platform Policies at Schedule-E, as amended from time to time upon
            reasonable notice, governing content standards, campaign creation, donor
            engagement and use of the Platform&apos;s tools. The NGO shall not use
            the Platform to solicit or receive contributions for any political
            party, campaign or candidate, and shall not become an entity of a
            political nature that would render Platform Donations impermissible
            under FCRA or the Representation of the People Act, 1951. Where the
            NGO&apos;s objects include religious activity, Donations shall be
            utilised strictly for the charitable (as distinct from purely religious)
            purposes disclosed at onboarding, in a manner that does not jeopardise
            either Party&apos;s 80G eligibility.
          </p>

          <h2>29. Prohibited Activities</h2>

          <p>The NGO shall not, in connection with the Platform:</p>

          <p className="sub-point"><span className="sp">29.1</span> solicit Donations for any purpose outside its genuine charitable objects;</p>
          <p className="sub-point"><span className="sp">29.2</span> make false, exaggerated or unverifiable claims regarding beneficiaries or impact;</p>
          <p className="sub-point"><span className="sp">29.3</span> collect funds for an individual&apos;s personal benefit disguised as charitable fundraising;</p>
          <p className="sub-point"><span className="sp">29.4</span> redirect Donors introduced through the Platform to off-platform payment channels to avoid the Platform Service Fee; or</p>
          <p className="sub-point"><span className="sp">29.5</span> engage in any unlawful or fraudulent activity, or activity contrary to public policy.</p>



          <PageChrome page={15} />
        </div>

        {/* PAGE 17 —  30 */}
        <div className="page">
          <p>
            Donify may implement fraud-detection and risk-management measures,
            including transaction monitoring, hold periods and additional
            verification for unusually large or irregular Donations, and may
            withhold Settlement of any Donation reasonably suspected to be
            fraudulent, pending investigation, without liability to the NGO for such
            interim withholding.
          </p>


          <p>
            Donify may implement fraud-detection and risk-management measures,
            including transaction monitoring, hold periods and additional
            verification for unusually large or irregular Donations, and may
            withhold Settlement of any Donation reasonably suspected to be
            fraudulent, pending investigation, without liability to the NGO for such
            interim withholding.
          </p>

          <h2>30. Suspension and Delisting</h2>

          <p>
            Donify may, with or without prior notice where reasonably necessary to
            prevent harm, suspend the NGO&apos;s profile and Donation-collection
            facility upon:
          </p>

          <p className="sub-point"><span className="sp">30.1</span> lapse or cancellation of any registration referred to in Clause 18 or Clause 19;</p>
          <p className="sub-point"><span className="sp">30.2</span> reasonable suspicion of fraud, misrepresentation, diversion of funds or other unlawful activities;</p>
          <p className="sub-point"><span className="sp">30.3</span> failure to furnish requested documents or reports within the stipulated time; or</p>
          <p className="sub-point"><span className="sp">30.4</span> any breach of this Agreement not cured within fifteen (15) days of written notice, where curable.</p>

          <p>
            Donify may permanently delist the NGO from the Platform (each, a
            &quot;Delisting Event&quot;) where: (a) a suspension under Clause 30.1
            to 30.4 remains unresolved for sixty (60) days; (b) the NGO commits a
            material breach incapable of cure; (c) a regulatory, criminal or
            Insolvency Event is initiated against the NGO or any of its Key
            Functionaries; or (d) the NGO requests withdrawal, subject to completion
            of pending Settlements and reconciliation.
          </p>

          <p>
            In cases involving proven fraud, misappropriation of Donations or
            wilful misrepresentation, Donify shall forfeit and use the donation
            received as per its discretion and may additionally
          </p>

          <PageChrome page={16} />
        </div>

        {/* PAGE 18 — 31 + Part VIII + 32 */}
        <div className="page">
          <p>
            blacklist the NGO
            from future participation on the Platform and, subject to Applicable
            Law, share relevant information with regulators or law-enforcement
            agencies. Where the matter is resolved within sixty (60) days in favour
            of the NGO, Donify may release the withheld Donations in accordance with
            Applicable Law.
          </p>
          <p>
            <strong>31. Donor Grievances.</strong> Donify shall maintain a
            grievance-redressal mechanism for Donor complaints relating to the
            Platform and shall forward complaints relating to the NGO&apos;s
            programmatic conduct to the NGO, which shall address them within fifteen
            (15) days. The NGO may escalate grievances on Settlement delays, fee
            computation or Platform functioning through the mechanism notified by
            Donify, which shall use reasonable endeavours to resolve them within
            thirty (30) days.
          </p>

          <h1>PART VIII — RISK ALLOCATION</h1>

          <h2>32. Indemnity</h2>

          <p>
            The NGO shall indemnify, defend and hold harmless Donify, its trustees,
            officers, employees and agents from and against any and all losses,
            damages, penalties, costs and expenses (including reasonable legal
            costs) arising out of or in connection with:
          </p>

          <p className="sub-point"><span className="sp">32.1</span> any breach of the NGO&apos;s representations, warranties or obligations under this Agreement;</p>
          <p className="sub-point"><span className="sp">32.2</span> Mis-utilisation or diversion of Donations by the NGO;</p>
          <p className="sub-point"><span className="sp">32.3</span> any claim by a Donor, regulator or other third party arising from the NGO&apos;s programmatic conduct or its non-compliance with Applicable Law; or</p>
          <p className="sub-point"><span className="sp">32.4</span> any inaccurate, misleading or infringing content furnished by the NGO for display on the Platform.</p>

          <p>
            Donify shall indemnify, defend and hold harmless the NGO, its trustees,
            officers, employees and agents from and against losses directly arising
            from Donify&apos;s gross negligence, wilful
          </p>




          <PageChrome page={17} />
        </div>

        {/* PAGE 19 — remainder of 32 + 33-36 */}
        <div className="page">
          <p>
            misconduct or fraud in the
            operation of the Platform or the Settlement process.
          </p>
          <p>
            The indemnified Party shall: (a) promptly notify the indemnifying Party
            in writing of any claim in respect of which indemnification is sought,
            provided that a delay in giving such notice shall not relieve the
            indemnifying Party of its obligations except to the extent it is materially prejudiced by the delay;
          </p>

          <p>
            (b) permit the indemnifying Party,
            at its own cost, to control the defence and settlement of the claim,
            save that no settlement admitting liability on behalf of the indemnified
            Party shall be made without its prior written consent, not to be
            unreasonably withheld; and (c) provide reasonable cooperation and
            information in connection with the defence of the claim, at the
            indemnifying Party&apos;s cost.
          </p>

          <p>
            <strong>33. Limitation of Liability.</strong> Except for a Party&apos;s
            liability arising from fraud, wilful misconduct or obligations expressly
            assumed under this Agreement, neither Party shall be liable to the other
            for any indirect, incidental, special, consequential, exemplary or
            punitive damages, including any loss of reputation, goodwill,
            anticipated Donations or business opportunity. Donify&apos;s aggregate
            liability arising out of or in connection with this Agreement shall, in
            any event, not exceed the total Platform Service Fees received by Donify
            from the NGO during the one (1) month immediately preceding the event
            giving rise to the claim.
          </p>

          <p>
            <strong>34. Disclaimer.</strong> Donify does not guarantee any minimum
            quantum of Donations to the NGO, nor warrant uninterrupted, error-free
            or continuous Platform availability, and makes no representation as to
            any Donor&apos;s individual tax outcome. Donify shall not be liable to
            pay any compensation, damages or other monetary claims to the NGO
            arising out of or in connection with the use of, or inability to use,
            the Platform, except where such liability cannot be excluded under
            applicable law.
          </p>

          <p>
            <strong>35. Insurance.</strong> Each Party may, at its own discretion
            and cost, obtain such insurance cover (including professional indemnity,
            cyber-liability, or trustees&apos;/directors&apos; and officers&apos;
            liability insurance) as it considers appropriate to cover risks arising
            under this Agreement, without
          </p>

          <PageChrome page={18} />
        </div>

        {/* PAGE 20 — 35, 36, Part IX */}
        <div className="page">
          <p>
            obligation to name the other as
            co-insured, save as may be separately agreed in writing. Neither
            Party&apos;s insurance position, nor the absence of insurance, shall be
            construed to limit or extend the liability of either Party under Clause
            32 or Clause 33.
          </p>

          <p>
            <strong>36. Force Majeure.</strong> Neither Party is liable for failure
            or delay in performance to the extent caused by an event beyond its
            reasonable control, including acts of God, natural disaster, pandemic,
            war, riot, strike, governmental action, or failure of internet, banking
            or payment-gateway infrastructure, provided the affected Party promptly
            notifies the other and uses reasonable endeavours to mitigate the
            effect. Settlement of Donations already collected shall resume as soon
            as reasonably practicable after the event ceases; if such an event
            continues for ninety (90) consecutive days, either Party may terminate
            this Agreement under Clause 38.
          </p>

          <h1>PART IX — TERM &amp; TERMINATION</h1>

          <p>
            <strong>37. Term.</strong> This Agreement, as between Donify and the
            NGO, commences on the Effective Date and continues until terminated in
            accordance with Clause 38, unless a fixed initial term and renewal
            mechanism is instead recorded in Schedule-A.
          </p>

          <h2>38. Termination</h2>

          <p className="sub-point">
            <span className="sp">38.1</span> Either Party may terminate this
            Agreement for convenience upon not less than thirty (30) days&apos;
            prior written notice to the other.
          </p>

          <p className="sub-point">
            <span className="sp">38.2</span> Donify may terminate this Agreement
            with immediate effect by written notice on the occurrence of any
            delisting ground under Clause 30, or on the NGO&apos;s insolvency,
            winding-up or analogous proceeding.
          </p>

          <p className="sub-point">
            <span className="sp">38.3</span> The NGO may terminate this Agreement
            with immediate effect by written notice if Donify commits a material,
            uncured breach of its Settlement obligation under Clause 16, subject to
            a fifteen (15) day cure period following written notice of such breach.
          </p>

          <p className="sub-point">
            <span className="sp">38.4</span> Termination of this Agreement does
            not, of itself, extinguish either Party&apos;s accrued rights or
            obligations as at the date of termination.
          </p>

          <PageChrome page={19} />
        </div>

        {/* PAGE 21 — 39 + 40 + Part X start */}
        <div className="page">
          <h2>39. Consequences of Termination</h2>

          <p className="sub-point">
            <span className="sp">39.1</span> On termination, Donify shall deactivate
            the NGO&apos;s Platform profile and cease further collection of
            Donations for the NGO, and each Party shall cease use of the
            other&apos;s name, logo and brand assets under Clause 24.
          </p>

          <p className="sub-point">
            <span className="sp">39.2</span> Donify shall complete reconciliation
            and Settlement of all Donations collected up to the date of termination,
            net of the Platform Service Fee and any amounts properly withheld under
            Clause 17 or Clause 29, within the Settlement cycle specified in
            Schedule-B.
          </p>

          <p className="sub-point">
            <span className="sp">39.3</span> Each Party shall, within thirty (30)
            days of termination, return or securely destroy the other&apos;s
            Confidential Information in its possession, save for copies required to
            be retained under Applicable Law or Clause 26.
          </p>

          <p>
            <strong>40. Survival.</strong> Clause 13 (Ownership of Donations, to the
            extent of amounts not yet settled), Clause 16 (Settlement Mechanism),
            Clause 23 (Intellectual Property), Clause 25 (Confidentiality), Clause
            26 (Data Protection), Clause 17 (Refunds and Chargebacks), Clause 32
            (Indemnity), Clause 33 (Limitation of Liability), Clause 39
            (Consequences of Termination), and Part X (General Provisions) survive
            termination or expiry of this Agreement.
          </p>

          <h1>PART X — GENERAL PROVISIONS</h1>

          <p>
            <strong>41. Notices.</strong> Notices shall be in writing and delivered
            by hand, registered post/courier, or email, to the addresses and
            designated contacts specified in Schedule-A (or such other address or
            contact as a Party may notify to the other in writing from time to
            time), and are deemed received: (a) at the time of delivery, if
            delivered by hand; (b) five (5) days after posting, if sent by
            registered post or courier; or (c) at the time of transmission, if sent
            by email during business hours on a business day at the place of receipt
            (or, if sent thereafter, on the next business day), provided that no
            delivery-failure or bounce-back notification is received by the sender.
          </p>

          <PageChrome page={20} />
        </div>

        {/* PAGE 22 — 42, 43, 44, 45, 46 */}
        <div className="page">
          <p>
            <strong>42. Electronic Execution.</strong> This Agreement, Schedule-A,
            and all notices, reports and communications under this Agreement may be
            executed and exchanged electronically, including by email, through the
            Platform&apos;s dashboard, or by electronic/digital signature (including
            Aadhaar-based e-sign, where permissible) in accordance with the
            Information Technology Act, 2000, and shall be as valid and binding as
            physical execution; neither Party shall dispute the validity or
            enforceability of this Agreement solely on the ground that it was not
            physically signed or that it was executed by electronic means. Each
            Party shall bear its own responsibility for ensuring that this
            Agreement and Schedule-A are duly stamped in accordance with the
            stamp-duty legislation applicable at the place of execution or first
            receipt, as the case may be.
          </p>

          <p>
            <strong>43. Assignment.</strong> The NGO shall not assign, transfer,
            novate or sub-contract any of its rights or obligations under this
            Agreement without Donify&apos;s prior written consent. Donify may assign
            this Agreement, in whole or in part, to a successor entity, subsidiary
            or affiliate carrying on the Platform business, or in connection with
            its own reorganisation, upon written notice to the NGO, provided the
            assignee undertakes to be bound by this Agreement. This Agreement binds
            and benefits the Parties&apos; successors and permitted assigns.
          </p>

          <p>
            <strong>44. Amendment.</strong> Save for Schedule-A (amendable by
            mutual written agreement between Donify and the relevant NGO) and
            Schedules B to F (amendable by Donify on not less than thirty (30)
            days&apos; prior written notice, or immediately where necessitated by
            Applicable Law), no amendment to this Agreement is effective unless in
            writing and signed by authorised representatives of both Parties.
          </p>

          <p>
            <strong>45. Waiver.</strong> No failure or delay by either Party in
            exercising any right, power or remedy under this Agreement operates as a
            waiver, nor does any single or partial exercise preclude any further
            exercise. No waiver is effective unless in writing, signed by the
            waiving Party, and limited to the specific instance for which it is
            given.
          </p>



          <PageChrome page={21} />
        </div>

        {/* PAGE 23 — 47, 48 */}
        <div className="page">
          <p>
            <strong>46. Severability.</strong> If any provision of this Agreement
            is held invalid, illegal or unenforceable by a court or arbitral
            tribunal of competent jurisdiction, such provision shall be severed and
            the remaining provisions shall continue in full force and effect, and
            the Parties shall negotiate in good faith to replace the invalid
            provision with a valid one achieving, as nearly as possible, the same
            commercial effect.
          </p>

          <p>
            <strong>47. Entire Agreement.</strong> This Agreement, together with its
            Schedules, constitutes the entire agreement between Donify and the NGO
            named in Schedule-A on the subject matter, and supersedes all prior
            discussions, negotiations, representations and understandings, whether
            written or oral, save for fraud or fraudulent misrepresentation. It may
            be executed in counterparts, including electronic counterparts, each an
            original and together one instrument.
          </p>

          <p>
            <strong>48. Governing Law.</strong> This Agreement, and any
            non-contractual obligations arising out of or in connection with it,
            shall be governed by and construed in accordance with the laws of India,
            without reference to its conflict-of-laws principles. Each Party shall
            bear its own costs and expenses incurred in the negotiation,
            preparation and execution of this Agreement, save as otherwise awarded
            by a court or arbitral tribunal under Clause 49 or Clause 50.
          </p>

          <p>
            <strong>49. Dispute Resolution.</strong> Before invoking arbitration,
            the Parties shall use reasonable endeavours to resolve any dispute
            amicably through good-faith negotiation between authorised
            representatives for thirty (30) days, and may, by mutual agreement,
            refer the dispute to mediation before a mutually appointed mediator,
            without prejudice to either Party&apos;s right to subsequently invoke
            arbitration. Subject to Clause 50, the courts at the city in which
            Donify&apos;s registered office is situated will have exclusive
            jurisdiction over matters not required to be arbitrated, including
            applications for interim relief.
          </p>

          <PageChrome page={22} />
        </div>

        {/* PAGE 24 — 51 */}
        <div className="page">
          <p>
            <strong>50. Arbitration.</strong> Any dispute, controversy or claim
            arising out of or in connection with this Agreement, including as to its
            existence, validity, interpretation, breach or termination, that remains
            unresolved under Clause 49 shall be referred to and finally resolved by
            arbitration under the Arbitration and Conciliation Act, 1996, before a
            sole arbitrator appointed by mutual consent (or, absent consent within
            thirty (30) days, in accordance with the said Act). The seat and venue
            shall be the city in which Donify&apos;s registered office is situated,
            the language shall be English, and the award shall be final and binding,
            subject to the said Act.
          </p>

          <p>
            <strong>51. Matters Not Provided For.</strong> If any matter, situation
            or contingency arising under or in connection with this Agreement, or
            the conduct of either Party in connection with the Platform, is not
            expressly provided for in this Agreement or its Schedules, the same
            shall, in the first instance, be resolved by Donify acting reasonably,
            in good faith, and in a manner consistent with: (a) the express terms,
            general intent and commercial purpose of this Agreement; (b) Applicable
            Law; and (c) the Platform Policies. Donify shall communicate its
            determination to the NGO in writing, together with a brief statement of
            the basis for it. Such determination shall bind the Parties pending
            resolution of the matter through mutual agreement or, failing that,
            through the escalation and dispute resolution mechanism at Clause 49 and
            Clause 50, at the instance of either Party. Nothing in this Clause 51
            permits Donify to unilaterally alter, override or add to any express
            term of this Agreement or Schedule-A; any such change may only be made
            in accordance with Clause 44 (Amendment).
          </p>

          <PageChrome page={23} />
        </div>

        {/* PAGE 25 — SIGNATURES */}
        <div className="page">
          <h2>IN WITNESS WHEREOF</h2>

          <p>
            The Parties hereto have executed this Master NGO Platform Participation
            Agreement, together with Schedule-A, on the date first mentioned in
            Schedule-A.
          </p>

          <div className="sig-grid">
            <div className="sig-block">
              <p><strong>Approved by -</strong></p>
              <p>Donify Foundation Trust</p>
              <p>Name: ___________________________</p>
              <p>Designation: ______________________</p>
              <p>Place: ___________________________</p>
              <p>Date &amp; Time: {isAgreementActive ? formattedDateTime : "___________________________"}</p>
            </div>

            <div className="sig-block">
              <p><strong>Executed by -</strong></p>
              <p>For and on behalf of {ngoName || "the NGO"}</p>
              <p>Name: {isVerified && (ngo.signatoryName || ngoName) ? (ngo.signatoryName || ngoName) : "___________________________"}</p>
              <p>Designation: {isVerified ? "Authorised Signatory" : "______________________"}</p>
              <p>Place: ___________________________</p>
              <p>Date &amp; Time: {isVerified ? formattedDateTime : "___________________________"}</p>
            </div>
          </div>

          <div className="sig-grid" style={{ marginTop: "50px" }}>
            <div className="sig-block">
              <p><strong>Witness 1:</strong></p>
              <p>1. Name:</p>
              <p>2. Signature:</p>
              <p>3. Address:</p>
            </div>

            <div className="sig-block">
              <p><strong>Witness 2:</strong></p>
              <p>1. Name:</p>
              <p>2. Signature:</p>
              <p>3. Address:</p>
            </div>
          </div>

          <PageChrome page={24} />
        </div>

        {/* PAGE 26 — SCHEDULE-A part 1 */}
        <div className="page">
          <h1>SCHEDULE-A — NGO PARTICULARS</h1>

          <p style={{ textAlign: "justify", fontStyle: "italic" }}>
            (Completed and executed separately for each NGO onboarded onto the
            Platform. This is the only Schedule that changes upon onboarding of a
            new NGO; the body of the Agreement and Schedules B–F remain common and
            unaltered.)
          </p>

          <p><strong>1. Name of NGO:</strong> {sheetValue(ngo.name)}</p>
          <p><strong>2. Registered Address:</strong> {sheetValue(ngo.address)}</p>
          <p><strong>3. Legal Structure (Trust / Society / Section 8 Company):</strong> {sheetValue(ngo.legalStructure)}</p>
          <p>
            <strong>4. Date &amp; Authority of Registration:</strong>{" "}
            {sheetValue(ngo.registrationDate)} | {sheetValue(ngo.registrationAuthority)}
          </p>
          <p><strong>5. Registration No.:</strong> {sheetValue(ngo.registrationNumber)}</p>
          <p><strong>6. PAN:</strong> {sheetValue(ngo.pan)}</p>
          <p><strong>7. 332/12A Registration No. &amp; Validity:</strong> {sheetValue(ngo.twelveA)}</p>
          <p><strong>8. 354/80G Registration No. &amp; Validity:</strong> {sheetValue(ngo.eightyG)}</p>
          <p><strong>9. FCRA Registration No. &amp; Validity (if applicable):</strong> {sheetValue(ngo.fcra)}</p>
          <p><strong>10. CSR-1 Registration No. (if applicable):</strong> {sheetValue(ngo.csr1)}</p>
          <p><strong>11. GST Registration No. (if applicable):</strong> {sheetValue(ngo.gst)}</p>
          <p><strong>12. NGO Darpan ID issued by Niti Aayog:</strong> {sheetValue(ngo.ngoDarpan)}</p>
          <p>
            <strong>13. Authorised Signatory Name &amp; Designation:</strong>{" "}
            {sheetValue(ngo.signatoryName)} | {sheetValue(ngo.signatoryDesignation)}
          </p>
          <p><strong>14. Authorised Signatory Contact (Email ID and Phone):</strong> {sheetValue(ngo.signatoryContact)}</p>


          <PageChrome page={25} />
        </div>

        {/* PAGE 27 — SCHEDULE-A part 2 */}
        <div className="page">
          <p><strong>15. Notice Address (Clause 41):</strong> {sheetValue(ngo.noticeAddress)}</p>
          <p><strong>16. Effective Date:</strong> {sheetValue(ngo.effectiveDate)}</p>
          <p>17. Term (Clause 37, if fixed) / Renewal Mechanism (if any):</p>
          <p>18. Applicable Platform fee Slab (Schedule-B):</p>
          <p>19. Exclusivity Arrangement (Yes/No — Clause 4):</p>
          <p>
            20. Consent for use of NGO&apos;s name, logo, trademarks, photographs,
            videos and other promotional materials for Platform promotion and
            marketing (Yes/No - Clause 23):
          </p>

          <PageChrome page={26} />
        </div>

        {/* PAGE 28 — SCHEDULE-B */}
        <div className="page">
          <h1>SCHEDULE-B — FEES &amp; SETTLEMENT</h1>

          <p>
            Unless a bespoke slab is recorded in Schedule-A, the following applies
            to Donations collected through the Platform. Rates may be revised
            prospectively under Clause 14 on thirty (30) days&apos; prior written
            notice.
          </p>

          <table>
            <thead>
              <tr>
                <th>Component</th>
                <th>Basis</th>
                <th>Rate / Amount</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>On-boarding Charges</td>
                <td>One-time</td>
                <td>{fees.onboardingCharges > 0 ? formatCurrency(fees.onboardingCharges) : "Nil"}</td>
                <td>Payable upon execution of the Agreement</td>
              </tr>
              <tr>
                <td>Platform Fee</td>
                <td>% of gross Donation</td>
                <td>{fees.platformFee > 0 ? formatPercentage(fees.platformFee) : "Nil"}</td>
                <td>Clause 14</td>
              </tr>
              <tr><td>Payment Gateway Charges</td><td>% of gross / actuals</td><td>NA</td><td>Clause 14</td></tr>
              <tr><td>Administrative &amp; Compliance Charges</td><td>NA</td><td>NA</td><td>Clause 14</td></tr>
              <tr><td>GST on Platform Service Fee (if applicable)</td><td>% of fee</td><td>NA</td><td>Clause 15</td></tr>
              <tr><td>Settlement Cycle</td><td>Frequency</td><td>NA</td><td>Clause 16</td></tr>
              <tr><td>Minimum Settlement Threshold</td><td>Amount</td><td>NA</td><td>Clause 16</td></tr>
              <tr><td>Marketing</td><td>As per campaign / actuals / mutually agreed</td><td>NA</td><td>Applicable only in-case of marketing</td></tr>
            </tbody>
          </table>

          <PageChrome page={27} />
        </div>

        {/* PAGE 29 — SCHEDULE-C */}
        <div className="page">
          <h1>SCHEDULE-C — BANK DETAILS OF NGO</h1>

          <p><strong>Bank Name:</strong> {sheetValue(bank.name)}</p>
          <p><strong>Account Holder Name:</strong> {sheetValue(bank.accountHolder)}</p>
          <p><strong>Account Holder Mobile:</strong> {sheetValue(bank.mobile)}</p>
          <p><strong>Bank Name &amp; Branch:</strong> {sheetValue(bank.branchName)}</p>
          <p><strong>Account Number:</strong> {sheetValue(bank.accountNumber)}</p>
          <p><strong>IFSC Code:</strong> {sheetValue(bank.ifsc)}</p>
          <p><strong>Cancelled Cheque / Bank Letter Attached:</strong> {sheetValue(bank.chequeAttached, "No")}</p>

          <PageChrome page={28} />
        </div>

        {/* PAGE 30 — SCHEDULE-D part 1 */}
        <div className="page">
          <h1>SCHEDULE-D — ONBOARDING DOCUMENTS &amp; COMPLIANCE CHECKLIST</h1>

          <p>
            To be furnished at on-boarding and updated promptly upon any material
            change, and re-confirmed annually as part of the NGO&apos;s obligations
            under Clause 11, Clause 21 and Part V.
          </p>

          <h3>A. Constitutional and Registration Documents</h3>
          <ul>
            <li>Trust Deed / Memorandum &amp; Articles of Association / Bye-Laws, as applicable, and Certificate of Registration</li>
            <li>PAN Card of the NGO</li>
            <li>332 and 354 of Income Tax Act 2025 (Erstwhile 12A Registration Certificate / Order and 80G Registration Certificate / Order)</li>
            <li>FCRA Registration Certificate / Prior Permission Letter (if applicable)</li>
            <li>CSR-1 Registration Certificate (if applicable)</li>
            <li>GST Registration Certificate (if applicable)</li>
          </ul>

          <h3>B. Financial, Governance and Banking Documents</h3>
          <ul>
            <li>Audited Financial Statements for the preceding three (3) years</li>
            <li>List of Trustees / Governing Board Members with identity proof</li>
            <li>Board Resolution authorising execution of this Agreement and Schedule-A</li>
            <li>Cancelled Cheque / Bank Account Verification Letter, and Address Proof of Registered Office</li>
            <li>Annual Report / Activity Report for the preceding year</li>
            <li>Digital Signature Certificate of Authorised Signatory (if applicable)</li>
            <li>NGO Darpan ID</li>
          </ul>

          <PageChrome page={29} />
        </div>

        {/* PAGE 31 — SCHEDULE-D part 2 + E */}
        <div className="page">
          <h3>C. Ongoing Annual Compliance Confirmations</h3>
          <ul>
            <li>Annual self-certification of continued validity of 332 and 354 of Income Tax Act 2025 (Erstwhile section 12A and 80G of Income Tax Act 1961) (if applicable), FCRA registration</li>
            <li>Form 10B/10BB Audit Report and Form 10BD Statement of Donations for the relevant financial year</li>
            <li>Confirmation of no debarment, blacklisting or adverse regulatory action against the NGO or its key functionaries</li>
            <li>Utilisation Certificate(s) for project/purpose-specific Donations, as required under Clause 22</li>
            <li>Annual return filed with the Registrar of Societies / Registrar of Companies, as applicable</li>
            <li>ITR 7 Filing</li>
          </ul>

          <h1 style={{ marginTop: "40px" }}>SCHEDULE-E — PLATFORM POLICIES</h1>

          <p>
            The following policies of Donify are incorporated by reference into this
            Agreement and form part of the Platform Policies referred to in Clause
            28. Donify shall publish the current version of each policy on the
            Platform, and any amendment shall take effect as provided in Clause 44.
          </p>

          <ul>
            <li>Content and Campaign Guidelines — accuracy, decency and prohibition on misleading claims</li>
            <li>Brand and Logo Usage Guidelines for both Parties (Clause 24)</li>
            <li>Refund and Cancellation Policy applicable to Donors (Clause 17)</li>
            <li>Donor Grievance Redressal Policy (Clause 31)</li>
            <li>Data Privacy Policy applicable to Platform users (Clause 26)</li>
            <li>Fair Fundraising Practices Policy (prohibiting coercive or misleading solicitation)</li>
          </ul>

          <PageChrome page={30} />
        </div>

        {/* PAGE 32 — SCHEDULE-F */}
        <div className="page">
          <h1>SCHEDULE-F — REPORTING &amp; SETTLEMENT FORMATS</h1>

          <h3>Part A — Settlement Statement to be Provided by Donify (Clause 16)</h3>

          <table>
            <thead>
              <tr>
                <th>Sr. No.</th>
                <th>Date</th>
                <th>Gross Amt (₹)</th>
                <th>Platform Fee (₹)</th>
                <th>GST (₹)</th>
                <th>Net Settled (₹)</th>
                <th>UTR No.</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>1.</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
              <tr><td>2.</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
              <tr><td><strong>TOTAL</strong></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
            </tbody>
          </table>

          <h3 style={{ marginTop: "30px" }}>Part B — Quarterly Utilisation Report to be Provided by NGO (Clause 22)</h3>

          <p>Reporting Period:</p>
          <p>Total Donations Received through Platform (₹):</p>
          <p>Total Donations Utilised (₹):</p>
          <p>Purpose-wise / Project-wise Utilisation Summary:</p>
          <p>Number of Donors Served:</p>
          <p>Brief Narrative of Activities Undertaken:</p>
          <p>Material Regulatory Changes Since Last Report:</p>
          <p>Confirmation of Continued Validity of 332 and 354 Erstwhile 12A/80G/FCRA Registration:</p>
          <p>Prepared By / Designation:</p>
          <p>Date:</p>

          <PageChrome page={31} />
        </div>

      </div>
    </>

  );
}


