export type ChristmasDeal = {
  id: string;
  /** Catalogue product id — the card links to /product/{productId}. */
  productId: number;
  name: string;
  brand: string;
  category: string;
  /** Christmas selling price, in rupees. Keep in sync with the catalogue. */
  price: number;
  /** List price used for the strike-through. Set equal to price to hide it. */
  mrp: number;
  image: string;
  blurb: string;
  tag: string;
};

/**
 * The five items on the Christmas bench. Each one is a real catalogue product
 * created under the INGCO brand, so the card links straight to its product
 * page where it can be added to the cart.
 */
export const CHRISTMAS_DEALS: ChristmasDeal[] = [
  {
    id: "rotary-hammer",
    productId: 963,
    name: "Brushless Rotary Hammer, 26 mm",
    brand: "INGCO",
    category: "Rotary hammer",
    price: 9999,
    mrp: 12499,
    image: "/christmas/products/rotary-hammer.jpg",
    blurb:
      "SDS-Plus rotary hammer with 2.5 J impact energy, three modes and two 4.0 Ah batteries in the box.",
    tag: "Trade pick",
  },
  {
    id: "impact-drill",
    productId: 964,
    name: "Brushless Impact Drill, 66 Nm",
    brand: "INGCO",
    category: "Impact drill",
    price: 5999,
    mrp: 8999,
    image: "/christmas/products/impact-drill.jpg",
    blurb:
      "13 mm metal chuck, two speeds and 30,000 bpm. Comes with two 2.0 Ah batteries, charger and 47 accessories.",
    tag: "Best seller",
  },
  {
    id: "compact-drill",
    productId: 965,
    name: "Cordless Drill, 0.8–10 mm",
    brand: "INGCO",
    category: "Cordless drill",
    price: 1500,
    mrp: 2299,
    image: "/christmas/products/compact-drill.jpg",
    blurb:
      "A light 12V drill with 25 Nm and two 1.5 Ah batteries. A good first tool for shelves and everyday fixes.",
    tag: "Gift under ₹2,000",
  },
  {
    id: "toolbox",
    productId: 966,
    name: '19" Stackable Toolbox, 25 kg',
    brand: "INGCO",
    category: "Tool storage",
    price: 1799,
    mrp: 2499,
    image: "/christmas/products/toolbox.jpg",
    blurb:
      "Impact-resistant PP case with two clasps, a removable foam insert and a 25 kg load rating. Stacks with the set.",
    tag: "Workshop essential",
  },
  {
    id: "combo-kit",
    productId: 967,
    name: "20V Brushless 3-Piece Combo Kit",
    brand: "INGCO",
    category: "Impact drill + grinder + rotary hammer",
    price: 15999,
    mrp: 21999,
    image: "/christmas/products/combo-kit.jpg",
    blurb:
      "Impact drill, angle grinder and rotary hammer, with two 4.0 Ah batteries, charger and 47 accessories.",
    tag: "Premium pick",
  },
];

export function formatRupees(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}
