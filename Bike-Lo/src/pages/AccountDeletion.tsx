import { Link } from "react-router-dom";
import LegalPage, { type Section } from "@/components/legal/LegalPage";

const sections: Section[] = [
  {
    n: 1,
    title: "How to Delete Your Account",
    blocks: [
      { p: "You can permanently delete your account directly from the app at any time:" },
      { ul: ["Go to your Profile page.", "Scroll to the Danger Zone section.", "Select Delete Account and confirm."] },
      {
        p: "Alternatively, you may email our support team requesting account deletion from the email address registered with your account.",
      },
    ],
  },
  {
    n: 2,
    title: "What Gets Deleted",
    blocks: [
      { p: "When your account is deleted, we remove your personal profile information, including:" },
      {
        ul: [
          "Your name, email address, and phone number",
          "Your account login credentials",
          "Saved preferences and account settings",
          "Active listings created by you that are not part of a completed transaction",
        ],
      },
    ],
  },
  {
    n: 3,
    title: "Data We May Retain",
    blocks: [
      {
        p: "For legal, tax, accounting, and fraud-prevention purposes, we may retain certain transaction records (such as completed vehicle purchases or sales) even after your account is deleted. This data is kept only for as long as required by applicable law and is no longer linked to an active account.",
      },
    ],
  },
  {
    n: 4,
    title: "Important Notes",
    blocks: [
      {
        p: "Account deletion is permanent and cannot be undone. Once deleted, you will lose access to your order history, listings, and any benefits associated with the account.",
      },
      { p: "If you wish to use 2rueprice.com again in the future, you will need to create a new account." },
    ],
  },
];

const btn =
  "inline-flex min-h-11 items-center rounded-md bg-brand-red px-5 font-bold text-white hover:bg-brand-red-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red";

sections.push(
  {
    title: "Ready to delete your account?",
    blocks: [
      { p: "You can manage and delete your account from your profile page." },
      {
        node: (
          <Link to="/profile#danger-zone" className={btn}>
            Go to Profile
          </Link>
        ),
      },
    ],
  },
  {
    title: "Need Help?",
    blocks: [
      {
        lines: [
          "Bikezlo Motorrad India LLP",
          "H No P-230, Kistamma Enclave",
          "Old Alwal, Hyderabad, Telangana – India",
          "Customer Support available through official website and mobile application.",
          "Email: sales@2rueprice.com",
        ],
      },
    ],
  },
);

export default function AccountDeletion() {
  return (
    <LegalPage
      title="Account Deletion Policy"
      brand="2rueprice.com"
      updated="Last Updated: June 2026"
      intro={[
        "At 2rueprice.com, operated by Bikezlo Motorrad India LLP, you have full control over your personal data. This policy explains how you can request deletion of your 2rueprice.com account, what happens to your data when you do, and which information we may be required to retain.",
      ]}
      sections={sections}
    />
  );
}
