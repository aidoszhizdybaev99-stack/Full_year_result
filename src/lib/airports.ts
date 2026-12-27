export interface Airport {
  iata: string;
  city: string;
  country: string; // ISO-2
  lat: number;
  lon: number;
  tz: string;
}

// [iata, город, страна, lat, lon, tz]
const RAW: [string, string, string, number, number, string][] = [
  // Казахстан
  ["ALA", "Алматы", "KZ", 43.352, 77.04, "Asia/Almaty"],
  ["NQZ", "Астана", "KZ", 51.022, 71.467, "Asia/Almaty"],
  ["TSE", "Астана", "KZ", 51.022, 71.467, "Asia/Almaty"],
  ["URA", "Уральск", "KZ", 51.151, 51.543, "Asia/Almaty"],
  ["HSA", "Туркестан", "KZ", 43.314, 68.236, "Asia/Almaty"],
  ["AKX", "Актобе", "KZ", 50.246, 57.206, "Asia/Almaty"],
  ["KZO", "Кызылорда", "KZ", 44.706, 65.592, "Asia/Almaty"],
  ["CIT", "Шымкент", "KZ", 42.364, 69.479, "Asia/Almaty"],
  ["KGF", "Караганда", "KZ", 49.671, 73.334, "Asia/Almaty"],
  ["KSN", "Костанай", "KZ", 53.207, 63.551, "Asia/Almaty"],
  ["UKK", "Усть-Каменогорск", "KZ", 50.036, 82.494, "Asia/Almaty"],
  ["GUW", "Атырау", "KZ", 47.122, 51.821, "Asia/Almaty"],
  ["PLX", "Семей", "KZ", 50.351, 80.234, "Asia/Almaty"],
  ["PWQ", "Павлодар", "KZ", 52.195, 77.074, "Asia/Almaty"],
  ["SCO", "Актау", "KZ", 43.86, 51.092, "Asia/Almaty"],
  ["DMB", "Тараз", "KZ", 42.867, 71.304, "Asia/Almaty"],
  ["DZN", "Жезказган", "KZ", 47.708, 67.733, "Asia/Almaty"],
  ["KOV", "Кокшетау", "KZ", 53.329, 69.595, "Asia/Almaty"],
  ["PPK", "Петропавловск", "KZ", 54.774, 69.184, "Asia/Almaty"],
  ["BXH", "Балхаш", "KZ", 46.887, 75.003, "Asia/Almaty"],
  // Соседи
  ["TAS", "Ташкент", "UZ", 41.258, 69.281, "Asia/Tashkent"],
  ["SKD", "Самарканд", "UZ", 39.701, 66.984, "Asia/Tashkent"],
  ["FRU", "Бишкек", "KG", 43.061, 74.478, "Asia/Bishkek"],
  ["OSS", "Ош", "KG", 40.609, 72.793, "Asia/Bishkek"],
  ["DYU", "Душанбе", "TJ", 38.543, 68.825, "Asia/Dushanbe"],
  ["ASB", "Ашхабад", "TM", 37.987, 58.361, "Asia/Ashgabat"],
  ["TBS", "Тбилиси", "GE", 41.669, 44.955, "Asia/Tbilisi"],
  ["KUT", "Кутаиси", "GE", 42.177, 42.483, "Asia/Tbilisi"],
  ["BUS", "Батуми", "GE", 41.61, 41.6, "Asia/Tbilisi"],
  ["GYD", "Баку", "AZ", 40.467, 50.047, "Asia/Baku"],
  ["EVN", "Ереван", "AM", 40.147, 44.396, "Asia/Yerevan"],
  // Россия
  ["DME", "Москва", "RU", 55.409, 37.906, "Europe/Moscow"],
  ["SVO", "Москва", "RU", 55.973, 37.415, "Europe/Moscow"],
  ["VKO", "Москва", "RU", 55.591, 37.262, "Europe/Moscow"],
  ["LED", "Санкт-Петербург", "RU", 59.8, 30.263, "Europe/Moscow"],
  // Турция и Ближний Восток
  ["IST", "Стамбул", "TR", 41.275, 28.752, "Europe/Istanbul"],
  ["SAW", "Стамбул (Сабиха)", "TR", 40.898, 29.309, "Europe/Istanbul"],
  ["AYT", "Анталья", "TR", 36.899, 30.8, "Europe/Istanbul"],
  ["GZP", "Газипаша", "TR", 36.299, 32.301, "Europe/Istanbul"],
  ["DLM", "Даламан", "TR", 36.713, 28.793, "Europe/Istanbul"],
  ["BJV", "Бодрум", "TR", 37.251, 27.664, "Europe/Istanbul"],
  ["ADB", "Измир", "TR", 38.292, 27.157, "Europe/Istanbul"],
  ["DXB", "Дубай", "AE", 25.253, 55.366, "Asia/Dubai"],
  ["AUH", "Абу-Даби", "AE", 24.433, 54.651, "Asia/Dubai"],
  ["SHJ", "Шарджа", "AE", 25.329, 55.517, "Asia/Dubai"],
  ["DOH", "Доха", "QA", 25.273, 51.608, "Asia/Qatar"],
  ["JED", "Джидда", "SA", 21.68, 39.157, "Asia/Riyadh"],
  ["RUH", "Эр-Рияд", "SA", 24.958, 46.699, "Asia/Riyadh"],
  ["MED", "Медина", "SA", 24.553, 39.705, "Asia/Riyadh"],
  ["TLV", "Тель-Авив", "IL", 32.011, 34.887, "Asia/Jerusalem"],
  ["CAI", "Каир", "EG", 30.122, 31.406, "Africa/Cairo"],
  ["HRG", "Хургада", "EG", 27.178, 33.799, "Africa/Cairo"],
  ["SSH", "Шарм-эль-Шейх", "EG", 27.977, 34.395, "Africa/Cairo"],
  // Азия
  ["DEL", "Дели", "IN", 28.556, 77.1, "Asia/Kolkata"],
  ["BOM", "Мумбаи", "IN", 19.089, 72.868, "Asia/Kolkata"],
  ["GOX", "Гоа", "IN", 15.744, 73.861, "Asia/Kolkata"],
  ["GOI", "Гоа", "IN", 15.381, 73.831, "Asia/Kolkata"],
  ["MLE", "Мале", "MV", 4.192, 73.529, "Indian/Maldives"],
  ["CMB", "Коломбо", "LK", 7.18, 79.884, "Asia/Colombo"],
  ["BKK", "Бангкок", "TH", 13.69, 100.75, "Asia/Bangkok"],
  ["DMK", "Бангкок (Дон Мыанг)", "TH", 13.913, 100.607, "Asia/Bangkok"],
  ["HKT", "Пхукет", "TH", 8.113, 98.317, "Asia/Bangkok"],
  ["USM", "Самуи", "TH", 9.547, 100.062, "Asia/Bangkok"],
  ["SGN", "Хошимин", "VN", 10.819, 106.652, "Asia/Ho_Chi_Minh"],
  ["HAN", "Ханой", "VN", 21.221, 105.807, "Asia/Ho_Chi_Minh"],
  ["CXR", "Нячанг", "VN", 12.227, 109.192, "Asia/Ho_Chi_Minh"],
  ["PQC", "Фукуок", "VN", 10.17, 103.993, "Asia/Ho_Chi_Minh"],
  ["DAD", "Дананг", "VN", 16.044, 108.199, "Asia/Ho_Chi_Minh"],
  ["DPS", "Бали", "ID", 8.748, 115.167, "Asia/Makassar"],
  ["KUL", "Куала-Лумпур", "MY", 2.746, 101.71, "Asia/Kuala_Lumpur"],
  ["SIN", "Сингапур", "SG", 1.359, 103.989, "Asia/Singapore"],
  ["HKG", "Гонконг", "HK", 22.308, 113.915, "Asia/Hong_Kong"],
  ["ICN", "Сеул", "KR", 37.469, 126.451, "Asia/Seoul"],
  ["NRT", "Токио", "JP", 35.765, 140.386, "Asia/Tokyo"],
  ["KIX", "Осака", "JP", 34.427, 135.244, "Asia/Tokyo"],
  // Китай (время по Пекину)
  ["PEK", "Пекин", "CN", 40.08, 116.585, "Asia/Shanghai"],
  ["PKX", "Пекин (Дасин)", "CN", 39.509, 116.411, "Asia/Shanghai"],
  ["PVG", "Шанхай", "CN", 31.144, 121.808, "Asia/Shanghai"],
  ["CAN", "Гуанчжоу", "CN", 23.392, 113.299, "Asia/Shanghai"],
  ["CTU", "Чэнду", "CN", 30.578, 103.947, "Asia/Shanghai"],
  ["CKG", "Чунцин", "CN", 29.719, 106.642, "Asia/Shanghai"],
  ["XIY", "Сиань", "CN", 34.447, 108.752, "Asia/Shanghai"],
  ["URC", "Урумчи", "CN", 43.907, 87.474, "Asia/Shanghai"],
  ["YIN", "Инин", "CN", 43.955, 81.331, "Asia/Shanghai"],
  // Европа
  ["RIX", "Рига", "LV", 56.924, 23.971, "Europe/Riga"],
  ["LHR", "Лондон", "GB", 51.47, -0.454, "Europe/London"],
  ["FRA", "Франкфурт", "DE", 50.033, 8.571, "Europe/Berlin"],
  ["MUC", "Мюнхен", "DE", 48.354, 11.786, "Europe/Berlin"],
  ["BER", "Берлин", "DE", 52.362, 13.501, "Europe/Berlin"],
  ["CDG", "Париж", "FR", 49.01, 2.548, "Europe/Paris"],
  ["AMS", "Амстердам", "NL", 52.309, 4.764, "Europe/Amsterdam"],
  ["VIE", "Вена", "AT", 48.11, 16.57, "Europe/Vienna"],
  ["WAW", "Варшава", "PL", 52.166, 20.967, "Europe/Warsaw"],
  ["PRG", "Прага", "CZ", 50.101, 14.26, "Europe/Prague"],
  ["BUD", "Будапешт", "HU", 47.437, 19.262, "Europe/Budapest"],
  ["ATH", "Афины", "GR", 37.936, 23.945, "Europe/Athens"],
  ["LCA", "Ларнака", "CY", 34.875, 33.625, "Asia/Nicosia"],
  ["BEG", "Белград", "RS", 44.818, 20.309, "Europe/Belgrade"],
  ["TIV", "Тиват", "ME", 42.405, 18.723, "Europe/Podgorica"],
  ["SKP", "Скопье", "MK", 41.961, 21.621, "Europe/Skopje"],
  ["FCO", "Рим", "IT", 41.8, 12.239, "Europe/Rome"],
  ["MXP", "Милан", "IT", 45.63, 8.723, "Europe/Rome"],
  ["BCN", "Барселона", "ES", 41.297, 2.078, "Europe/Madrid"],
  ["MAD", "Мадрид", "ES", 40.472, -3.563, "Europe/Madrid"],
  ["JFK", "Нью-Йорк", "US", 40.641, -73.778, "America/New_York"],
];

export const AIRPORTS: Record<string, Airport> = Object.fromEntries(
  RAW.map(([iata, city, country, lat, lon, tz]) => [iata, { iata, city, country, lat, lon, tz }]),
);

export const COUNTRIES: Record<string, string> = {
  KZ: "Казахстан", UZ: "Узбекистан", KG: "Кыргызстан", TJ: "Таджикистан", TM: "Туркменистан",
  GE: "Грузия", AZ: "Азербайджан", AM: "Армения", RU: "Россия", TR: "Турция", AE: "ОАЭ",
  QA: "Катар", SA: "Саудовская Аравия", IL: "Израиль", EG: "Египет", IN: "Индия",
  MV: "Мальдивы", LK: "Шри-Ланка", TH: "Таиланд", VN: "Вьетнам", ID: "Индонезия",
  MY: "Малайзия", SG: "Сингапур", HK: "Гонконг", KR: "Южная Корея", JP: "Япония",
  CN: "Китай", LV: "Латвия", GB: "Великобритания", DE: "Германия", FR: "Франция",
  NL: "Нидерланды", AT: "Австрия", PL: "Польша", CZ: "Чехия", HU: "Венгрия", GR: "Греция",
  CY: "Кипр", RS: "Сербия", ME: "Черногория", MK: "Северная Македония", IT: "Италия",
  ES: "Испания", US: "США",
};

export const DEFAULT_TZ = "Asia/Almaty";

export function airportOf(iata: string): Airport | undefined {
  return AIRPORTS[iata];
}

export function cityName(iata: string): string {
  return AIRPORTS[iata]?.city ?? iata;
}

export function distanceKm(a: string, b: string): number {
  const p = AIRPORTS[a];
  const q = AIRPORTS[b];
  if (!p || !q) return 0;
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(q.lat - p.lat);
  const dLon = rad(q.lon - p.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(p.lat)) * Math.cos(rad(q.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
