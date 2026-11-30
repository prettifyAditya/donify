import Image from "next/image";

export default function WhyChooseCard({
  figureImage,
  heading,
  description,
  index,
}) {
  return (
    <div className="why_choose_card" key={index}>
      <div className="col-wrap">
        <figure>
          <Image src={figureImage} height={57} width={57} alt="ico"></Image>
        </figure>
        <figcaption>
          <h4>{heading}</h4>
          <p>{description}</p>
        </figcaption>
      </div>
      <div className="plus">
        <Image
          src="/assets/icon/plus-ico.svg"
          width={14}
          height={14}
          alt="plus ico"
        ></Image>
      </div>
    </div>
  );
}
