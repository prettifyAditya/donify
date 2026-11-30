export const dynamic = "force-dynamic";
import { Metadata } from "next";
import MonthlyDonorDetailPage from "@/components/frontendcomponents/pages/MonthlyDonorDetailPage";
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);
const CANONICAL_BASE =
  process.env.NEXT_PUBLIC_CANONICAL_URL ?? "https://localhost:5003";

const fetchDonateData = async (donateUrl: string) => {
  try {
    const url = `${apiUrl}/FrontEndHome/GetMonthlyDonorDetails/${donateUrl}`;
    if (url.includes("localhost") || url.includes("127.0.0.1")) {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
    }
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
      },
    });
    if (!response.ok) {
      console.error(`API error (${response.status}) for ${url}`);
      return null;
    }
    const json = await response.json();
    return json?.result || json?.data || json;
  } catch (error: any) {
    console.error(
      `Failed to fetch blog data for URL ${donateUrl}:`,
      error.message,
    );
    return null;
  }
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ donateUrl: string }>;
}): Promise<Metadata> {
  const { donateUrl } = await params;
  const json = await fetchDonateData(donateUrl);
  const data = json?.monthlyDonor?.[0];
  if (!data || Object.keys(data).length === 0) {
    return { title: "Monthly Donot", description: "" };
  }

  return {
    title: data?.MetaTitle || data?.MonthlyDonorName || "Monthly Donot",
    description: data?.MetaDescriptions || "",
    keywords: data?.MetaKeywords || "",
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      type: "article",
      url: `${CANONICAL_BASE}/donate/${donateUrl}`,
      title: data?.MetaTitle || data?.MonthlyDonorName || "Monthly Donot",
      description: data?.MetaDescriptions || "",
      images: [
        {
          url: data?.MonthlyDonorImage
            ? `/uploads/onlineImages/MonthlyDonorImages/${data?.MonthlyDonorImage}`
            : "https://www.donify.in/OGImage/donify-foundation-trust.png",
          width: 1200,
          height: 630,
          alt: data?.MonthlyDonorName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@Donify",
      title: data?.MetaTitle || data?.MonthlyDonorName || "Monthly Donot",
      description: data?.MetaDescriptions || "",
      images: [
        data?.MonthlyDonorImage
          ? `/uploads/onlineImages/MonthlyDonorImages/${data?.MonthlyDonorImage}`
          : "https://www.donify.in/OGImage/donify-foundation-trust.png",
      ],
    },
    alternates: {
      canonical: `${CANONICAL_BASE}/donate/${donateUrl}`,
    },
    icons: {
      icon: `/uploads/onlineImages/MonthlyDonorImages/${data?.MonthlyDonorImage}`,
    },
  };
}

export default async function MonthlyDonorDetail({
  params,
}: {
  params: Promise<{ donateUrl: string }>;
}) {
  const { donateUrl } = await params;
  const json = await fetchDonateData(donateUrl);
  const data = json?.monthlyDonor?.[0];
  return <MonthlyDonorDetailPage slug={donateUrl} initialData={data} />;
}
