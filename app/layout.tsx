import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
export const metadata: Metadata = { title: { default: "Redevella — Thoughtful websites, built around your business", template: "%s | Redevella" }, description: "Website redevelopment and development for businesses ready for a clearer, more effective online presence.", openGraph: { title: "Redevella — Thoughtful websites, built around your business", description: "A considered approach to website development and redevelopment.", type: "website" } };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body><SiteHeader/><main>{children}</main><SiteFooter/></body></html>; }
