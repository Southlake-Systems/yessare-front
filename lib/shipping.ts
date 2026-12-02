import { API_BASE, type ShippingOption } from "./orders";

export type Serviceability = {
  pincode: string;
  serviceable: boolean;
  zone: {
    name: string;
    eta_min_days: number;
    eta_max_days: number;
    cod_available: boolean;
  } | null;
  options: ShippingOption[];
};

export async function checkServiceability(
  pincode: string,
  subtotal?: number
): Promise<Serviceability> {
  const query = new URLSearchParams({ pincode });
  if (subtotal !== undefined) query.set("subtotal", String(subtotal));

  const res = await fetch(
    `${API_BASE}/shipping/serviceability/?${query.toString()}`,
    { cache: "no-store" }
  );

  if (!res.ok) {
    let message = "Could not check delivery availability.";
    try {
      const data = await res.json();
      message = data?.detail || message;
    } catch {
      // keep default
    }
    throw new Error(message);
  }

  return (await res.json()) as Serviceability;
}
