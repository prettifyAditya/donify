export const dynamic = "force-dynamic";
import "@/uploads/styles/header/header.css"
import Script from "next/script"
import { Dela_Gothic_One, Poppins } from "next/font/google"
import MainTemplates from '@/components/frontendcomponents/templates/MainTemplates'
import { Toaster } from 'react-hot-toast';

const GTM_ID = "GTM-PSNKWT9K";

const delaGothic = Dela_Gothic_One({
    subsets: ['latin'],
    weight: '400',
})

const poppins = Poppins({
    subsets: ["latin"],
    weight: ["300", "400", "500", "600", "700"],
    variable: "--font-poppins",
})

export default function RootLayout({ children }) {
    return (
        <html lang="en" data-scroll-behavior="smooth">
            <head>
                <Script id="gtm-script" strategy="afterInteractive">
                    {`
                    (function(w,d,s,l,i){
                        w[l]=w[l]||[];
                        w[l].push({'gtm.start': new Date().getTime(), event:'gtm.js'});
                        var f=d.getElementsByTagName(s)[0],
                        j=d.createElement(s),
                        dl=l!='dataLayer'?'&l='+l:'';
                        j.async=true;
                        j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;
                        f.parentNode.insertBefore(j,f);
                    })(window,document,'script','dataLayer','${GTM_ID}');
                    `}
                </Script>
                <Script id="meta-pixel" strategy="afterInteractive">
                    {`
                    !function(f,b,e,v,n,t,s)
                    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                    n.queue=[];t=b.createElement(e);t.async=!0;
                    t.src=v;s=b.getElementsByTagName(e)[0];
                    s.parentNode.insertBefore(t,s)}(window, document,'script',
                    'https://connect.facebook.net/en_US/fbevents.js');
                    fbq('init', '1462802159080749');
                    fbq('track', 'PageView');
                `}
                </Script>
            </head>
            <body className={`antialiased ${delaGothic.variable} ${poppins.variable}`} cz-shortcut-listen="true" >
                <noscript>
                    <iframe
                        src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
                        height="0"
                        width="0"
                        style={{ display: "none", visibility: "hidden" }}
                    />
                    <img
                        height="1"
                        width="1"
                        style={{ display: "none" }}
                        src="https://www.facebook.com/tr?id=1462802159080749&ev=PageView&noscript=1"
                        alt=""
                    />
                </noscript>
                <Toaster
                    position="top-center"
                    reverseOrder={true}
                    toastOptions={{
                        duration: 4000,
                        style: {
                            background: "rgba(0,0,0,0.85)",
                            color: "#fff",
                            padding: "8px 12px",
                            borderRadius: "4px",
                            fontSize: "13px",
                            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                            backdropFilter: "blur(6px)",
                        },
                        success: {
                            style: {
                                background: "rgba(34, 197, 94, 0.9)",
                                borderRadius: "4px",
                            },
                            iconTheme: {
                                primary: "#fff",
                                secondary: "#15803d",
                            },
                        },
                        error: {
                            style: {
                                background: "rgba(239, 68, 68, 0.9)",
                                borderRadius: "4px",
                            },
                            iconTheme: {
                                primary: "#fff",
                                secondary: "#b91c1c",
                            },
                        },
                    }}
                />
                <MainTemplates>
                    {children}
                </MainTemplates>
            </body>
        </html>
    );
}
