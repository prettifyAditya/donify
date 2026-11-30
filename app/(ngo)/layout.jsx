import NgoTemplate from '@/components/frontendcomponents/templates/NgoTemplate'
import React from 'react'
import { Toaster } from 'react-hot-toast';
import { Dela_Gothic_One, Poppins } from "next/font/google"

const delaGothic = Dela_Gothic_One({
    subsets: ['latin'],
    weight: '400',
})

const poppins = Poppins({
    subsets: ["latin"],
    weight: ["300", "400", "500", "600", "700"],
    variable: "--font-poppins",
})

const NgoLayout = ({ children }) => {
    return (
        <>
            <html lang="en" data-scroll-behavior="smooth">
                <body className={`antialiased ${delaGothic.variable} ${poppins.variable}`} >
                    <Toaster
                        position="top-center"
                        reverseOrder={true}
                        toastOptions={{
                            duration: 2000,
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
                    <NgoTemplate>
                        {children}
                    </NgoTemplate>
                </body>
            </html>
        </>
    )
}
export default NgoLayout