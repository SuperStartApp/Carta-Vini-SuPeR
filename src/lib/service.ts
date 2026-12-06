export const serviceCookie = { name: "swm-smart-service-auth", path: "/servizio" };

export const serviceFeatures = {
  can_wines: "Disponibilità vini",
  can_glass: "Disponibilità al calice",
  can_glass_prices: "Modifica prezzi al calice",
  can_dishes: "Disponibilità piatti",
  can_drinks: "Disponibilità drink",
  can_pairings: "Abbinamenti gastronomici",
} as const;

export type ServiceSettings = { enabled: boolean } & Record<keyof typeof serviceFeatures, boolean>;
export type ServiceRestaurant = Omit<ServiceSettings, "enabled" | "can_glass_prices"> & {
  id: string; name: string; logo_url?: string | null;
};
export type ServiceMembership = { user_id: string; enabled: boolean; label: string | null };

export const serviceUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const serviceModules = { wines: "Vini", glass: "Calici", dishes: "Menù", drinks: "Drink" } as const;
export type ServiceModule = keyof typeof serviceModules;
export type ServiceProduct = {
  id: string; name: string; winery: string | null; vintage: number | null; volume_ml: number | null;
  price: number | null; formula_name?: string | null; status: "available" | "suspended" | "unavailable"; blocked: boolean; expected: string;
};
export type ServiceList = {
  items: ServiceProduct[]; categories: { id: string; name: string }[];
  total: number; available: number; suspended: number; blocked: number;
  no_price: number; can_edit_price: boolean; can_toggle_glass: boolean;
};

export function parseGlassPrice(input: string): number | null | undefined {
  const value = input.trim();
  if (!value) return null;
  if (!/^\d{1,6}(?:[.,]\d{1,2})?$/.test(value)) return undefined;
  const price = Number(value.replace(",", "."));
  return price > 0 ? price : undefined;
}
