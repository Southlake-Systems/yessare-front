import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  Layers,
  MessageCircle,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import Section from "@/app/components/Section";
import BrandSection from "@/app/components/brand/BrandSection";
import ProductRail from "@/app/components/ui/ProductRail";
import SectionHeader from "@/app/components/ui/SectionHeader";
import TrustStrip from "@/app/components/ui/TrustStrip";
import { getBrands, getHomeSections } from "@/lib/api";
import {
  getCategories,
  getStorefrontProducts,
  type StoreProduct,
} from "@/lib/storefront";
import { STORE, whatsappLink } from "@/lib/storeConfig";

export const dynamic = "force-dynamic";

type HomeSectionView = {
  id: number;
  title: string;
  products: Array<Record<string, unknown>>;
};

const features = [
  {
    title: "Comprehensive",
    description:
      "A complete one-stop ecosystem for professional industrial machinery and everyday domestic tools.",
    icon: <ShieldCheck className="h-7 w-7" />,
    tone: "bg-blue-50 text-blue-700",
  },
  {
    title: "Multibrand",
    description:
      "Curated selections from global names like Bosch, Makita and iBELL, alongside dependable value brands.",
    icon: <Layers className="h-7 w-7" />,
    tone: "bg-amber-50 text-amber-700",
  },
  {
    title: "Competitive",
    description:
      "Pricing built to match the marketplaces, with local service and support you can walk into.",
    icon: <BadgePercent className="h-7 w-7" />,
    tone: "bg-emerald-50 text-emerald-700",
  },
  {
    title: "Expert Support",
    description:
      "Genuine spares and technical guidance from a team that works with these tools every day.",
    icon: <Wrench className="h-7 w-7" />,
    tone: "bg-rose-50 text-rose-700",
  },
];

const reviews = [
  {
    name: "Sojin S Daniel",
    role: "Local Guide",
    text: "Excellent selection of power tools and equipment. Wide range including spanners, generators, drilling, welding and cutting machines.",
  },
  {
    name: "Azharudheen N",
    role: "Customer",
    text: "Highly recommended power tool shop with a wide range of branded products like Bosch, Makita and DeWalt. Competitive pricing.",
  },
  {
    name: "Vrindha Vijayan",
    role: "Customer",
    text: "Impressed with the collection and quality. From agricultural tools to industrial machines, everything is available under one roof.",
  },
  {
    name: "Amal Pradeep",
    role: "Customer",
    text: "Friendly and helpful staff who explain everything clearly. Good quality tools at reasonable prices.",
  },
  {
    name: "Adarsh Praveen",
    role: "Customer",
    text: "Clean shop, excellent tools and very friendly staff. Great overall experience with good pricing.",
  },
  {
    name: "Abdulla TK",
    role: "Local Guide",
    text: "Wide range of power tools and equipment. Staff are very friendly and helpful, especially Sujatha.",
  },
];

export default async function Home() {
  const [categories, bestsellers, newArrivals, deals, sections, brands] =
    await Promise.all([
      getCategories(),
      getStorefrontProducts({ sort: "bestsellers", pageSize: 10 }),
      getStorefrontProducts({ sort: "newest", pageSize: 10 }),
      getStorefrontProducts({ deals: true, pageSize: 8 }),
      getHomeSections(),
      getBrands({ shopOnly: true }),
    ]);

  const topCategories = categories
    .filter((category) => category.product_count > 0)
    .slice(0, 10);

  const bestsellerProducts: StoreProduct[] = bestsellers.results;
  const newProducts: StoreProduct[] = newArrivals.results;
  const dealProducts: StoreProduct[] = deals.results;

  return (
    <div className="min-h-screen bg-white">
      <Header />

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#f8fbff]">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/shopherotools.png"
            alt="Professional power tools"
            className="absolute inset-0 h-full w-full object-cover object-[center_35%]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 via-[46%] to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-white to-transparent" />
        </div>

        <div className="relative z-10 mx-auto flex min-h-[560px] max-w-[1600px] items-center px-6 py-16 sm:px-10 lg:px-16">
          <div className="max-w-[680px]">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700 backdrop-blur">
              Kerala&apos;s tools supermarket
            </p>

            <h1 className="text-5xl font-black leading-[0.98] tracking-tight text-slate-950 sm:text-6xl lg:text-[76px]">
              Everything you need.
              <br />
              <span className="text-blue-600">One place.</span>
            </h1>

            <p className="mt-6 max-w-[560px] text-base leading-7 text-slate-600 sm:text-lg">
              Professional power tools, industrial equipment and everyday
              essentials from trusted brands — with genuine warranty support and
              cash on delivery.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/shop/all"
                className="group inline-flex h-[52px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 text-sm font-bold text-white shadow-[0_14px_30px_rgba(37,99,235,0.25)] transition hover:-translate-y-0.5 hover:bg-blue-700"
              >
                Shop all tools
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <a
                href={whatsappLink(
                  "Hello Yessare, I need help choosing the right tool."
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-[52px] items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-white/90 px-7 text-sm font-bold text-slate-900 backdrop-blur transition hover:-translate-y-0.5 hover:bg-slate-50"
              >
                <MessageCircle className="h-4 w-4" />
                Ask an expert
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-semibold text-slate-700">
              <HeroTrust text="Genuine products" />
              <HeroTrust text="300+ brands" />
              <HeroTrust text="COD available" />
            </div>
          </div>
        </div>
      </section>

      <TrustStrip />

      {/* CATEGORIES */}
      {topCategories.length > 0 && (
        <section id="categories" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Browse the catalogue"
            title="Shop by category"
            description="Start from the job you need to do — we will take you to the right tools."
            href="/shop/all"
            linkLabel="All categories"
          />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {topCategories.map((category) => (
              <Link
                key={category.id}
                href={`/shop/all?category=${encodeURIComponent(category.slug)}`}
                className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  {category.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={category.image}
                      alt={category.name}
                      className="h-full w-full object-contain p-5 mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300">
                      <Wrench className="h-10 w-10" />
                    </div>
                  )}
                </div>
                <div className="border-t border-slate-200 bg-white px-4 py-3">
                  <h3 className="line-clamp-1 text-sm font-bold text-slate-900 transition group-hover:text-blue-700">
                    {category.name}
                  </h3>
                  <p className="mt-1 text-[11px] font-semibold text-slate-500">
                    {category.min_price
                      ? `From ₹${Math.round(category.min_price).toLocaleString("en-IN")}`
                      : `${category.product_count} products`}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* BESTSELLERS */}
      {bestsellerProducts.length > 0 && (
        <section className="bg-slate-50 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeader
              eyebrow="Flying off the shelves"
              title="Bestsellers this week"
              description="The tools our customers keep coming back for."
              href="/shop/all?sort=bestsellers"
              linkLabel="View bestsellers"
            />
            <ProductRail products={bestsellerProducts} />
          </div>
        </section>
      )}

      {/* SUPPORT BANNER */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-slate-900 px-6 py-8 text-white sm:px-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-yellow-400">
                Not sure which tool fits the job?
              </p>
              <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
                Talk to someone who uses these tools.
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                Tell us the material, the workload and your budget. We will
                recommend the right machine and the accessories that go with it.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <a
                href={`tel:${STORE.phoneHref}`}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-yellow-400 px-6 text-sm font-bold text-slate-950 transition hover:bg-yellow-300"
              >
                Call {STORE.phone}
              </a>
              <a
                href={whatsappLink(
                  "Hello Yessare, I need help choosing the right tool."
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/30 px-6 text-sm font-bold text-white transition hover:bg-white/10"
              >
                WhatsApp us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* NEW ARRIVALS */}
      {newProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Fresh stock"
            title="New arrivals"
            description="The latest machines and kits added to the catalogue."
            href="/shop/all?sort=newest"
            linkLabel="See what's new"
          />
          <ProductRail products={newProducts} />
        </section>
      )}

      {/* DEALS */}
      {dealProducts.length > 0 && (
        <section className="bg-gradient-to-b from-amber-50 to-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeader
              eyebrow="Limited-time pricing"
              title="Deals worth acting on"
              description="Genuine products at reduced prices while stock lasts."
              href="/shop/all?deals=true"
              linkLabel="All deals"
            />
            <ProductRail products={dealProducts} />
          </div>
        </section>
      )}

      {/* ADMIN CURATED SECTIONS */}
      {sections.map((section: HomeSectionView) => (
        <Section
          key={section.id}
          sectionId={section.id}
          title={section.title}
          items={section.products}
          type="product"
        />
      ))}

      {/* BRANDS */}
      {brands.length > 0 && <BrandSection brands={brands} />}

      {/* WHY CHOOSE US */}
      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Our standards"
            title="Engineered for excellence"
            description="We do not just sell tools; we provide the reliability and support required to build the future."
          />

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((item) => (
              <div
                key={item.title}
                className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-xl"
              >
                <span
                  className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl ${item.tone}`}
                >
                  {item.icon}
                </span>
                <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="bg-white py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              Since 2016
            </p>
            <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
              Our journey
            </h2>
            <div className="mt-4 h-1.5 w-16 rounded-full bg-yellow-400" />
            <p className="mt-6 text-base leading-7 text-slate-600">
              Founded in 2016 as a small tools rental store, Yessare has grown
              into Kerala&apos;s first tools supermarket. Today we offer a wide
              range of tools from leading brands, combining affordability,
              reliability and strong after-sales support — all under one roof.
            </p>

            <div className="mt-8 grid grid-cols-3 gap-4">
              <Stat value="300+" label="Global brands" />
              <Stat value="10,000+" label="Customers served" />
              <Stat value="10+" label="Years of service" />
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 shadow-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/shop.png"
              alt="Yessare Tools store"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* MILESTONES */}
      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Recognition"
            title="Our achievements"
            description="Relationships built with brands and customers over a decade."
          />

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Kerala's No.1",
                desc: "iBELL tools dealer",
                icon: "/brands/ibell.png",
              },
              {
                title: "Authorised",
                desc: "Bosch Service Center (Kollam)",
                icon: "/brands/bosch.png",
              },
              {
                title: "Best Dealer",
                desc: "Makita dealer in Kollam",
                icon: "/brands/makita.png",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="group rounded-2xl border border-slate-200 bg-white p-8 text-center transition hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.icon}
                    alt={`${item.title} logo`}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
                  {item.title}
                </h3>
                <p className="mt-2 text-xl font-black text-slate-900">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOUNDER */}
      <section className="bg-white py-20">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-10 px-4 sm:px-6 md:flex-row lg:px-8">
          <div className="h-56 w-56 overflow-hidden rounded-full border-8 border-slate-100 shadow-xl md:h-72 md:w-72">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/founder.png"
              alt="Founder of Yessare"
              className="h-full w-full object-cover object-[center_30%]"
            />
          </div>

          <div className="flex-1 text-center md:text-left">
            <h2 className="text-3xl font-black tracking-tight text-slate-900">
              The vision behind Yessare
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              &ldquo;Our journey began in 2016 with a simple goal: to make
              high-quality tools accessible to every worker in Kerala. What
              started as a rental service has evolved into a community hub for
              professionals and hobbyists alike. We believe that with the right
              tools, anyone can build greatness.&rdquo;
            </p>
            <div className="mt-5">
              <p className="text-lg font-bold text-slate-900">
                Sreerajan Savidham
              </p>
              <p className="text-sm font-semibold text-blue-700">
                Founder &amp; Managing Director
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="overflow-hidden bg-slate-50 py-20">
        <div className="mx-auto mb-12 max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
            Testimonials
          </p>
          <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            Trusted by thousands
          </h2>
        </div>

        <div className="relative flex items-center">
          <div className="animate-scroll flex cursor-pointer gap-5 hover:[animation-play-state:paused]">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex gap-5">
                {reviews.map((review) => (
                  <div
                    key={`${copy}-${review.name}`}
                    className="flex w-[340px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6"
                  >
                    <div>
                      <div className="mb-4 flex gap-1 text-amber-400">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <svg
                            key={star}
                            className="h-4 w-4 fill-current"
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        ))}
                      </div>
                      <p className="text-sm leading-6 text-slate-600">
                        &ldquo;{review.text}&rdquo;
                      </p>
                    </div>

                    <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">
                        {review.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {review.name}
                        </p>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          {review.role}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-slate-50 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-slate-50 to-transparent" />
        </div>
      </section>

      {/* CTA */}
      <section className="bg-yellow-400 py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
            Experience tools like never before.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base font-medium text-slate-800 sm:text-lg">
            Visit our supermarket in Kollam or browse the full catalogue online.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/shop/all"
              className="inline-flex h-12 items-center justify-center rounded-xl bg-slate-950 px-8 text-sm font-bold text-white transition hover:bg-slate-800"
            >
              Shop the catalogue
            </Link>
            <a
              href={whatsappLink("Hello Yessare, I would like to visit your store.")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center justify-center rounded-xl border-2 border-slate-950 px-8 text-sm font-bold text-slate-950 transition hover:bg-slate-950 hover:text-white"
            >
              Get directions
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

function HeroTrust({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[9px] font-bold text-white">
        ✓
      </span>
      {text}
    </span>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="text-2xl font-black text-slate-900 sm:text-3xl">{value}</p>
      <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">
        {label}
      </p>
    </div>
  );
}