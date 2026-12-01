export const id = n => "45000000-0000-4000-8000-" + String(n).padStart(12, "0");
export const restaurants = [id(61), id(62)];
export const catalogWine = id(200);
export const slugs = ["osteria-dimostrativa", "enosteria-del-gallo"];
const dish = (title_it, title_en, allergens = []) => ({ kind: "dish", title_it, title_en, allergens });
const wine = { kind: "wine", wine_id: catalogWine, allergens: [] };
const note = { kind: "text", title_it: "Benvenuto dello chef", description_it: "Acqua inclusa.", allergens: [] };
const menu = (title_it, title_en, price, ...items) => ({
  title_it, title_en, price, price_label_it: price == null ? "Su richiesta" : "a persona",
  price_label_en: price == null ? "On request" : "per person", active: true,
  groups: [{ title_it: "Percorso degustazione", title_en: "Tasting courses", items }],
});
const occasion = (slug, title_it, title_en, position, menus, options = {}) => ({
  slug, title_it, title_en, position, menus, active: true,
  description_it: "Una proposta speciale della nostra cucina.", ...options,
});
export const samples = [
  [restaurants[0], occasion("natale-2026", "Natale 2026", "Christmas 2026", 10, [
    menu("Carne", "Meat", 65, dish("Cappelletti in brodo", "Cappelletti in broth", [1, 3])),
    menu("Pesce", "Fish", 75, dish("Branzino al forno", "Baked sea bass", [4])),
  ], { valid_from: "2026-12-25", valid_until: "2026-12-25", conditions_it: "Pranzo dalle 12:30.", conditions_en: "Lunch from 12:30.",
    booking_kind: "web", booking_value: "https://www.thefork.it/", booking_it: "Prenota Natale", booking_en: "Book Christmas" })],
  [restaurants[0], occasion("capodanno-2027", "Capodanno 2027", "New Year’s Eve", 20, [
    menu("Carne", "Meat", 85, dish("Brasato al vino rosso", "Red wine braised beef", [12])),
    menu("Pesce", "Fish", 95, dish("Ravioli ai crostacei", "Shellfish ravioli", [1, 2, 3])),
  ], { valid_from: "2026-12-31", valid_until: "2027-01-01", booking_kind: "whatsapp", booking_value: "+39061234567" })],
  [restaurants[0], occasion("degustazione", "Degustazione enogastronomica", "Food and wine tasting", 30, [
    { ...menu("In cantina", "In the cellar", 49, dish("Selezione di formaggi", undefined, [7]), wine, note),
      inclusions_it: "Degustazione guidata e acqua.", inclusions_en: "Guided tasting and water." },
  ], { booking_kind: "email", booking_value: "eventi@example.test" })],
  [restaurants[0], occasion("gruppi", "Menù per gruppi", "Group menu", 40, [
    menu("Conviviale", "Shared table", null, dish("Verdure di stagione")),
  ], { booking_kind: "phone", booking_value: "+39061234567" })],
  [restaurants[0], occasion("evento-scaduto", "Evento scaduto", "Past event", 50, [
    menu("Degustazione", "Tasting", 25, dish("Zuppa della casa")),
  ], { publish_until: "2000-01-01T00:00" })],
  [restaurants[1], occasion("evento-riservato", "Evento secondo ristorante", "Second restaurant event", 10, [
    menu("Percorso della casa", "House tasting", 55, dish("Risotto alle erbe")),
  ])],
  [restaurants[0], occasion("evento-programmato", "Evento programmato", "Scheduled event", 60, [
    menu("Percorso futuro", "Future tasting", 50, dish("Assaggi della casa")),
  ], { publish_from: "2099-01-01T12:00" })],
  [restaurants[0], occasion("evento-incompleto", "Evento incompleto", "Incomplete event", 70, [])],
  [restaurants[0], occasion("degustazione-estesa", "Degustazione estesa", "Extended tasting", 80, [{
    ...menu("Percorso dimostrativo", "Demo menu", 120),
    groups: Array.from({ length: 3 }, (_, group) => ({
      title_it: `Sequenza ${group + 1}`, title_en: `Sequence ${group + 1}`,
      items: Array.from({ length: 12 }, (_, n) => ({
        ...dish(`Porzione prova ${String(group * 12 + n + 1).padStart(2,"0")}`, undefined, [1]),
        description_it: "Pane a lievitazione naturale con verdure aromatiche e olio extravergine.",
      })),
    })),
  }], { active: false })],
];
