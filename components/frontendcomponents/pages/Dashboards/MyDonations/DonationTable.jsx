import Image from "next/image";
import Button from "@/components/frontendcomponents/atoms/Button";

const categoryClass = {
  NGO: "dt-badge--ngo",
  Monthly: "dt-badge--monthly",
  Fundraiser: "dt-badge--fundraiser",
};

const statusClass = {
  Success: "dt-badge--ngo",
  Pending: "dt-badge--monthly",
};

const FALLBACK_IMAGE = "/assets/images/placeholder.png";

const DonationTable = ({ donations }) => {
  return (
    <>
      <div className="main-dashboard">
        <div className="dt-wrap">
          <table className="dt">
            <thead>
              <tr>
                <th>Name</th>
                {/* <th>Category</th> */}
                <th>Date</th>
                <th>Amount</th>
                <th>Payment ID</th>
                {/* <th>Status</th> */}
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {donations.map((item, index) => (
                <tr key={index}>
                  <td>
                    <div className="dt-name-cell">
                      <Image
                        src={item.image || FALLBACK_IMAGE}
                        width={48}
                        height={48}
                        alt={item.name || "Donation"}
                        className="dt-thumb"
                      />
                      <span className="dt-name">{item.name || "-"}</span>
                    </div>
                  </td>
                  {/* <td>
                                        <span className={`dt-badge ${categoryClass[item.category] || ""}`}>
                                            {item.category}
                                        </span>
                                    </td> */}
                  <td className="dt-date">{item.date || "-"}</td>
                  <td className="dt-amount">{item.amount || "-"}</td>
                  <td className="dt-date">{item.transactionID || "-"}</td>
                  {/* <td>
                                        <span className={`dt-badge ${statusClass[item.status] || ""}`}>
                                            {item.status}
                                        </span>
                                    </td> */}
                  <td>
                    <Button
                      className="btn dt-btn"
                      href={item.href || undefined}
                    >
                      View Details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default DonationTable;
