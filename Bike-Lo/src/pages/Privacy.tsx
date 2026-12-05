import LegalPage, { type Section } from "@/components/legal/LegalPage";

const contact = [
  "Bikezlo Motorrad India LLP",
  "H No P-230, Kistamma Enclave",
  "Old Alwal, Hyderabad, Telangana – India",
];

const sections: Section[] = [
  {
    n: 1,
    title: "Information We Collect",
    blocks: [
      { h: "Personal Information" },
      { ul: ["Name", "Phone number", "Email address", "Address", "Identity verification"] },
      { h: "Transaction Info" },
      { ul: ["Vehicle purchase details", "Service history", "Payment information", "Buyback requests"] },
      { h: "Technical Info" },
      { ul: ["Device type", "IP address", "Browser information", "App usage analytics"] },
    ],
  },
  {
    n: 2,
    title: "How We Use Your Information",
    blocks: [
      {
        p: "Your information may be used for processing vehicle purchases, providing service updates, customer support, fraud prevention, and improving platform performance.",
      },
      {
        p: "2rueprice.com may also send offers, promotions, and service reminders through WhatsApp, SMS, email, or phone calls.",
      },
    ],
  },
  {
    n: 3,
    title: "Information Sharing",
    blocks: [
      {
        p: "2rueprice.com may share information with payment gateways, logistics partners, inspection agencies, and government authorities when legally required. 2rueprice.com does not sell personal user data to third parties.",
      },
    ],
  },
  {
    n: 4,
    title: "Data Protection",
    blocks: [
      {
        p: "We implement secure servers, access control systems, and data encryption. However, no internet transmission is 100% secure, and 2rueprice.com cannot guarantee absolute security.",
      },
    ],
  },
  {
    title: "Refund & Cancellation Policy",
    blocks: [
      { h: "Vehicle Purchases" },
      {
        p: "Due to the nature of pre-owned vehicles, all sales are generally final once delivery is completed. Cancellation requests may be considered only before vehicle delivery and may be subject to administrative charges.",
      },
      { h: "Spare Parts & Accessories" },
      {
        p: "Returns accepted within 48 hours only if product is defective or incorrect. Products must be unused and in original packaging.",
      },
    ],
  },
  {
    title: "Seller Terms & Conditions",
    blocks: [
      {
        p: "Individuals selling vehicles to 2rueprice.com agree that they are the legal owner and the vehicle is not stolen or disputed.",
      },
      { ul: ["Legal Ownership", "Genuine Documents", "Disclose Accident History", "Insurance Details"] },
      {
        p: "Failure to disclose accurate information may result in legal liability. 2rueprice.com reserves the right to reject vehicles.",
      },
    ],
  },
  {
    title: "Disclaimer",
    blocks: [
      {
        p: "2rueprice.com acts as a facilitator for used vehicle transactions. All information provided on the website is for informational purposes only. We strive for accuracy but do not guarantee that vehicle specifications, availability, or prices are always up-to-date.",
      },
    ],
  },
  {
    title: "Contact Details",
    blocks: [
      {
        lines: [
          ...contact,
          "Customer Support available through official website and mobile application.",
          "Email: sales@2rueprice.com",
        ],
      },
    ],
  },
];

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      brand="2rueprice.com"
      updated="Last Updated: April 2026"
      intro={[
        "This Privacy Policy describes how Bikezlo Motorrad India LLP, operating 2rueprice.com, collects, uses, and protects user information when accessing the website or mobile application. By using the 2rueprice.com platform, you consent to the collection and use of information as described in this policy.",
      ]}
      sections={sections}
    />
  );
}
