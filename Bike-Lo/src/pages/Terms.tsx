import LegalPage, { type Section } from "@/components/legal/LegalPage";

const sections: Section[] = [
  {
    n: 1,
    title: "General",
    blocks: [
      {
        p: "2rueprice.com is an omni-channel platform offering pre-owned motorcycles, scooters, spare parts, accessories, and vehicle services. All transactions conducted through 2rueprice.com are subject to these terms and applicable laws of India.",
      },
      { p: "2rueprice.com reserves the right to modify or update these terms at any time without prior notice." },
    ],
  },
  {
    n: 2,
    title: "Vehicle Sales",
    blocks: [
      {
        p: "All vehicles sold by 2rueprice.com are pre-owned vehicles and are inspected before sale. Customers are advised to verify the vehicle condition and documents before purchase.",
      },
      {
        p: "2rueprice.com ensures transparency in the vehicle evaluation process; however, normal wear and tear associated with used vehicles is expected.",
      },
    ],
  },
  {
    n: 3,
    title: "RC Transfer",
    blocks: [
      { p: "Vehicle ownership transfer (RC Transfer) will be initiated after completion of the sale." },
      {
        p: "The RC transfer process may take 45 to 120 days, depending on RTO procedures and documentation provided by the buyer and seller.",
      },
      { p: "Customers must cooperate in providing necessary documents required for the transfer process." },
    ],
  },
  {
    n: 4,
    title: "Warranty Policy",
    blocks: [
      {
        p: "Certain vehicles sold by 2rueprice.com may come with a limited engine warranty of up to 6 months, covering only specific internal engine components.",
      },
      { p: "The warranty does not cover:" },
      {
        ul: [
          "Accident damage",
          "Electrical components",
          "Consumable parts",
          "Damage due to negligence or improper maintenance",
        ],
      },
      { p: "Warranty claims are subject to inspection by the 2rueprice.com service team." },
    ],
  },
  {
    n: 5,
    title: "Assured Buyback Program",
    blocks: [
      { p: "2rueprice.com may offer an Assured Buyback Assurance on selected vehicles." },
      {
        p: "Under this program, customers may be eligible to sell the vehicle back to 2rueprice.com for 65% to 70% of the purchase value, subject to:",
      },
      { ul: ["Vehicle condition", "Usage", "Proper documentation", "No major accident or structural damage"] },
      { p: "Final valuation will be determined by 2rueprice.com after inspection." },
    ],
  },
  {
    n: 6,
    title: "Spare Parts & Accessories",
    blocks: [
      {
        p: "2rueprice.com sells spare parts and accessories sourced from trusted suppliers. While we aim to provide quality products, availability and compatibility may vary depending on the vehicle model.",
      },
      { p: "Customers should ensure the correct fitment for their vehicle before purchase." },
    ],
  },
  {
    n: 7,
    title: "Service & Maintenance",
    blocks: [
      {
        p: "Service work performed at 2rueprice.com service centers will be carried out by trained technicians. However, 2rueprice.com will not be responsible for any issues arising due to pre-existing mechanical conditions or misuse of the vehicle.",
      },
    ],
  },
  {
    n: 8,
    title: "Payments",
    blocks: [
      {
        p: "All payments must be made through approved payment methods such as bank transfer, UPI, or other authorized payment channels.",
      },
      {
        p: "2rueprice.com reserves the right to cancel any transaction in case of payment discrepancies or fraudulent activity.",
      },
    ],
  },
  {
    n: 9,
    title: "Limitation of Liability",
    blocks: [
      {
        p: "2rueprice.com shall not be held liable for any indirect, incidental, or consequential damages arising from the use of vehicles, spare parts, accessories, or services purchased through the platform.",
      },
    ],
  },
  {
    n: 10,
    title: "Governing Law",
    blocks: [
      {
        p: "All disputes arising from transactions with 2rueprice.com shall be subject to the jurisdiction of courts in Hyderabad, Telangana, India.",
      },
    ],
  },
];

export default function Terms() {
  return (
    <LegalPage
      title="Terms & Conditions"
      brand="2rueprice.com"
      updated="Last updated: April 2024"
      intro={[
        "Welcome to 2rueprice.com. By accessing or using our website, purchasing a vehicle, spare parts, accessories, or using our services, you agree to comply with the following terms and conditions.",
      ]}
      sections={sections}
      outro={["If you have any questions regarding these terms, please contact us at sales@2rueprice.com"]}
    />
  );
}
