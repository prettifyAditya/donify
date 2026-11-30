"use client";
import Link from "next/link";
import Image from "next/image";
import { useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import "@/uploads/styles/component/component.css";
import { setCustomerDonate } from "@/store/frontendSlice/donateNowReducer";

const MonthlyDonorCard = ({ MonthlyDonorID, MonthlyDonorImage, CardWidth = "381", CardHeight = "226", MonthlyDonorName, MonthlyDonorHomeTagline = "", CardStartsFromLabel = "Starts from", MonthlyDonorStartingPrice = "", CardPricePeriod = "month", CardBtnText = "Donate Monthly", MonthlyDonorNameURL = "/", }) => {
    const dispatch = useDispatch();
    const router = useRouter();
    const handleDonateNow = (e) => {
        e.preventDefault();
        e.stopPropagation();
        dispatch(
            setCustomerDonate({
                MonthlyDonorID,
                NGOFundID: MonthlyDonorID,
                Url: MonthlyDonorNameURL,
                CustomerDonateType: "Monthly",
                CustomerDonateFor: MonthlyDonorName,
                CustomerDonateImage: `/onlineImages/MonthlyDonorImages/${MonthlyDonorImage}`,
                CustomerDonateAmount: MonthlyDonorStartingPrice || 3000,
            })
        );
        router.push("/pay-now");
    };
    return (
        <Link href={`/donate/${MonthlyDonorNameURL}`} className="donor-card">
            <figure>
                <Image
                    src={`/onlineImages/MonthlyDonorImages/${MonthlyDonorImage}`}
                    width={CardWidth}
                    height={CardHeight}
                    alt={MonthlyDonorName}
                    title={MonthlyDonorName}
                    unoptimized
                />
            </figure>
            <figcaption>
                <h4>{MonthlyDonorName}</h4>
                <p>{MonthlyDonorHomeTagline}</p>
                <div className="bottom-flex">
                    <div className="title">
                        <h6>{CardStartsFromLabel}</h6>
                        <h5>{Number(MonthlyDonorStartingPrice || 0).toLocaleString('en-IN')} / {CardPricePeriod}</h5>
                    </div>
                    <button type="button" className="btn primary-btn" onClick={handleDonateNow}>
                        {CardBtnText}
                    </button>
                </div>
            </figcaption>
        </Link>
    );
};
export default MonthlyDonorCard;