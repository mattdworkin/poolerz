import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SessionProvider } from "next-auth/react";

const geistSans = localFont({
    src: "./../fonts/GeistVF.woff",
    variable: "--font-geist-sans",
    weight: "100 900",
});
export const metadata: Metadata = {
    title: "Poolerz",
    description: "Organize carpools and share driving schedules with other families.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body
                className={`${geistSans.variable} font-sans antialiased`}
            >
                <SessionProvider>{children}</SessionProvider>
            </body>
        </html>
    );
}
