import { ShieldCheck, Undo2, Wallet, Wrench } from "lucide-react";

// Copy carried over from the previous site. Confirm each promise with the business before launch.
const benefits = [
  { icon: Undo2, title: "5-day trial", description: "Test ride your bike for 5 days with full refund option" },
  { icon: ShieldCheck, title: "Verified bikes", description: "All bikes go through 75-point quality inspection" },
  { icon: Wallet, title: "Easy financing", description: "Lowest down payment with assisted finance options" },
  { icon: Wrench, title: "6-month warranty", description: "Comprehensive engine warranty for peace of mind" },
];

export default function BenefitsSection() {
  return (
    <section aria-labelledby="benefits-heading" className="px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <h2 id="benefits-heading" className="mb-6 text-4xl text-brand-ink">
          Why buy with 2TruePrice
        </h2>
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(({ icon: Icon, title, description }) => (
            <li
              key={title}
              className="flex flex-col rounded-lg border border-line bg-white p-6 transition-colors duration-300 hover:border-brand-red motion-reduce:transition-none"
            >
              <Icon className="mb-4 size-8 text-brand-red" aria-hidden="true" />
              <h3 className="mb-2 text-2xl text-brand-ink">{title}</h3>
              <p className="text-sm text-ink-muted">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
