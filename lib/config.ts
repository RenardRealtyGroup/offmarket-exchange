export const BRAND = {
  name: "Off-Market Exchange",
  owners: "Renard Realty Group + NxGen Investments",
  contractor: "InvestPro Construction",
  phone: "(920) 606-4436",
  email: "shane@renardrealtygroup.com",
  broker: "Shane Renard, Principal Broker · Renard Realty Group · 1550 Dousman St, Green Bay, WI 54303 · WI Broker Lic. #939168-91",
  ip: "This information herein contains intellectual property of Shane J. Renard - Renard Realty Group & NxGen Investments.",
};

export const TYPES = [
  "Single-family",
  "Multifamily",
  "Retail",
  "Office",
  "Industrial",
  "Land",
  "Mixed-use",
  "Hospitality",
  "Business for sale",
] as const;

export const TYPE_COLOR: Record<string, string> = {
  "Single-family": "#ff4f00",
  Multifamily: "#7b4fb0",
  Retail: "#c99400",
  Office: "#2f6fb0",
  Industrial: "#5b6770",
  Land: "#3f8a4a",
  "Mixed-use": "#b0466f",
  Hospitality: "#1f8a8a",
  "Business for sale": "#a0522d",
};

export type PlanId = "investor" | "pro" | "owner";
export const PLANS: { id: PlanId; name: string; price: number; best?: boolean; pts: string[]; env: string }[] = [
  { id: "investor", name: "Investor", price: 49, env: "STRIPE_PRICE_INVESTOR", pts: ["Full access to off-market listings", "Map and list search with every filter", "Saved searches and favorites", "Message sellers directly"] },
  { id: "pro", name: "Pro Investor", price: 149, best: true, env: "STRIPE_PRICE_PRO", pts: ["Everything in Investor", "24-hour early access to new deals", "Post up to 5 listings a month", "InvestPro rehab estimate on 2 deals a month"] },
  { id: "owner", name: "Business Owner", price: 99, env: "STRIPE_PRICE_OWNER", pts: ["List your business or building privately", "Financials shown to approved members only", "Buyer vetting by our team", "Unlimited buyer messages"] },
];
export const planName = (id: string | null | undefined) => PLANS.find((p) => p.id === id)?.name ?? "—";

export const AD_SLOTS = [
  { id: "banner", name: "Search banner", price: "$299/mo", d: "Full-width banner inside member search results." },
  { id: "sidebar", name: "Listing sidebar", price: "$199/mo", d: "Box beside every listing, next to the contact form." },
  { id: "sponsored", name: "Sponsored listing", price: "$79/listing/wk", d: "Pin a deal to the top of search with a Sponsored badge." },
  { id: "directory", name: "Partner directory", price: "$49/mo", d: "Company profile in the vendor directory members use to close." },
];

export const PARTNER_CATS = ["Contractors", "Lenders", "Title and closing", "Property management", "Attorneys", "Insurance", "Other"];

export const COUNTIES = "Adams,Ashland,Barron,Bayfield,Brown,Buffalo,Burnett,Calumet,Chippewa,Clark,Columbia,Crawford,Dane,Dodge,Door,Douglas,Dunn,Eau Claire,Florence,Fond du Lac,Forest,Grant,Green,Green Lake,Iowa,Iron,Jackson,Jefferson,Juneau,Kenosha,Kewaunee,La Crosse,Lafayette,Langlade,Lincoln,Manitowoc,Marathon,Marinette,Marquette,Menominee,Milwaukee,Monroe,Oconto,Oneida,Outagamie,Ozaukee,Pepin,Pierce,Polk,Portage,Price,Racine,Richland,Rock,Rusk,St. Croix,Sauk,Sawyer,Shawano,Sheboygan,Taylor,Trempealeau,Vernon,Vilas,Walworth,Washburn,Washington,Waukesha,Waupaca,Waushara,Winnebago,Wood".split(",");
