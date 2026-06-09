// app/layout.js
import "./globals.css";
import { Inter }    from "next/font/google";
import Providers    from "@/components/layout/Providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title:       "NeuraTutor — AI NEET Preparation",
  description: "AI-powered NEET preparation by NeuraTutor — notes, tests, doubt solving, and more",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
