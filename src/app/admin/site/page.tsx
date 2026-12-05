import { ActionForm, SubmitButton } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { money, parseFeatures } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  deletePlanAction,
  deleteTestimonialAction,
  savePlanAction,
  saveTestimonialAction,
} from "@/server/content-actions";

export default async function SiteContentPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "settings.manage")) return <Forbidden action="editing site content" />;
  const [plans, quotes] = await Promise.all([
    prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <>
      <header className="page-intro">
        <h1>Site content</h1>
        <p>Pricing and quotes shown on the public site. There is no card checkout.</p>
      </header>
      <h2>Plans</h2>
      <ActionForm action={savePlanAction} className="card card-pad form-grid" submitLabel="Add plan">
        <label className="field">
          Name
          <input className="input" name="name" required />
        </label>
        <label className="field">
          Price in dollars
          <input className="input" name="price" type="number" min="0" step="1" required defaultValue="0" />
        </label>
        <label className="field">
          Interval
          <input className="input" name="interval" defaultValue="month" />
        </label>
        <label className="field">
          Sort
          <input className="input" name="sortOrder" type="number" defaultValue="0" />
        </label>
        <label className="field">
          Description
          <input className="input" name="description" required />
        </label>
        <label className="field">
          Features, one per line
          <textarea className="textarea" name="features" required />
        </label>
        <label className="check">
          <input type="checkbox" name="highlighted" /> Highlight
        </label>
      </ActionForm>
      <div className="form-grid" style={{ marginTop: "1rem" }}>
        {plans.map((plan) => (
          <article key={plan.id} className="card card-pad">
            <ActionForm action={savePlanAction} className="form-grid" submitLabel="Save plan" submitClassName="btn">
              <input type="hidden" name="id" value={plan.id} />
              <label className="field">
                Name
                <input className="input" name="name" required defaultValue={plan.name} />
              </label>
              <label className="field">
                Price in dollars
                <input className="input" name="price" type="number" min="0" step="1" required defaultValue={plan.priceCents / 100} />
              </label>
              <label className="field">
                Interval
                <input className="input" name="interval" defaultValue={plan.interval} />
              </label>
              <label className="field">
                Sort
                <input className="input" name="sortOrder" type="number" defaultValue={plan.sortOrder} />
              </label>
              <label className="field">
                Description
                <input className="input" name="description" required defaultValue={plan.description} />
              </label>
              <label className="field">
                Features, one per line
                <textarea className="textarea" name="features" required defaultValue={parseFeatures(plan.features).join("\n")} />
              </label>
              <label className="check">
                <input type="checkbox" name="highlighted" defaultChecked={plan.highlighted} /> Highlight
              </label>
            </ActionForm>
            <p className="fine">{money(plan.priceCents)}</p>
            <ActionForm action={deletePlanAction} confirmMessage="Remove this plan?" submitLabel="">
              <input type="hidden" name="id" value={plan.id} />
              <SubmitButton label="Remove plan" className="btn btn-danger btn-small" />
            </ActionForm>
          </article>
        ))}
      </div>
      <h2 style={{ marginTop: "2rem" }}>Quotes</h2>
      <ActionForm action={saveTestimonialAction} className="card card-pad form-grid" submitLabel="Add quote">
        <label className="field">
          Name
          <input className="input" name="name" required />
        </label>
        <label className="field">
          Role
          <input className="input" name="role" required />
        </label>
        <label className="field">
          Company
          <input className="input" name="company" required />
        </label>
        <label className="field">
          Sort
          <input className="input" name="sortOrder" type="number" defaultValue="0" />
        </label>
        <label className="field">
          Quote
          <textarea className="textarea" name="quote" required />
        </label>
        <label className="check">
          <input type="checkbox" name="published" defaultChecked /> Published
        </label>
      </ActionForm>
      <div className="form-grid" style={{ marginTop: "1rem" }}>
        {quotes.map((quote) => (
          <article key={quote.id} className="card card-pad">
            <ActionForm action={saveTestimonialAction} className="form-grid" submitLabel="Save quote" submitClassName="btn">
              <input type="hidden" name="id" value={quote.id} />
              <label className="field">
                Name
                <input className="input" name="name" required defaultValue={quote.name} />
              </label>
              <label className="field">
                Role
                <input className="input" name="role" required defaultValue={quote.role} />
              </label>
              <label className="field">
                Company
                <input className="input" name="company" required defaultValue={quote.company} />
              </label>
              <label className="field">
                Sort
                <input className="input" name="sortOrder" type="number" defaultValue={quote.sortOrder} />
              </label>
              <label className="field">
                Quote
                <textarea className="textarea" name="quote" required defaultValue={quote.quote} />
              </label>
              <label className="check">
                <input type="checkbox" name="published" defaultChecked={quote.published} /> Published
              </label>
            </ActionForm>
            <ActionForm action={deleteTestimonialAction} confirmMessage="Remove this quote?" submitLabel="">
              <input type="hidden" name="id" value={quote.id} />
              <SubmitButton label="Remove quote" className="btn btn-danger btn-small" />
            </ActionForm>
          </article>
        ))}
      </div>
    </>
  );
}
