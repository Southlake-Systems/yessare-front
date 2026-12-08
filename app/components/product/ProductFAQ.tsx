import { productFaqs } from "@/lib/storeConfig";

type Props = {
  warranty?: string;
  inStock?: boolean;
  priceIncludesTax?: boolean;
};

export default function ProductFAQ({
  warranty,
  inStock,
  priceIncludesTax,
}: Props) {
  const faqs = productFaqs({ warranty, inStock, priceIncludesTax });

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <h2 className="text-xl font-black tracking-tight text-slate-900">
        Frequently asked questions
      </h2>

      <div className="mt-4 divide-y divide-slate-100">
        {faqs.map((faq) => (
          <details key={faq.question} className="group py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-800">
              {faq.question}
              <span className="text-lg font-light text-slate-400 transition group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-600">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
