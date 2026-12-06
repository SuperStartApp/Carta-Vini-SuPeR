import type { Assignment, Label, Status } from "./models";
import type { ServingMode } from "./pairing-mode";

export type Allergen = {
  id: number;
  name_it: string;
  name_en: string;
  description_it: string;
  description_en: string;
};

export type PublicItem = {
  id: string;
  name_it: string;
  name_en?: string;
  description_it?: string;
  description_en?: string;
  price: number;
  allergens: Allergen[];
};

export type PublicPairing = { wine_id: string; mode: ServingMode };
export const formulaCategoryFields = "formula_enabled,formula_price,formula_description_it,formula_description_en";
export type FormulaCategoryFields = {
  formula_enabled?: boolean; formula_price?: number | null;
  formula_description_it?: string | null; formula_description_en?: string | null;
};
export type PublicFormula = { price: number; description_it?: string; description_en?: string };
export function categoryFormula(category: FormulaCategoryFields): PublicFormula | undefined {
  if (!category.formula_enabled || category.formula_price == null) return;
  return { price: category.formula_price, description_it: category.formula_description_it ?? undefined,
    description_en: category.formula_description_en ?? undefined };
}

export type PublicDish = Omit<PublicItem, "price"> & { price?: number | null } & { paired_wine_ids: string[]; pairings?: PublicPairing[] };
export type PublicMenuCategory = Label & { dishes: PublicDish[]; formula?: PublicFormula };
export type PublicCocktailCategory = Label & { cocktails: PublicItem[] };
export type OrdinaryMenu = Label & {
  subtitle_it?: string | null; subtitle_en?: string | null;
  position: number; active: boolean; is_default: boolean;
};
export type PublicOrdinaryMenu = Omit<OrdinaryMenu, "active"> & { categories?: PublicMenuCategory[] };
export function publicOrdinaryMenus(source: { menus?: PublicOrdinaryMenu[]; menu: PublicMenuCategory[] }) {
  const legacy = source.menu ?? [];
  const menus = source.menus ?? (legacy.length ? [{
    id: "menu", name_it: "Menù", name_en: "Menu", position: 0, is_default: true,
  }] : []);
  return menus.map((menu: PublicOrdinaryMenu) => ({ ...menu, categories: menu.categories ?? (menu.is_default ? legacy : []) }));
}

export type MenuCategory = Label & FormulaCategoryFields & { position: number; menu_id?: string };
export type Dish = Omit<PublicItem, "allergens" | "price"> & {
  price: number | null;
  category_id: string; position: number; status: Status;
  allergen_ids: number[]; wine_ids: string[]; serving_modes: ServingMode[];
};
export type PairingOption = Assignment & { name: string; winery: string; category: string };

export type ListKind = "menu" | "cocktail";
export const listTables = {
  menu: { items: "swm_dishes", categories: "swm_menu_categories", allergens: "swm_dish_allergens", itemKey: "dish_id" },
  cocktail: { items: "swm_cocktails", categories: "swm_cocktail_categories", allergens: "swm_cocktail_allergens", itemKey: "cocktail_id" },
} as const;
