export const dynamic = "force-dynamic";
import { Metadata } from "next";
import NgoDetailPage from "@/components/frontendcomponents/pages/NgoDetailPage";
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);
const CANONICAL_BASE =
  process.env.NEXT_PUBLIC_CANONICAL_URL ?? "https://localhost:5003";
import { redirect } from "next/navigation";

const fetchNGOData = async (slug: string) => {
  try {
    const url = `${apiUrl}/FrontEndHome/GetNGODetails/${slug}`;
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
    console.error(`Failed to fetch blog data for URL ${slug}:`, error.message);
    return null;
  }
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const json = await fetchNGOData(slug);
  const data = json?.ngo?.[0];
  if (!data || Object.keys(data).length === 0) {
    return { title: "NGO", description: "" };
  }

  return {
    title: data?.MetaTitle || data?.NGOName || "NGO",
    description: data?.MetaDescriptions || "",
    keywords: data?.MetaKeywords || "",
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      type: "article",
      url: `${CANONICAL_BASE}/donate/${slug}`,
      title: data?.MetaTitle || data?.NGOName || "NGO",
      description: data?.MetaDescriptions || "",
      images: [
        {
          url: data?.NGOLogo
            ? `/uploads/onlineImages/NGOImages/${data?.NGOLogo}`
            : "https://www.donify.in/OGImage/donify-foundation-trust.png",
          width: 1200,
          height: 630,
          alt: data?.NGOName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@Donify",
      title: data?.MetaTitle || data?.NGOName || "NGO",
      description: data?.MetaDescriptions || "",
      images: [
        data?.NGOLogo
          ? `/uploads/onlineImages/NGOImages/${data?.NGOLogo}`
          : "https://www.donify.in/OGImage/donify-foundation-trust.png",
      ],
    },
    alternates: {
      canonical: `${CANONICAL_BASE}/donate/${slug}`,
    },
    icons: {
      icon: `/uploads/onlineImages/NGOImages/${data?.NGOLogo}`,
    },
  };
}

export default async function MonthlyDonorDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const json = await fetchNGOData(slug);
  const data = json?.ngo?.[0];
  if (
    !data ||
    (data.result && Object.keys(data.result).length === 0) ||
    (data.data && Object.keys(data.data).length === 0)
  ) {
    redirect(
      `/something-went-wrong?Msg=${encodeURIComponent("NGO not found")}`,
    );
  }
  return <NgoDetailPage slug={slug} initialData={data} />;
}
