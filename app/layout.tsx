import type { Metadata } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import { getUser, hasAccess } from "@/lib/auth";
import { logout } from "@/app/actions";
import { BRAND } from "@/lib/config";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "Off-Market Exchange | Renard Realty Group + NxGen Investments",
  description: "Members-only off-market real estate and business listings for verified Wisconsin investors and business owners.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let u = null;
  try {
    u = await getUser();
  } catch {
    // Database not configured yet: show the public site.
  }
  const member = hasAccess(u);
  return (
    <html lang="en" className={geist.variable}>
      <body>
        <header className="top">
          <div className="wrap">
            <Link href={member ? "/search" : "/"} className="logo">
              <strong>RENARD <b>REALTY</b> GROUP <span style={{ display: "inline", fontSize: 16, color: "#b8bcc2" }}>+</span> NXGEN INVESTMENTS</strong>
              <span>Off-Market Exchange · Members only</span>
            </Link>
            <nav>
              {member ? (
                <>
                  <Link href="/search">Search</Link>
                  <Link href="/saved">Saved</Link>
                  <Link href="/post">List a deal</Link>
                  <Link href="/partners">Partners</Link>
                  <Link href="/messages">Messages</Link>
                  {u?.role === "admin" && <Link href="/admin">Admin</Link>}
                  <Link href="/account">Account</Link>
                </>
              ) : (
                <>
                  <Link href="/#how">How it works</Link>
                  <Link href="/#plans">Membership</Link>
                  <Link href="/advertise">Advertise</Link>
                  {u ? <Link href="/pending">My application</Link> : <Link href="/login">Sign in</Link>}
                </>
              )}
              {u ? (
                <form action={logout}><button type="submit">Sign out</button></form>
              ) : (
                <Link href="/apply" className="b p sm" style={{ color: "#fff" }}>Apply</Link>
              )}
            </nav>
          </div>
        </header>
        {children}
        <footer className="foot band">
          <div className="wrap">
            <p><strong>{BRAND.name}</strong> by Renard Realty Group and NxGen Investments. A private marketplace for verified Wisconsin investors and business owners. Rehab estimates by InvestPro Construction.</p>
            <p>{BRAND.broker} · {BRAND.phone}</p>
            <p>Listing information is provided by sellers and members and is not verified. Confirm all figures during due diligence. Members agree to keep listing details confidential.</p>
            <p style={{ fontStyle: "italic" }}>{BRAND.ip}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
