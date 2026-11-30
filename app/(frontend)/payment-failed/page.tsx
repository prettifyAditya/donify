export const dynamic = "force-dynamic";

import { Metadata } from "next";
import PaymentFailedPage from "@/components/frontendcomponents/pages/PaymentFailedPage";

const CANONICAL_BASE =
  process.env.NEXT_PUBLIC_CANONICAL_URL ?? "https://www.donify.in";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Payment Failed | Donify",
    description: "Your transaction could not be processed. Please try again.",
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      type: "website",
      url: `${CANONICAL_BASE}/payment-failed`,
      title: "Payment Failed | Donify",
      description: "Your transaction could not be processed. Please try again.",
      images: [
        {
          url: "https://www.donify.in/OGImage/donify-foundation-trust.png",
          width: 1200,
          height: 630,
          alt: "Payment Failed",
        },
      ],
    },
    alternates: {
      canonical: `${CANONICAL_BASE}/payment-failed`,
    },
  };
}

export default function PaymentFailed() {
  return <PaymentFailedPage />;
}
