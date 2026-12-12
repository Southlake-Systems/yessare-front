export const STORE = {
  name: "Yessare",
  tagline: "Tools Supermarket",
  phone: "+91 9633 968 574",
  phoneHref: "+919633968574",
  whatsapp: "918564888000",
  email: "support@yesare.com",
  address: "Chakkuvally, Kollam, Kerala",
  hours: "Mon – Sat, 9:00 AM – 7:00 PM",
};

export const ANNOUNCEMENTS = [
  "Christmas Workshop Sale — five deals on the bench until 25 December",
  "Cash on delivery available across India",
  "Genuine products from 300+ trusted brands",
  "Local delivery in Kollam • Courier across India",
  `Expert support: ${STORE.phone}`,
];

export const TRUST_BADGES = [
  {
    title: "Genuine Products",
    description: "Sourced from authorised brand channels.",
  },
  {
    title: "Cash on Delivery",
    description: "Pay when your order reaches you.",
  },
  {
    title: "Delivery & Courier",
    description: "Local delivery plus pan-India courier.",
  },
  {
    title: "Expert Support",
    description: "Tool advice from people who use them.",
  },
];

export const SUPPORT_ACTIONS = [
  {
    label: "Track my order",
    message: "Hello Yessare, I would like to track my order.",
  },
  {
    label: "Report a product issue",
    message: "Hello Yessare, I want to report a product issue.",
  },
  {
    label: "Request a return",
    message: "Hello Yessare, I want to request a return.",
  },
  {
    label: "Warranty claim",
    message: "Hello Yessare, I need help with a warranty claim.",
  },
];

export function whatsappLink(message: string) {
  return `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function productFaqs(product: {
  warranty?: string;
  inStock?: boolean;
  priceIncludesTax?: boolean;
}) {
  return [
    {
      question: "Is this product genuine and covered by warranty?",
      answer: `Yes. We source from authorised channels. Warranty for this item: ${
        product.warranty && product.warranty !== "No Warranty"
          ? product.warranty
          : "please contact us to confirm the applicable warranty"
      }.`,
    },
    {
      question: "Do you offer cash on delivery?",
      answer:
        "Yes, COD is available on serviceable pincodes. Use the pincode checker above to confirm delivery and COD availability for your address.",
    },
    {
      question: "How long does delivery take?",
      answer:
        "Local delivery in Kollam is usually completed quickly. Courier orders across India typically arrive within the estimated window shown at checkout.",
    },
    {
      question: "Will I get a GST invoice?",
      answer:
        "Yes. Every order includes a GST invoice with the product's HSN code and applicable tax rate.",
    },
    {
      question: "Can I return the product if it does not suit my work?",
      answer:
        "Returns are accepted under our returns policy for eligible products in original condition. Contact our team on WhatsApp and we will guide you through the process.",
    },
  ];
}
