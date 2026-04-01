interface FeatureProps {
  icon: React.ReactNode;
  title: string;
  desc: string;
}

function Feature({ icon, title, desc }: FeatureProps) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm border border-amber-100 hover:shadow-md hover:border-amber-200 transition-all">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 mb-4">
        {icon}
      </div>
      <h3 className="font-bold text-zinc-900 mb-1.5">{title}</h3>
      <p className="text-sm text-zinc-500 leading-relaxed">{desc}</p>
    </div>
  );
}

const PosIcon = () => (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
  </svg>
);

const ProductIcon = () => (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
  </svg>
);

const CustomerIcon = () => (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const KitchenIcon = () => (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ReportsIcon = () => (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);

const SecurityIcon = () => (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
  </svg>
);

import React from "react";

const features: FeatureProps[] = [
  { icon: <PosIcon />, title: "POS System", desc: "Fast order creation with customer lookup, product catalog, chef assignment, and instant PDF receipts." },
  { icon: <ProductIcon />, title: "Product Catalog", desc: "Manage your full bakery catalog with availability toggles, categories, and pricing." },
  { icon: <CustomerIcon />, title: "Customer Management", desc: "Register and manage customers with full order history and contact details." },
  { icon: <KitchenIcon />, title: "Kitchen Queue", desc: "Real-time chef assignment and kitchen order tracking with status notifications." },
  { icon: <ReportsIcon />, title: "Reports & Analytics", desc: "Daily revenue charts, top products, payment breakdowns, and business insights." },
  { icon: <SecurityIcon />, title: "Role-Based Access", desc: "Secure login with CASHIER and ADMIN roles, JWT authentication, and session management." },
];

export function FeaturesSection() {
  return (
    <section id="features" className="py-16 px-6 bg-white">
      <div className="mx-auto max-w-6xl">
        <div className="text-center mb-10">
          <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700 mb-3">
            Everything You Need
          </span>
          <h2 className="text-2xl font-extrabold text-zinc-900">
            Built for Modern Bakery Operations
          </h2>
          <p className="mt-2 text-sm text-zinc-500 max-w-xl mx-auto">
            From the counter to the kitchen — every tool your team needs in one place.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => <Feature key={f.title} {...f} />)}
        </div>
      </div>
    </section>
  );
}
