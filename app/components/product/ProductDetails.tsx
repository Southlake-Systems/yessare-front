import { ShieldCheck } from "lucide-react";

type Props = {
  description?: string;
  specifications?: { id: number; name: string; spec: string }[];
  features?: { id: number; name: string }[];
  warranty?: string;
};

export default function ProductDetails({
  description,
  specifications = [],
  features = [],
  warranty,
}: Props) {
  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <h2 className="text-xl font-black tracking-tight text-slate-900">
        Product details
      </h2>

      {description && (
        <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">
          {description}
        </p>
      )}

      {specifications.length > 0 && (
        <Accordion title="Key specifications" defaultOpen>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <tbody>
                {specifications.map((spec, index) => (
                  <tr
                    key={spec.id}
                    className={index % 2 === 0 ? "bg-slate-50" : "bg-white"}
                  >
                    <th className="w-2/5 px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      {spec.name}
                    </th>
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {spec.spec}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Accordion>
      )}

      {features.length > 0 && (
        <Accordion title="Features" defaultOpen>
          <ul className="space-y-2">
            {features.map((feature) => (
              <li
                key={feature.id}
                className="flex items-start gap-2 text-sm leading-6 text-slate-600"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                {feature.name}
              </li>
            ))}
          </ul>
        </Accordion>
      )}

      <Accordion title="Warranty & support">
        <div className="flex items-start gap-3 rounded-xl bg-blue-50 p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
          <div>
            <p className="text-sm font-bold text-slate-900">
              {warranty && warranty !== "No Warranty"
                ? warranty
                : "Warranty as per brand terms"}
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Keep your GST invoice for claims. Our service desk can help you
              reach the authorised service centre and arrange genuine spares.
            </p>
          </div>
        </div>
      </Accordion>
    </section>
  );
}

function Accordion({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className="group mt-5 border-t border-slate-100 pt-5"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold text-slate-900">
        {title}
        <span className="text-lg font-light text-slate-400 transition group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}
