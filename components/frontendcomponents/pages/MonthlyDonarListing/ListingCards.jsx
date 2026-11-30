import MonthlyDonorCard from '../../molecules/MonthlyDonorCard';
const ListingCards = ({donations}) => {
    return (
        <>
            <section>
                <div className="monthly-donar-listing-section">
                    <div className="container">

                        <div className="heading">
                            <h2>Join our Monthly Missions</h2>
                        </div>

                        <div className="grid-box">
                            {donations.map((item, index) => (
                                <MonthlyDonorCard key={index} {...item} />
                            ))}
                        </div>
                    </div>
                </div>
            </section>
        </>
    )
}

export default ListingCards