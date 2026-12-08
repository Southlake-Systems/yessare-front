import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import { STORE } from "@/lib/storeConfig";

export const metadata = {
  title: "Terms of Service | Yessare",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Last updated: December 2026
        </p>

        <div className="mt-8 space-y-8 text-sm leading-7 text-slate-600">
          <section>
            <h2 className="text-lg font-bold text-slate-900">1. About us</h2>
            <p className="mt-2">
              This website is operated by Yessare Tools Supermarket,{" "}
              {STORE.address}. By placing an order you agree to these terms.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              2. Products and pricing
            </h2>
            <p className="mt-2">
              We make every effort to display accurate product details, images
              and prices. Prices are shown in Indian Rupees and include GST
              unless stated otherwise. We may correct pricing or availability
              errors before an order is dispatched and will contact you if that
              happens.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              3. Orders and payment
            </h2>
            <p className="mt-2">
              Orders are confirmed after successful payment or, for cash on
              delivery, after the order is accepted by our team. COD orders may
              be verified by phone before dispatch. We reserve the right to
              cancel orders that appear fraudulent or cannot be fulfilled.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">4. Delivery</h2>
            <p className="mt-2">
              We deliver locally in Kollam and ship across India through courier
              partners. Delivery estimates are indicative and may vary due to
              courier delays or serviceability. Please check your pincode on the
              product page before ordering.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              5. Returns and warranty
            </h2>
            <p className="mt-2">
              Returns are accepted for eligible products in original condition
              within the period stated in our returns policy. Warranty is
              provided by the respective brand and is subject to the brand&apos;s
              terms. Keep your GST invoice for warranty claims.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              6. Product support
            </h2>
            <p className="mt-2">
              For order tracking, returns, product issues or warranty help,
              contact us at{" "}
              <a
                href={`mailto:${STORE.email}`}
                className="font-semibold text-blue-700 hover:underline"
              >
                {STORE.email}
              </a>{" "}
              or call{" "}
              <a
                href={`tel:${STORE.phoneHref}`}
                className="font-semibold text-blue-700 hover:underline"
              >
                {STORE.phone}
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              7. Limitation of liability
            </h2>
            <p className="mt-2">
              To the extent permitted by law, our liability for any claim is
              limited to the value of the product purchased. We are not liable
              for indirect or consequential losses arising from product use.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
