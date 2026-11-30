import Image from "next/image";

const VIDEO_REGEX = /\.(mp4|webm|ogg|mov|m4v)(?:[?#].*)?$/i;

export default function HeroSliderCard({ mediaSrc }) {
  if (!mediaSrc) return null;

  return (
    <figure>
      {VIDEO_REGEX.test(mediaSrc) ? (
        <video src={mediaSrc} autoPlay muted loop playsInline />
      ) : (
        <Image src={mediaSrc} width={1360} height={800} alt="hero_banner" />
      )}
    </figure>
  );
}
