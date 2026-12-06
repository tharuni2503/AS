// Factual content source: existing public AS Financial website. No invented facts.

// BUSINESS — index.html (json-ld, topbar, hero, Visit us, footer) and contact.html (contact cards).
export const BUSINESS = {
  name: "AS Financial Services and Solutions",
  displayName: "AS Financial Services & Solutions",
  tagline: "Your Financial Goals, Our Trusted Solutions.",
  address: "Panchavati Colony Road No. 1, Medipalli, Hyderabad, Telangana 500098",
  addressShort: "Panchavati Colony Road No. 1, Medipalli, Hyderabad",
  topbarLocation: "Medipalli, Hyderabad",
  phoneDisplay: "+91 91827 03079",
  phoneShort: "91827 03079",
  phoneHref: "tel:+919182703079",
  whatsapp: "https://wa.me/919182703079",
  email: "asfinancialservicesandsolution@gmail.com",
  hours: "Mon – Sat · 9:30 AM – 7:00 PM",
  geo: {
    latitude: 17.4063233,
    longitude: 78.6054798
  },
  mapsUrl: "https://maps.app.goo.gl/epknMxBaADCcZm9m7",
  areaServed: "Hyderabad",
  currency: "INR",
  disclaimer: "Loan facilitation only; credit subject to lender approval. Rates/terms indicative.",
  contactNotes: [
    "Call, WhatsApp, email, or walk into our Medipalli office. A real advisor will answer — not a chatbot.",
    "Replies during business hours",
    "Response within one working day",
    "Free parking · Ground floor",
    "Your information is used only to respond to your enquiry. We do not sell your personal information. If you consent, relevant details may be shared with lenders/partners to assist your enquiry."
  ]
};

// PRODUCTS — index.html (published product cards and dropdown descriptions), loans.html (tags, Best for, Common use, documents) and about.html (mission/reach wording where a product-specific sentence was not published).
export const PRODUCTS = [
  {
    slug: "home-loans",
    title: "Home Loans",
    shortTitle: "Home Loan",
    tag: "For your own home",
    description: "Purchase, construction & top-up",
    bestFor: "Purchase / construction",
    commonUse: "Renovation or top-up",
    bullets: ["Purchase of residential property", "Construction of home", "Home renovation", "Top-up loans"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["Purchase, construction & top-up", "Purchase / construction", "Renovation or top-up"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] },
      { title: "Income proof", items: ["Salary slips, Form 16, ITR, bank statements"] },
      { title: "Property papers", items: ["Sale deed, EC, approvals, NOC"] }
    ],
    disclaimer: "Subject to lender policy."
  },
  {
    slug: "mortgage-loans",
    title: "Mortgage Loans / Loan Against Property",
    shortTitle: "Mortgage / LAP",
    tag: "Use your property value",
    description: "Loan against your property",
    bestFor: "Loan against property",
    commonUse: "Commercial or residential",
    bullets: ["Loan against property (LAP)", "Commercial property loan", "Residential property loan", "Top-up loan against property"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["Loan against your property", "Loan against property", "Commercial or residential"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] },
      { title: "Income proof", items: ["Salary slips, Form 16, ITR, bank statements"] },
      { title: "Property papers", items: ["Sale deed, EC, approvals, NOC"] },
      { title: "Business proof", items: ["GST, Udyam, P&L, current account"] }
    ],
    disclaimer: "Subject to lender policy."
  },
  {
    slug: "personal-loans",
    title: "Personal Loans",
    shortTitle: "Personal Loan",
    tag: "For personal milestones",
    description: "For every personal milestone",
    bestFor: "Medical, travel, marriage",
    commonUse: "Every personal need",
    bullets: ["For medical expenses", "For travel", "For marriage", "For every personal need"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["For every personal milestone", "Medical, travel, marriage", "Every personal need"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] },
      { title: "Income proof", items: ["Salary slips, Form 16, ITR, bank statements"] }
    ],
    disclaimer: "Subject to lender policy."
  },
  {
    slug: "business-loans",
    title: "Business Loans",
    shortTitle: "Business Loan",
    tag: "For business growth",
    description: "Working capital & expansion",
    bestFor: "Working capital",
    commonUse: "Expansion or equipment",
    bullets: ["Working capital loan", "Business expansion loan", "Equipment finance", "For new business"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["Working capital & expansion", "Working capital", "Expansion or equipment"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] },
      { title: "Income proof", items: ["Salary slips, Form 16, ITR, bank statements"] },
      { title: "Business proof", items: ["GST, Udyam, P&L, current account"] }
    ],
    disclaimer: "Subject to lender policy."
  },
  {
    slug: "education-loans",
    title: "Education Loans",
    shortTitle: "Education Loan",
    tag: "For higher studies",
    description: "India & overseas studies",
    bestFor: "India and overseas",
    commonUse: "Professional / technical courses",
    bullets: ["Higher studies", "Professional courses", "Technical education", "Courses abroad"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["India & overseas studies", "India and overseas", "Professional / technical courses"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] },
      { title: "Income proof", items: ["Salary slips, Form 16, ITR, bank statements"] }
    ],
    disclaimer: "Subject to lender policy."
  },
  {
    slug: "plot-and-land-loans",
    title: "Plot and Land Loans",
    shortTitle: "Plot & Land Loan",
    tag: "For your future address",
    description: "Build your future address",
    bestFor: "Residential / commercial plots",
    commonUse: "Land purchase or development",
    bullets: ["Residential plot loan", "Commercial plot loan", "Land purchase loan", "Development loan"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["Build your future address", "Residential / commercial plots", "Land purchase or development"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] },
      { title: "Income proof", items: ["Salary slips, Form 16, ITR, bank statements"] },
      { title: "Property papers", items: ["Sale deed, EC, approvals, NOC"] }
    ],
    disclaimer: "Subject to lender policy."
  },
  {
    slug: "car-and-two-wheeler-loans",
    title: "Car and Two-Wheeler Loans",
    shortTitle: "Car Loan",
    tag: "For your next vehicle",
    description: "New & used vehicles",
    bestFor: "New or used cars",
    commonUse: "Two-wheelers too",
    bullets: ["New car loans", "Used car loans", "Two-wheeler loans"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["New & used vehicles", "New or used cars", "Two-wheelers too"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] },
      { title: "Income proof", items: ["Salary slips, Form 16, ITR, bank statements"] }
    ],
    disclaimer: "Subject to lender policy."
  },
  {
    slug: "doctor-loans",
    title: "Doctor Loans",
    shortTitle: "Doctor Loan",
    tag: "For medical professionals",
    description: "Tailored for medical professionals",
    bestFor: "Doctors and specialists",
    commonUse: "Tailored financing",
    bullets: ["Tailored for doctors", "Designed for medical professionals"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["Tailored for medical professionals", "Doctors and specialists", "Tailored financing"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] },
      { title: "Income proof", items: ["Salary slips, Form 16, ITR, bank statements"] }
    ],
    disclaimer: "Subject to lender policy."
  },
  {
    slug: "balance-transfer-and-top-up-loans",
    title: "Balance Transfer and Top-up Loans",
    shortTitle: "Balance Transfer",
    tag: "Review your existing loan",
    description: "Lower your existing EMI",
    bestFor: "Transfer with top-up",
    commonUse: "Commercial purchase",
    bullets: ["Balance transfer with top-up", "Commercial purchase loans", "Industrial property loans"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["Lower your existing EMI", "Transfer with top-up", "Commercial purchase"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] },
      { title: "Income proof", items: ["Salary slips, Form 16, ITR, bank statements"] },
      { title: "Property papers", items: ["Sale deed, EC, approvals, NOC"] }
    ],
    disclaimer: "Subject to lender policy."
  },
  {
    slug: "instant-loans",
    title: "Instant Loans",
    shortTitle: "Instant Loans",
    tag: "Quick, simple processing",
    description: "Quick approval, fast disbursal",
    bestFor: "Easy documentation",
    commonUse: "Flexible repayment",
    bullets: ["Easy & hassle-free", "Flexible repayment"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["Quick approval, fast disbursal", "Easy documentation", "Flexible repayment"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] },
      { title: "Income proof", items: ["Salary slips, Form 16, ITR, bank statements"] }
    ],
    disclaimer: "Subject to lender policy."
  },
  {
    slug: "gold-loans",
    title: "Gold Loans",
    shortTitle: "Gold Loans",
    tag: "Unlock your gold value",
    description: "Unlock your gold's value",
    bestFor: "Quick liquidity",
    commonUse: "Short-term funding",
    bullets: ["Quick liquidity against gold", "Flexible short-term funding"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["Unlock your gold's value", "Quick liquidity", "Short-term funding"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] }
    ],
    disclaimer: "Subject to lender policy."
  },
  {
    slug: "insurance",
    title: "Insurance",
    shortTitle: "Insurance",
    tag: "Protect what matters",
    description: "Life, health & general cover",
    bestFor: "Life and health cover",
    commonUse: "General insurance",
    bullets: ["Life insurance", "Health insurance", "General insurance"],
    detailOverview: `From your first home to your next business milestone — explore what we can arrange with our bank and NBFC partners. Every option is reviewed against your profile before we suggest a lender.`,
    points: ["Life, health & general cover", "Life and health cover", "General insurance"],
    documents: [
      { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] }
    ],
    disclaimer: "Subject to lender policy."
  }
];

// HOME_LOAN_IMAGES — exact source photographs from the original site's asset
// library, used by the home page loan section. The alt text and dimensions
// mirror the published original cards where an image was published.
export const HOME_LOAN_IMAGES = {
  "home-loans": { file: "home-loan.jpg", alt: "Modern family home", width: 1000, height: 663 },
  "mortgage-loans": { file: "mortgage.jpg", alt: "Property for mortgage loan", width: 1000, height: 751 },
  "personal-loans": { file: "family.jpg", alt: "Family at home", width: 1400, height: 933 },
  "business-loans": { file: "business-loan.jpg", alt: "Business owner at work", width: 1000, height: 750 },
  "education-loans": { file: "education-loan.jpg", alt: "Student pursuing higher education", width: 1000, height: 667 },
  "plot-and-land-loans": { file: "plot.jpg", alt: "Open land at sunrise", width: 1000, height: 563 },
  "car-and-two-wheeler-loans": { file: "car-loan.jpg", alt: "New car", width: 1000, height: 667 },
  "doctor-loans": { file: "office.jpg", alt: "Professional office consultation", width: 1200, height: 801 },
  "balance-transfer-and-top-up-loans": { file: "keys.jpg", alt: "Home keys representing balance transfer", width: 1000, height: 751 },
  "instant-loans": { file: "office.jpg", alt: "Professional office consultation", width: 1200, height: 801 },
  "gold-loans": { file: "keys.jpg", alt: "Keys representing a secured loan", width: 1000, height: 751 },
  insurance: { file: "family.jpg", alt: "Family protected by insurance", width: 1400, height: 933 }
};

// SPECIAL_PROFILES — loans.html (special profiles list).
export const SPECIAL_PROFILES = [
  { name: "Cash salary profiles" },
  { name: "Without ITR profiles" },
  { name: "CIBIL deviations (550+)" },
  { name: "Without plan permissions" },
  { name: "Technical deviations" },
  { name: "Gramakantam profiles" },
  { name: "GO 111 profiles" },
  { name: "Single document loans" },
  { name: "Sale deed amount fully" },
  { name: "Agriculture loans" },
  { name: "Leased rental discounting loans" },
  { name: "Notary loans" }
];

// PROFILE_DISCLAIMER — loans.html (special profiles note).
export const PROFILE_DISCLAIMER = "Outcomes depend on credit score, documents, property and lender policy.";

// LENDER_SOURCE — server/default-lenders.json (37 published records; compact source keys retained verbatim).
const LENDER_SOURCE = [
  {
    n: "SBI",
    c: "psu",
    i: "SB",
    k: "#1f6fb5",
    r: "7.25% – 8.45%*",
    emi: "From ~₹791/₹1L*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹10 Cr+*",
    fee: "As per lender schedule*",
    b: ["Wide branch network and multiple home-loan variants", "Suitable for salaried, self-employed and transfer cases"],
    p: ["home", "lap", "personal", "education", "car", "transfer"]
  },
  {
    n: "HDFC Bank",
    c: "private",
    i: "HD",
    k: "#0b3d91",
    r: "7.90% – 9.40%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹10 Cr+*",
    fee: "Login/legal/processing as applicable*",
    b: ["Fast digital processing for eligible profiles", "Wide range across home, LAP and personal loans"],
    p: ["home", "lap", "personal", "business", "car", "education"]
  },
  {
    n: "ICICI Bank",
    c: "private",
    i: "IC",
    k: "#e0662b",
    r: "7.90% – 9.50%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹10 Cr+*",
    fee: "As per lender schedule*",
    b: ["Quick approvals with strong digital journey", "Good options for home loan, top-up and transfer"],
    p: ["home", "lap", "personal", "business", "transfer"]
  },
  {
    n: "Axis Bank",
    c: "private",
    i: "AX",
    k: "#97144d",
    r: "8.35% – 9.70%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Flexible eligibility for salaried and professionals", "Home, LAP and business loan options"],
    p: ["home", "lap", "personal", "business", "education"]
  },
  {
    n: "Kotak Mahindra Bank",
    c: "private",
    i: "KM",
    k: "#d52b1e",
    r: "7.99% – 8.90%*",
    emi: "Indicative, varies*",
    t: "Up to 20 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Competitive rates for strong credit profiles", "Smooth documentation for eligible cases"],
    p: ["home", "lap", "personal", "business"]
  },
  {
    n: "Bank of Baroda",
    c: "psu",
    i: "BB",
    k: "#e8590c",
    r: "7.45% – 9.20%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹10 Cr+*",
    fee: "As per lender schedule*",
    b: ["Attractive home-loan and transfer options", "Useful for purchase, construction and top-up"],
    p: ["home", "lap", "personal", "education", "transfer"]
  },
  {
    n: "Canara Bank",
    c: "psu",
    i: "CB",
    k: "#0b7fb8",
    r: "7.40% – 9.40%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹10 Cr+*",
    fee: "As per lender schedule*",
    b: ["Strong PSU presence across South India", "Flexible repayment and floating-rate options"],
    p: ["home", "lap", "personal", "education", "msme"]
  },
  {
    n: "Union Bank of India",
    c: "psu",
    i: "UB",
    k: "#c8102e",
    r: "7.35% – 9.00%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹10 Cr+*",
    fee: "As per lender schedule*",
    b: ["Competitive PSU rates for home and mortgage", "Options for salaried and self-employed borrowers"],
    p: ["home", "lap", "personal", "education"]
  },
  {
    n: "Punjab National Bank",
    c: "psu",
    i: "PN",
    k: "#a6192e",
    r: "7.45% – 9.10%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹10 Cr+*",
    fee: "As per lender schedule*",
    b: ["Reliable PSU lender with broad reach", "Home and property loans with flexible tenures"],
    p: ["home", "lap", "personal", "car"]
  },
  {
    n: "Indian Bank",
    c: "psu",
    i: "IN",
    k: "#1b4f9c",
    r: "7.40% – 9.00%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹10 Cr+*",
    fee: "As per lender schedule*",
    b: ["Good fit for home and loan against property", "Strong network in Telangana/AP region"],
    p: ["home", "lap", "personal", "business"]
  },
  {
    n: "IDFC FIRST Bank",
    c: "private",
    i: "ID",
    k: "#9b1c31",
    r: "8.50% – 10.00%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Digital journey with quick turnaround", "Flexible approach for varied income profiles"],
    p: ["home", "lap", "personal", "business"]
  },
  {
    n: "Yes Bank",
    c: "private",
    i: "YB",
    k: "#1d5fa8",
    r: "8.70% – 10.50%*",
    emi: "Indicative, varies*",
    t: "Up to 25 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Home loan and LAP for salaried & self-employed", "Balance transfer with top-up options"],
    p: ["home", "lap", "business", "transfer"]
  },
  {
    n: "Federal Bank",
    c: "private",
    i: "FB",
    k: "#1a56a6",
    r: "8.80% – 10.20%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹3 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Personal service with regional presence", "Home, LAP and personal loan options"],
    p: ["home", "lap", "personal", "gold"]
  },
  {
    n: "IndusInd Bank",
    c: "private",
    i: "II",
    k: "#8c1c2e",
    r: "8.75% – 10.50%*",
    emi: "Indicative, varies*",
    t: "Up to 25 years",
    amt: "₹3 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Fast processing for personal/business needs", "Suited to self-employed and business owners"],
    p: ["personal", "business", "home", "car"]
  },
  {
    n: "Bandhan Bank",
    c: "private",
    i: "BN",
    k: "#c8202f",
    r: "8.50% – 10.50%*",
    emi: "Indicative, varies*",
    t: "Up to 25 years",
    amt: "₹2 L – ₹3 Cr+*",
    fee: "As per lender schedule*",
    b: ["Home and small-business friendly lending", "Reach in semi-urban and growing markets"],
    p: ["home", "business", "personal", "msme"]
  },
  {
    n: "UCO Bank",
    c: "psu",
    i: "UC",
    k: "#1f4e9c",
    r: "7.45% – 8.90%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Straightforward PSU home loan process", "Option to transfer an existing loan"],
    p: ["home", "lap", "personal", "transfer"]
  },
  {
    n: "Central Bank of India",
    c: "psu",
    i: "CI",
    k: "#d2232a",
    r: "7.20% – 8.70%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Affordable rates for eligible profiles", "Wide branch network and PSU backing"],
    p: ["home", "lap", "personal", "education"]
  },
  {
    n: "Indian Overseas Bank",
    c: "psu",
    i: "IO",
    k: "#1b5fa6",
    r: "7.50% – 9.50%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Home loan and mortgage options", "Good fit for steady-income profiles"],
    p: ["home", "lap", "personal", "education"]
  },
  {
    n: "Bank of India",
    c: "psu",
    i: "BI",
    k: "#e87722",
    r: "7.35% – 8.95%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Competitive floating-rate home loans", "Suitable for purchase and construction"],
    p: ["home", "lap", "personal", "business"]
  },
  {
    n: "IDBI Bank",
    c: "private",
    i: "IB",
    k: "#00796b",
    r: "7.75% – 9.50%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Competitive home loans with large network", "Options for property and mortgage loans"],
    p: ["home", "lap", "personal", "education"]
  },
  {
    n: "Bajaj Finserv",
    c: "nbfc",
    i: "BF",
    k: "#0b5ea8",
    r: "8.30% – 11.00%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "Processing/login as applicable*",
    b: ["Quick processing and flexible eligibility", "Strong in home, LAP, personal & business"],
    p: ["home", "lap", "personal", "business", "transfer"]
  },
  {
    n: "Tata Capital",
    c: "nbfc",
    i: "TC",
    k: "#1c3f94",
    r: "8.60% – 11.50%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Trusted group with wide product coverage", "Flexible for salaried and self-employed"],
    p: ["home", "lap", "personal", "business", "education"]
  },
  {
    n: "HDB Financial Services",
    c: "nbfc",
    i: "HF",
    k: "#1e56a0",
    r: "9.00% – 13.00%*",
    emi: "Indicative, varies*",
    t: "Up to 20 years",
    amt: "₹2 L – ₹2 Cr+*",
    fee: "As per lender schedule*",
    b: ["Useful for profiles needing flexible approach", "LAP and business loan options"],
    p: ["lap", "business", "personal", "home"]
  },
  {
    n: "L&T Finance",
    c: "nbfc",
    i: "LT",
    k: "#0a3b8c",
    r: "8.50% – 11.50%*",
    emi: "Indicative, varies*",
    t: "Up to 25 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Home, LAP and MSME focus", "Simple documentation for eligible cases"],
    p: ["home", "lap", "msme", "business"]
  },
  {
    n: "LIC Housing Finance",
    c: "nbfc",
    i: "LH",
    k: "#0c58a3",
    r: "7.50% – 9.50%*",
    emi: "Indicative, varies*",
    t: "Up to 30 years",
    amt: "₹5 L – ₹5 Cr+*",
    fee: "As per lender schedule*",
    b: ["Dedicated housing finance company", "Home purchase, construction and plot loans"],
    p: ["home", "plot", "lap"]
  },
  {
    n: "Muthoot Finance",
    c: "nbfc",
    i: "MF",
    k: "#e11b22",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Flexible, by product",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Well known for quick gold loans", "Business and personal credit options"],
    p: ["gold", "business", "personal"]
  },
  {
    n: "Shriram Finance",
    c: "nbfc",
    i: "SF",
    k: "#1d4f91",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Flexible, by product",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Strong in vehicle and MSME financing", "Considers varied income profiles"],
    p: ["vehicle", "msme", "business", "personal"]
  },
  {
    n: "Cholamandalam",
    c: "nbfc",
    i: "CH",
    k: "#c8102e",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Flexible, by product",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Vehicle finance and loan against property", "Home loan and business credit options"],
    p: ["vehicle", "lap", "home", "business"]
  },
  {
    n: "Edelweiss",
    c: "nbfc",
    i: "ED",
    k: "#7a1f3d",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Up to 15 years",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Loan against property and mortgage focus", "Suited to larger, property-backed needs"],
    p: ["lap", "home", "business"]
  },
  {
    n: "IIFL Finance",
    c: "nbfc",
    i: "IF",
    k: "#f58220",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Flexible, by product",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Gold, home and business loan options", "Quick turnaround for eligible profiles"],
    p: ["gold", "home", "business", "personal"]
  },
  {
    n: "Sundaram Finance",
    c: "nbfc",
    i: "SU",
    k: "#1f4f8f",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Flexible, by product",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Long-standing name in vehicle finance", "Home and commercial vehicle options"],
    p: ["vehicle", "car", "home"]
  },
  {
    n: "Mahindra Finance",
    c: "nbfc",
    i: "MH",
    k: "#d31f26",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Flexible, by product",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Strong semi-urban and rural reach", "Vehicle, personal and SME financing"],
    p: ["vehicle", "personal", "msme"]
  },
  {
    n: "Hero FinCorp",
    c: "nbfc",
    i: "HF",
    k: "#e31e24",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Flexible, by product",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Two-wheeler, personal and business loans", "Loan against property options"],
    p: ["vehicle", "personal", "lap", "business"]
  },
  {
    n: "Shriram City",
    c: "nbfc",
    i: "SC",
    k: "#2457a6",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Flexible, by product",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Home and MSME loans with simple process", "Considers self-employed & varied income"],
    p: ["home", "msme", "business"]
  },
  {
    n: "CreditAccess Grameen",
    c: "nbfc",
    i: "CG",
    k: "#7b2d8e",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Flexible, by product",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Focus on income-generating small loans", "Reach in semi-urban and rural areas"],
    p: ["business", "msme", "personal"]
  },
  {
    n: "Tata Motors Finance",
    c: "nbfc",
    i: "TM",
    k: "#2a3f9a",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Flexible, by product",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Commercial and passenger vehicle financing", "Backed by an established auto group"],
    p: ["vehicle", "car"]
  },
  {
    n: "Reliance Home Finance",
    c: "nbfc",
    i: "RH",
    k: "#1b6ac9",
    r: "Varies by profile*",
    emi: "Depends on product*",
    t: "Flexible, by product",
    amt: "Varies by product & profile*",
    fee: "As per lender schedule*",
    b: ["Housing finance and property loan options", "Subject to current lender availability"],
    p: ["home", "lap"]
  }
];

// LENDER_LOGOS — official files published on as-financial.vercel.app, copied locally.
const LENDER_LOGOS = {
  "SBI": "assets/img/lenders/sbi.svg",
  "HDFC Bank": "assets/img/lenders/hdfc-bank.svg",
  "ICICI Bank": "assets/img/lenders/icici-bank.svg",
  "Axis Bank": "assets/img/lenders/axis-bank.svg",
  "Kotak Mahindra Bank": "assets/img/lenders/kotak-mahindra-bank.svg",
  "Bank of Baroda": "assets/img/lenders/bank-of-baroda.svg",
  "Canara Bank": "assets/img/lenders/canara-bank.svg",
  "Union Bank of India": "assets/img/lenders/union-bank-of-india.svg",
  "Punjab National Bank": "assets/img/lenders/punjab-national-bank.svg",
  "Indian Bank": "assets/img/lenders/indian-bank.svg",
  "IDFC FIRST Bank": "assets/img/lenders/idfc-first-bank.svg",
  "Yes Bank": "assets/img/lenders/yes-bank.svg",
  "Federal Bank": "assets/img/lenders/federal-bank.svg",
  "IndusInd Bank": "assets/img/lenders/indusind-bank.svg",
  "Bandhan Bank": "assets/img/lenders/bandhan-bank.svg",
  "UCO Bank": "assets/img/lenders/uco-bank.svg",
  "Central Bank of India": "assets/img/lenders/central-bank-of-india.svg",
  "Indian Overseas Bank": "assets/img/lenders/indian-overseas-bank.svg",
  "Bank of India": "assets/img/lenders/bank-of-india.svg",
  "IDBI Bank": "assets/img/lenders/idbi-bank.svg",
  "Bajaj Finserv": "assets/img/lenders/bajaj-finserv.svg",
  "Tata Capital": "assets/img/lenders/tata-capital.svg",
  "HDB Financial Services": "assets/img/lenders/hdb-financial-services.svg",
  "L&T Finance": "assets/img/lenders/lt-finance.svg",
  "LIC Housing Finance": "assets/img/lenders/lic-housing-finance.png",
  "Muthoot Finance": "assets/img/lenders/muthoot-finance.png",
  "Shriram Finance": "assets/img/lenders/shriram-finance.png",
  "Cholamandalam": "assets/img/lenders/cholamandalam.svg",
  "Edelweiss": "assets/img/lenders/edelweiss.png",
  "IIFL Finance": "assets/img/lenders/iifl-finance.png",
  "Sundaram Finance": "assets/img/lenders/sundaram-finance.png",
  "Mahindra Finance": "assets/img/lenders/mahindra-finance.png",
  "Hero FinCorp": "assets/img/lenders/hero-fincorp.png",
  "Shriram City": "assets/img/lenders/shriram-city.png",
  "CreditAccess Grameen": "assets/img/lenders/creditaccess-grameen.png",
  "Tata Motors Finance": "assets/img/lenders/tata-motors-finance.svg",
  "Reliance Home Finance": "assets/img/lenders/reliance-home-finance.png"
};

// LENDERS — server/default-lenders.json (mapped from the 37 published records above).
const lenderSlug = (name) => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const LENDERS = LENDER_SOURCE.map((lender) => ({
  slug: lenderSlug(lender.n),
  name: lender.n,
  category: lender.c,
  initials: lender.i,
  color: lender.k,
  rate: lender.r,
  emi: lender.emi,
  tenure: lender.t,
  amount: lender.amt,
  fee: lender.fee,
  benefits: lender.b,
  products: lender.p,
  logo: LENDER_LOGOS[lender.n] || ''
}));

export const LENDER_PRODUCT_LABELS = {
  home: 'Home', lap: 'LAP', personal: 'Personal', business: 'Business',
  education: 'Education', plot: 'Plot', car: 'Car', vehicle: 'Vehicle',
  gold: 'Gold', transfer: 'Balance transfer', msme: 'MSME'
};

// LENDER_CATEGORIES — index.html (lender filter tabs).
export const LENDER_CATEGORIES = {
  psu: "Public sector",
  private: "Private banks",
  nbfc: "NBFCs & HFCs"
};

// LENDER_DISCLAIMER — index.html (lender network note).
export const LENDER_DISCLAIMER = "*Indicative rates/terms only. Actual offers vary by lender policy, eligibility, and profile. Lender names/logos belong to their respective owners.";

// TESTIMONIALS — index.html (three published customer quotes; exact attribution requires owner sign-off).
export const TESTIMONIALS = [
  {
    name: "Donthuri Aravind Goud",
    product: "Personal loan",
    source: "Customer feedback",
    quote: `“I had a very good experience with their service. They provided excellent support and helped me process my personal loan very quickly. The process was smooth, simple, and hassle-free. The staff were very helpful and responsive throughout the process. Highly recommended for their fast and professional service.”`
  },
  {
    name: "Asarla Kumar",
    product: "Home loan",
    source: "Customer feedback",
    quote: `“Very happy with the home loan service. The team explained everything clearly, handled the documentation properly and completed the process much faster than I expected. Good communication and professional support from start to finish — thank you for the excellent service.”`
  },
  {
    name: "Sudhakar Sindhu",
    product: "Financial services",
    source: "Customer feedback",
    quote: `“Excellent Financial Services & Solutions! I had a very positive experience with their services. The team is professional, supportive, and provides clear and honest guidance throughout the process.”`
  }
];

// FAQS — index.html (five homepage FAQs) and contact.html (five unique contact FAQs).
export const FAQS = [
  {
    question: "Does AS Financial charge a fee for loan assistance?",
    answer: `For many retail loans we may be compensated by the lender. If any service fee applies, we will inform you clearly before you proceed. You can discuss charges and terms with our advisor.`,
    source: "index.html"
  },
  {
    question: "Will checking my eligibility affect my credit score?",
    answer: `An initial discussion or soft check typically does not impact your credit score. Formal lender applications may involve checks as per lender process — we can explain this before submission.`,
    source: "index.html"
  },
  {
    question: "I have a low CIBIL score or no ITR. Can I still get a loan?",
    answer: `Possibilities depend on lender policies and your overall profile. Share your details with us and we can discuss available options and what documents may help.`,
    source: "index.html"
  },
  {
    question: "How long does approval and disbursal take?",
    answer: `Timelines vary by loan type, lender and document readiness. We will guide you on the expected steps and help coordinate during the process.`,
    source: "index.html"
  },
  {
    question: "What happens after I submit an enquiry?",
    answer: `We review your requirement, contact you to understand your profile, discuss possible options with relevant lenders, and share a checklist of documents/next steps if you choose to proceed. The process and outcomes depend on lender policies and your profile.`,
    source: "index.html"
  },
  {
    question: "What should I bring to the first meeting?",
    answer: `Just your basic details — income, existing loans and what you're planning. We will give you a tailored document checklist after we understand your profile. No need to bring originals to the first meeting.`,
    source: "contact.html"
  },
  {
    question: "Do you charge for the first consultation?",
    answer: `No. Eligibility checks and initial advice are free. If a service fee applies to your specific case, we disclose it in writing before proceeding.`,
    source: "contact.html"
  },
  {
    question: "Can you help if I live outside Hyderabad?",
    answer: `Yes. Much of the process can be completed over phone, WhatsApp and email. For property-linked loans we may need to coordinate a local visit or use a trusted representative.`,
    source: "contact.html"
  },
  {
    question: "What happens after I submit an enquiry?",
    answer: `We review your details, get in touch to understand your requirement, discuss possible lender options, and explain the next steps and documents that may be needed if you decide to proceed. Timelines and outcomes vary by lender and profile.`,
    source: "contact.html"
  },
  {
    question: "How long does the process usually take?",
    answer: `Timelines vary by loan type, lender process, and how quickly required documents are available. We can share an indicative process flow after understanding your case, but we do not guarantee approval or specific timelines.`,
    source: "contact.html"
  }
];

// GUIDES — guides.html (six published cards) and index.html (two featured variants with different titles).
export const GUIDES = [
  {
    slug: "documents-commonly-needed-for-a-home-loan",
    title: "Documents commonly needed for a home loan",
    readTime: "6 min read",
    category: "Home loans",
    excerpt: "A practical checklist of KYC, income, bank statements, and property documents that lenders may ask for. Requirements vary by lender and profile.",
    body: [{ type: "p", text: "A practical checklist of KYC, income, bank statements, and property documents that lenders may ask for. Requirements vary by lender and profile." }],
    bodyAvailable: false
  },
  {
    slug: "ways-to-strengthen-your-loan-application-profile",
    title: "Ways to strengthen your loan application profile",
    readTime: "Guide",
    category: "Credit profile",
    excerpt: "Timely repayments, lower credit utilization, and consistent income records can help improve lender confidence. Outcomes depend on lender policy.",
    body: [{ type: "p", text: "Timely repayments, lower credit utilization, and consistent income records can help improve lender confidence. Outcomes depend on lender policy." }],
    bodyAvailable: false
  },
  {
    slug: "when-a-balance-transfer-may-be-worth-considering",
    title: "When a balance transfer may be worth considering",
    readTime: "Guide",
    category: "Balance transfer",
    excerpt: "Compare interest rate difference, remaining tenure, processing/foreclosure charges, and total savings before switching your loan.",
    body: [{ type: "p", text: "Compare interest rate difference, remaining tenure, processing/foreclosure charges, and total savings before switching your loan." }],
    bodyAvailable: false
  },
  {
    slug: "how-emi-tenure-and-interest-rate-affect-total-cost",
    title: "How EMI, tenure, and interest rate affect total cost",
    readTime: "Guide",
    category: "EMI planning",
    excerpt: "A longer tenure can reduce monthly EMI but may increase total interest. Use calculators to compare scenarios before deciding.",
    body: [{ type: "p", text: "A longer tenure can reduce monthly EMI but may increase total interest. Use calculators to compare scenarios before deciding." }],
    bodyAvailable: false
  },
  {
    slug: "part-prepayment-what-to-check-before-paying-extra",
    title: "Part-prepayment: what to check before paying extra",
    readTime: "Guide",
    category: "Prepayment",
    excerpt: "Understand prepayment charges (if any), how the lender adjusts tenure/EMI, and the potential interest savings over time.",
    body: [{ type: "p", text: "Understand prepayment charges (if any), how the lender adjusts tenure/EMI, and the potential interest savings over time." }],
    bodyAvailable: false
  },
  {
    slug: "preparing-for-a-business-loan-discussion",
    title: "Preparing for a business loan discussion",
    readTime: "Guide",
    category: "Business loans",
    excerpt: "Keep business details, bank statements, and purpose of funds ready. Lenders assess profile, cash flow, and documentation as per policy.",
    body: [{ type: "p", text: "Keep business details, bank statements, and purpose of funds ready. Lenders assess profile, cash flow, and documentation as per policy." }],
    bodyAvailable: false
  },
  {
    slug: "ways-to-improve-your-credit-profile-before-applying",
    title: "Ways to improve your credit profile before applying",
    readTime: "4 min read",
    category: "Credit health",
    excerpt: "Timely repayments, lower utilisation and clean records can help strengthen your loan application profile.",
    body: [{ type: "p", text: "Timely repayments, lower utilisation and clean records can help strengthen your loan application profile." }],
    bodyAvailable: false
  },
  {
    slug: "when-a-balance-transfer-may-make-sense",
    title: "When a balance transfer may make sense",
    readTime: "5 min read",
    category: "Balance transfer",
    excerpt: "Compare rates, fees, remaining tenure and overall savings before switching your existing loan.",
    body: [{ type: "p", text: "Compare rates, fees, remaining tenure and overall savings before switching your existing loan." }],
    bodyAvailable: false
  }
];

// ABOUT — about.html (Our mission, Our reach, Our promise, Our difference).
export const ABOUT = {
  mission: "Make borrowing understandable, affordable and accessible for every Indian family and small business.",
  reach: "Local advice in Hyderabad and a published lender directory for a range of loan needs.",
  promise: "Charges disclosed by the lender. Clear documentation. Advisor support during business hours.",
  difference: "We work for your outcome, not a single lender's product sheet."
};

// DOCUMENTS — loans.html (document categories, What to expect (initial discussion) and note).
export const DOCUMENTS = {
  categories: [
    { title: "Identity & address", items: ["Aadhaar, PAN, passport, utility bill"] },
    { title: "Income proof", items: ["Salary slips, Form 16, ITR, bank statements"] },
    { title: "Property papers", items: ["Sale deed, EC, approvals, NOC"] },
    { title: "Business proof", items: ["GST, Udyam, P&L, current account"] }
  ],
  initialDiscussion: {
    title: "What to expect (initial discussion)",
    steps: [
      {
        title: "Share your requirement",
        text: "We discuss your requirement, income/profile, and any property or existing loan details (as applicable)."
      },
      {
        title: "See possible options",
        text: "We explain possible lender options and the documents typically needed for your case."
      },
      {
        title: "Plan the next steps",
        text: "If you proceed, we share a tailored checklist and next steps."
      }
    ],
    disclaimer: "Guidance is indicative. Eligibility, documentation, timelines, and approval depend on lender policy and your profile."
  }
};

// FORM — contact.html (form fields and select options), index.html (popup consent variant) and server/validate.js (enquiry validation rules).
export const FORM = {
  product: [
    "Home Loan",
    "Personal Loan",
    "Business Loan",
    "Mortgage / LAP",
    "Education Loan",
    "Plot / Land Loan",
    "Car Loan",
    "Doctor Loan",
    "Balance Transfer",
    "Insurance",
    "General enquiry"
  ],
  popupProduct: [
    "Home Loan",
    "Personal Loan",
    "Business Loan",
    "Mortgage / LAP",
    "Education Loan",
    "Plot / Land Loan",
    "Car Loan",
    "Doctor Loan",
    "Balance Transfer",
    "Insurance",
    "Other / not sure"
  ],
  amount: [
    "Not sure yet",
    "Below ₹5 Lakh",
    "₹5 – 10 Lakh",
    "₹10 – 25 Lakh",
    "₹25 – 50 Lakh",
    "₹50 Lakh – 1 Crore",
    "Above ₹1 Crore"
  ],
  employment: ["Salaried", "Self-employed", "Business owner", "NRI"],
  consentText: "I authorise AS Financial to contact me about this enquiry and share relevant details with lenders/partners only with my consent for loan assistance. I accept the Privacy Policy.",
  popupConsentText: "I agree to be contacted by AS Financial about my enquiry by phone, SMS or WhatsApp and accept the Privacy Policy.",
  phoneHint: "Enter a 10-digit mobile number (you can include country code if needed).",
  popupPhoneHint: "10-digit mobile number (country code optional).",
  validation: {
    honeypotField: "website",
    controlCharacterPattern: /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,
    name: { required: true, maxLength: 100, minLength: 2, message: "Please enter your full name." },
    phone: {
      required: true,
      maxLength: 20,
      digitsOnlyPattern: /[^\d]/g,
      pattern: /^\d{10,13}$/,
      message: "Please enter a valid 10-digit mobile number."
    },
    email: {
      maxLength: 120,
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
      message: "Please enter a valid email address."
    },
    product: { required: true, maxLength: 80, fallback: "General enquiry" },
    amount: { maxLength: 40, pattern: /^[\d,\s.\-–₹A-Za-z/()]+$/, message: "Please enter a valid requested amount." },
    income: { maxLength: 40 },
    employment: { maxLength: 60 },
    city: { maxLength: 60 },
    message: { maxLength: 2000 },
    source: { maxLength: 60, fallback: "Website form" },
    consent: {
      acceptedValues: [true, "true", "on", 1],
      message: "Please accept the consent note so we can contact you."
    },
    submissionId: { maxLength: 80, stripPattern: /[^A-Za-z0-9_-]/g }
  }
};

// LEGAL — privacy-policy.html (section titles and text) and terms-of-use.html (section titles and loan facilitator disclosure).
export const LEGAL = {
  privacy: {
    source: "privacy-policy.html",
    sections: [
      {
        title: "1. Information we collect",
        summary: "When you submit an enquiry or contact us, we may collect your name, phone number, email address, city, loan requirement, employment details and any message you choose to share."
      },
      {
        title: "2. How we use your information",
        summary: "We use your information to respond to your enquiry, understand your loan requirements, contact you by phone/SMS/WhatsApp/email, and provide guidance on suitable loan options. We do not sell your personal information."
      },
      {
        title: "3. Consent and sharing of information",
        summary: "With your consent and as needed to assist your enquiry, we may share relevant details with banks, NBFCs, or service partners involved in processing your loan request. We share only information necessary for that purpose and expect such parties to handle it appropriately."
      },
      {
        title: "4. Data storage & security",
        summary: "We take reasonable technical and organizational measures to protect information submitted through this website. No method of transmission or storage is completely secure, so please avoid submitting unnecessary sensitive information on shared devices."
      },
      {
        title: "5. Your choices",
        summary: "You may ask us to update or delete your contact information, or opt out of future communications, by contacting us using the details below. We retain enquiry information only as long as reasonably needed for loan assistance, follow-up, legal/compliance, or legitimate business purposes, unless a longer or shorter period is required by law or you request deletion where applicable."
      },
      {
        title: "6. Analytics and website usage",
        summary: "We use first-party analytics to understand website usage and improve our services, such as page views, button clicks, and form submission status. We do not intentionally store your name, phone number, email address, or enquiry message in analytics events. IP addresses are processed in a hashed/anonymized form for security and aggregate analytics. On the contact page, a Google Maps iframe loads when the embedded map is used and may receive technical data such as your IP address under Google's privacy policy. When a site key is configured, Cloudflare Turnstile may load to protect forms and may process device and network information for bot detection. Your browser may also store limited local data (such as preferences or session information) needed for site functionality."
      },
      {
        title: "7. Contact us",
        summary: `AS Financial Services and Solutions
Panchavati Colony Road No. 1, Medipalli, Hyderabad, Telangana 500098
Phone: +91 91827 03079
Email: asfinancialservicesandsolution@gmail.com`
      }
    ]
  },
  terms: {
    source: "terms-of-use.html",
    sections: [
      { title: "1. About this website", summary: "This website is operated by AS Financial Services and Solutions, Medipalli, Hyderabad. The information provided is for general guidance and enquiry purposes only." },
      { title: "2. No financial advice or guarantee", summary: "Content on this website, including calculators and guides, is indicative and informational. It does not constitute legal, tax, or financial advice, and it does not guarantee loan approval, interest rates, eligibility, timelines, or disbursal." },
      { title: "3. Loan facilitation", summary: "AS Financial Services and Solutions acts as a loan facilitator/intermediary support service and does not itself lend money unless explicitly stated. Final loan decisions, terms, charges, and approvals are determined by the respective banks/NBFCs and applicable policies." },
      { title: "4. Accuracy of information", summary: "We aim to keep information accurate and up to date, but we do not warrant completeness or accuracy at all times. Product features, rates, fees, and eligibility criteria may change without notice." },
      { title: "5. User responsibilities", summary: "You agree to provide accurate information when submitting enquiries or forms and to use this website lawfully. You must not misuse the website, attempt unauthorized access, or submit false or misleading information." },
      { title: "6. Third-party links and tools", summary: "This website may include links to third-party services (such as maps or messaging platforms). We are not responsible for third-party content, availability, or policies." },
      { title: "7. Intellectual property", summary: "Website content, branding, and design elements are owned by or licensed to AS Financial Services and Solutions unless otherwise stated. Third-party names, logos, and marks belong to their respective owners." },
      { title: "8. Limitation of liability", summary: "To the extent permitted by law, AS Financial Services and Solutions shall not be liable for losses arising from use of, or reliance on, website content or from temporary unavailability of the website." },
      { title: "9. Privacy", summary: "Your use of this website is also subject to our Privacy Policy." },
      { title: "10. Contact", summary: "For questions about these terms, contact us at asfinancialservicesandsolution@gmail.com or +91 91827 03079." }
    ],
    facilitatorDisclosure: "AS Financial Services and Solutions acts as a loan facilitator/intermediary support service and does not itself lend money unless explicitly stated. Final loan decisions, terms, charges, and approvals are determined by the respective banks/NBFCs and applicable policies."
  }
};

// GALLERY / POSTS — server-published only. The static baseline is empty so no
// unpublished posters or articles can appear when the API is unavailable.
export const GALLERY = [];
export const POSTS = [];

// JOBS — default sample vacancies shown on the careers page. Admin can replace/manage these from the admin panel.
export const JOBS = [
  {
    id: 'JOB-1',
    title: 'Loan Advisor (Customer Support)',
    department: 'Sales & Advisory',
    type: 'Full-time',
    location: 'Hyderabad, Telangana',
    experience: '0-2 years',
    summary: 'Help customers understand loan options, collect basic details, and guide them to the right next step.',
    responsibilities: [
      'Handle inbound/outbound customer enquiries',
      'Explain loan options and required documents clearly',
      'Coordinate with lenders and internal team for follow-ups'
    ],
    requirements: [
      'Good communication in Telugu/English/Hindi (preferred)',
      'Basic knowledge of loans or willingness to learn',
      'Comfortable with phone and WhatsApp follow-ups'
    ],
    applyEmail: 'asfinancialservicesandsolution@gmail.com',
    applyPhone: '+91 91827 03079',
    active: true,
    published: true,
    order: 1
  },
  {
    id: 'JOB-2',
    title: 'Business Development Executive',
    department: 'Business Development',
    type: 'Full-time',
    location: 'Hyderabad, Telangana',
    experience: '1-3 years',
    summary: 'Build referral partnerships and connect customers with suitable loan solutions through trusted outreach.',
    responsibilities: [
      'Develop referral partner relationships',
      'Identify customers with home/business/personal loan needs',
      'Maintain follow-up records and support conversions'
    ],
    requirements: [
      'Field or sales experience preferred',
      'Strong local network is a plus',
      'Professional and customer-friendly communication'
    ],
    applyEmail: 'asfinancialservicesandsolution@gmail.com',
    applyPhone: '+91 91827 03079',
    active: true,
    published: true,
    order: 2
  },
  {
    id: 'JOB-3',
    title: 'Documentation & Operations Coordinator',
    department: 'Operations',
    type: 'Full-time',
    location: 'Medipalli, Hyderabad',
    experience: '0-2 years',
    summary: 'Support loan application processing with document checks, coordination, and status follow-ups.',
    responsibilities: [
      'Collect and verify customer documents',
      'Coordinate application status with lenders/partners',
      'Maintain accurate records and timely updates'
    ],
    requirements: [
      'Basic computer and documentation skills',
      'Attention to detail and organised work style',
      'Prior loan/finance office experience is a plus'
    ],
    applyEmail: 'asfinancialservicesandsolution@gmail.com',
    applyPhone: '+91 91827 03079',
    active: true,
    published: true,
    order: 3
  }
];

// IMAGES — local business photographs sourced from the existing live site at
// https://as-financial.vercel.app. Filenames map to PRODUCTS/GUIDES slugs.
export const IMAGES = {
  products: {
    "home-loans": "home-loans-1200.jpg",
    "mortgage-loans": "mortgage-loans-1200.jpg",
    "personal-loans": "personal-loans-1200.jpg",
    "business-loans": "business-loans-1200.jpg",
    "education-loans": "education-loans-1200.jpg",
    "plot-and-land-loans": "plot-and-land-loans-1200.jpg",
    "car-and-two-wheeler-loans": "car-and-two-wheeler-loans-1200.jpg",
    "doctor-loans": "doctor-loans-1200.jpg",
    "balance-transfer-and-top-up-loans": "balance-transfer-and-top-up-loans-1200.jpg",
    "instant-loans": "instant-loans-1200.jpg",
    "gold-loans": "gold-loans-1200.jpg",
    insurance: "insurance-1200.jpg"
  },
  guides: {
    "documents-commonly-needed-for-a-home-loan": "guide-documents-commonly-needed-for-a-home-loan-1200.jpg",
    "ways-to-strengthen-your-loan-application-profile": "guide-ways-to-strengthen-your-loan-application-profile-1200.jpg",
    "when-a-balance-transfer-may-be-worth-considering": "guide-when-a-balance-transfer-may-be-worth-considering-1200.jpg",
    "how-emi-tenure-and-interest-rate-affect-total-cost": "guide-how-emi-tenure-and-interest-rate-affect-total-cost-1200.jpg",
    "part-prepayment-what-to-check-before-paying-extra": "guide-part-prepayment-what-to-check-before-paying-extra-1200.jpg",
    "preparing-for-a-business-loan-discussion": "guide-preparing-for-a-business-loan-discussion-1200.jpg",
    "ways-to-improve-your-credit-profile-before-applying": "guide-ways-to-improve-your-credit-profile-before-applying-1200.jpg",
    "when-a-balance-transfer-may-make-sense": "guide-when-a-balance-transfer-may-make-sense-1200.jpg"
  }
};

// Intrinsic dimensions of the 1200px variants, used to reserve space before
// images load. WebP variants are generated from the same source files.
export const IMAGE_SIZES = {
  'about-advisor-1200.jpg': [1200, 801],
  'about-office-1200.jpg': [1200, 801],
  'balance-transfer-and-top-up-loans-1200.jpg': [1200, 901],
  'business-loans-1200.jpg': [1200, 900],
  'car-and-two-wheeler-loans-1200.jpg': [1200, 800],
  'doctor-loans-1200.jpg': [1200, 801],
  'education-loans-1200.jpg': [1200, 800],
  'gold-loans-1200.jpg': [1200, 901],
  'guide-documents-commonly-needed-for-a-home-loan-1200.jpg': [1200, 901],
  'guide-how-emi-tenure-and-interest-rate-affect-total-cost-1200.jpg': [1200, 900],
  'guide-part-prepayment-what-to-check-before-paying-extra-1200.jpg': [1200, 901],
  'guide-preparing-for-a-business-loan-discussion-1200.jpg': [1200, 900],
  'guide-ways-to-improve-your-credit-profile-before-applying-1200.jpg': [1200, 1800],
  'guide-ways-to-strengthen-your-loan-application-profile-1200.jpg': [1200, 801],
  'guide-when-a-balance-transfer-may-be-worth-considering-1200.jpg': [1200, 901],
  'guide-when-a-balance-transfer-may-make-sense-1200.jpg': [1200, 901],
  'hero-home-1200.jpg': [1200, 675],
  'home-loans-1200.jpg': [1200, 796],
  'instant-loans-1200.jpg': [1200, 1424],
  'insurance-1200.jpg': [1200, 800],
  'mortgage-loans-1200.jpg': [1200, 901],
  'personal-loans-1200.jpg': [1200, 1800],
  'plot-and-land-loans-1200.jpg': [1200, 676],
  'statement-home-1200.jpg': [1200, 800]
};
