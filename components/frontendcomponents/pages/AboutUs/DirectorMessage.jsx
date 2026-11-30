import React from "react";
import Image from "next/image";

const DirectorMessage = () => {
    return (
        <>
            <section>
                <div className="about-secD">
                    <div className="vector-img rotate-infinite">
                        <Image
                            className=""
                            src="/assets/vector/logo-vector.png"
                            width={436}
                            height={404}
                            alt="vector"
                        ></Image>
                    </div>

                    <div className="container">
                        <div className="flex-box three-col">
                            <div className="col img-col">
                                <figure>
                                    <Image
                                        src="/assets/images/about/vaurn.jpg"
                                        width={403}
                                        height={450}
                                        alt="director-img"
                                    ></Image>
                                </figure>
                                <h4 className="director-name">Varun Makhija</h4>
                            </div>
                            <div className="col msg-col">
                                <h2>Founders Message</h2>
                                <div className="desc">
                                    <p>The thought of <strong>Donify</strong> started with a visit to a local non-profit.</p>
                                    <p>We walked in expecting a simple visit, but watching the children—their smiles, their brightness, and their eagerness to learn—changed everything for us. We left deeply moved, but also realizing just how much work remains to be done, and <strong>how hard grassroots organizations have to fight just to keep their doors open.</strong></p>
                                    <p>Grassroots teams waste precious energy trying to stand out online, while donors struggle to find transparent ways to support. <strong>We created Donify to bridge this gap</strong>—giving NGOs the platform they need and donors the clarity they deserve.</p>
                                    <p>When you support through <strong>Donify</strong>, you stand shoulder-to-shoulder with people doing the hard work on the ground—<strong>bringing hope, dignity, and real change to those who need it most.</strong></p>
                                    <p>We hope you’ll stand with us. Together, we can make every contribution <strong>simple, transparent, and meaningful</strong> for everyone.</p>
                                </div>
                            </div>
                            <div className="col img-col">
                                <figure>
                                    <Image
                                        src="/assets/images/about/director2.jpg"
                                        width={403}
                                        height={450}
                                        alt="director-img"
                                    >
                                    </Image>
                                </figure>
                                <h4 className="director-name">Amit Mahant</h4>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
};

export default DirectorMessage;
