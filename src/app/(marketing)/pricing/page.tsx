import Link from "next/link";
import type { Metadata } from "next";
import { money, parseFeatures } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Desk, Team, and Scale plans for Customer Support Agent. Talk to us to provision a workspace.",
  alternates: { canonical: "/pricing" },
};

export default async function PricingPage() {
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <article className="wrap section">
      <p className="kicker">Pricing</p>
      <h1>Plans for a desk you run yourself.</h1>
      <p className="lede">There is no card form in this build. Write to us and we provision the workspace. Prices below are the packaging, not a live checkout.</p>
      <div className="card-grid" style={{ marginTop: "1.5rem" }}>
        {plans.map((plan) => (
          <section key={plan.id} className={`card card-pad ${plan.highlighted ? "plan-hot" : ""}`}>
            <p className="kicker">{plan.highlighted ? "Most teams" : "Plan"}</p>
            <h2>{plan.name}</h2>
            <p className="price">
              {money(plan.priceCents)}
              <span className="fine"> / {plan.interval}</span>
            </p>
            <p style={{ margin: "0.8rem 0" }}>{plan.description}</p>
            <ul>
              {parseFeatures(plan.features).map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <Link className="btn btn-primary" href={`/contact?plan=${encodeURIComponent(plan.name)}`}>
              Talk to us about {plan.name}
            </Link>
          </section>
        ))}
      </div>
    </article>
  );
}
