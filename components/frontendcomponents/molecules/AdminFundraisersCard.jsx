import Image from "next/image";
import Link from "next/link";
const FUND_IMAGE_PATH = "/onlineImages/NGOFundImages/";
const FALLBACK_IMAGE = "/images/placeholder.jpg";

const formatAmount = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const getProgress = (value, goal) => {
    const v = Number(value) || 0;
    const g = Number(goal) || 0;
    if (g <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((v / g) * 100)));
};

const AdminFundraisersCard = ({
    fundImage,
    fundName,
    fundNameURL,
    ngoID,
    ngoFundID,
    totalFundsRaised,
    totalDonations,
    totalPaymentsReceived,
}) => {
    const imageSrc = fundImage ? `${FUND_IMAGE_PATH}${fundImage}` : FALLBACK_IMAGE;
    const detailLink = `/donate-now/${fundNameURL}`;
    const goal = Number(totalFundsRaised) || 0;
    const raised = Number(totalDonations) || 0;
    const received = Number(totalPaymentsReceived) || 0;

    const raisedProgress = getProgress(raised, goal);
    const receivedProgress = getProgress(received, goal);

    return (
        <div className="admin-fundraisers-card">
            <Link href={detailLink} className="figure">
                <Image
                    src={imageSrc}
                    width={381}
                    height={226}
                    alt={fundName || "Fundraiser"}
                />
            </Link>
            <figcaption>
                <Link href={detailLink}>
                    <h4>{fundName}</h4>
                </Link>

                <div className="funding">
                    <h5>
                        Raised: <span>{formatAmount(raised)} </span>
                    </h5>
                    <p>Goal: {formatAmount(goal)}</p>
                </div>

                <div className="progress-bar raised-progress-bar">
                    <div
                        className="progress-fill"
                        style={{ width: `${raisedProgress}%` }}
                    ></div>
                </div>

                <div className="funding received-funding">
                    <h5>
                        Received: <span>{formatAmount(received)}</span>
                    </h5>
                </div>

                <div className="progress-bar">
                    <div
                        className="progress-fill"
                        style={{ width: `${receivedProgress}%` }}
                    ></div>
                </div>
            </figcaption>
        </div>
    );
};

export default AdminFundraisersCard;