export const dynamic = "force-dynamic";
import { Metadata } from "next";
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);
const CANONICAL_BASE = process.env.NEXT_PUBLIC_CANONICAL_URL ?? "https://localhost:5003";
import Button from "@/components/frontendcomponents/atoms/Button";
import Image from "next/image";
const fetchStaticData = async (id: string) => {
  try {
    const url = `${apiUrl}/Static/GetStaticByID/${id}`;
    if (url.includes("localhost") || url.includes("127.0.0.1")) {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
    }
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
      },
      next: { revalidate: 0 }
    });
    if (!response.ok) {
      console.error(`API error (${response.status}) for ${url}`);
      return null;
    }
    const json = await response.json();
    let result = json?.result || json?.data || json;
    if (Array.isArray(result)) return result[0] || {};
    return result || {};
  } catch (error: any) {
    console.error(`Failed to fetch static data for ID ${id}:`, error.message);
    return null;
  }
};

export async function generateMetadata(): Promise<Metadata> {
  const data = await fetchStaticData("8");
  if (!data || Object.keys(data).length === 0) {
    return { title: "Something Went Wrong", description: "" };
  }
  return {
    title: data?.MetaTitle || "Something Went Wrong",
    description: data?.MetaDescriptions || "",
    keywords: data?.MetaKeywords || "",
    openGraph: {
      type: "website",
      url: `${CANONICAL_BASE}/something-went-wrong`,
      title: data?.MetaTitle || "Something Went Wrong",
      description: data?.MetaDescriptions || "",
      images: [
        {
          url: "https://www.donify.in/OGImage/donify-foundation-trust.png",
          width: 1200,
          height: 630,
          alt: "Something Went Wrong",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@Donify",
      title: data?.MetaTitle || "Something Went Wrong",
      description: data?.MetaDescriptions || "",
      images: ["https://www.donify.in/OGImage/donify-foundation-trust.png"],
    },
    alternates: { canonical: `${CANONICAL_BASE}/something-went-wrong` },
    icons: { icon: "" },
  };
}

export default async function NotFound() {
  const details = await fetchStaticData("8");
  return (
    <section>
      <div className="not-found-banner">
        <div className="content text-center">
          <div className="logo">
            <div className="">
              <Image src="/assets/images/donify-ico.svg" width={108} height={108} alt="donify ico"></Image>
            </div>
          </div>
          <h1>PAGE NOT FOUND!</h1>
          <p>Sorry, the page you are looking for doesn't exist or has been moved.</p>
          <Button className="btn primary-btn" href="/">Back to Home</Button>
        </div>
      </div>
    </section>
  );
}
