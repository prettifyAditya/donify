import Image from "next/image"
import Button from "../../atoms/Button"
import AnimatedCounter from "../../atoms/AnimatedCounter"

const getDisplayValue = (value, minValue) => {
    const num = Number(value) || 0
    return num > minValue ? num : minValue
}

const AboutDonify = ({ about }) => {
    const stats = about?.[0]

    const donors = getDisplayValue(stats?.TotalDonorsForHome, 20)
    const causes = getDisplayValue(stats?.TotalCausesForHome, 5)
    const ngos = getDisplayValue(stats?.TotalNGOForHome, 2)

    return (
        <section>
            <div className="home-secB">
                <div className="container">
                    <div className="flex-box">
                        <figure>
                            <Image className="rotate-infinite-slow" src="/assets/images/logo-D-wrapper.svg" width={436} height={404} alt="Donify ico"></Image>
                            <Image className="d-logo" src="/assets/images/logo-D.svg" width={117} height={129} alt="Donify ico"></Image>
                        </figure>

                        <div className="content">
                            <h2>About <span>Donify</span></h2>
                            <p>Donify is a tech enabled Philanthropic platform established to bridge the gap between intentional donors and high intent non-profits. Driven by the belief that true social transformation requires absolute clarity, Donify serves as a secure bridge connecting donors with NGOs working directly on the front lines of social development who create real, measurable change, but often lack the digital reach to secure sustained support.</p>
                            <div className="flex-box">
                                <div className="col">
                                    <figure>
                                        <Image src="/assets/images/Home/About-sec/1.svg" height={57} width={57} alt="ico"></Image>
                                    </figure>
                                    <div className="content"><h6><AnimatedCounter end={donors} />+</h6><p>Donors</p></div>
                                </div>
                                <span></span>

                                <div className="col">
                                    <figure>
                                        <Image src="/assets/images/Home/About-sec/2.svg" height={57} width={57} alt="ico"></Image>
                                    </figure>
                                    <div className="content"><h6><AnimatedCounter end={causes} />+</h6><p>Causes Supported</p></div>
                                </div>

                                <span></span>

                                <div className="col">
                                    <figure>
                                        <Image src="/assets/images/Home/About-sec/3.svg" height={57} width={57} alt="ico"></Image>
                                    </figure>
                                    <div className="content"><h6><AnimatedCounter end={ngos} />+</h6><p>Verified NGO</p></div>
                                </div>
                            </div>
                            <Button className="btn primary-btn" href="/about-us">Read More</Button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}

export default AboutDonify