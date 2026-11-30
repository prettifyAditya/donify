import React from "react";
import Image from "next/image";
import Button from "../atoms/Button";
import Link from "next/link";

const NgoCard = ({
  CardImg,
  NgoName,
  location,
  fundsRaised,
  donations,
  detailHref,
  NgoNameURL = "",
}) => {
  return (
    <>
      <div className="ngo-card">
        <Link className="top" href={detailHref}>
          <figure>
            <Image src={CardImg} width={97} height={97} alt="ico" />
          </figure>
        </Link>
        <figcaption>
          <div className="ngo-card__header">
            <Link href={detailHref}>
              <h4>{NgoName}</h4>
            </Link>
            <span className="ngo-card__verified">
              <Image
                src="/assets/images/NGO/green-check-icon.svg"
                width={18}
                height={18}
                alt="verified"
              />
            </span>
          </div>
          {location && (
            <div className="ngo-card__location">
              <span className="ngo-card__location-icon">
                <Image
                  src="/assets/images/fundraisers-card/location-ico.svg"
                  width={18}
                  height={18}
                  alt="location"
                />
              </span>
              <span>{location}</span>
            </div>
          )}
          <div className="flex-box">
            {Number(fundsRaised) > 0 && (
              <div className="col">
                <p>Goal</p>
                <span>₹{Number(fundsRaised || 0).toLocaleString('en-IN')}</span>
              </div>
            )}

            {Number(fundsRaised) > 0 && Number(donations) > 0 && (
              <span className="center-line"></span>
            )}

            {Number(donations) > 0 && (
              <div className="col">
                <p>Funds Raised</p>
                <span>₹{Number(donations || 0).toLocaleString('en-IN')}</span>
              </div>
            )}
          </div>
          <div className="btn-group">
            <Button
              className="btn primary-btn"
              href={`/donate-now?NGO=${NgoNameURL}`}
            >
              Donate Now
            </Button>
            <Button className="btn secondary-border" href={detailHref}>
              Know More
            </Button>
          </div>
        </figcaption>
      </div>
    </>
  );
};

export default NgoCard;
