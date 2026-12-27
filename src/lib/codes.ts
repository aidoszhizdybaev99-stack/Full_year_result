export type CodeGroup = "off" | "standby" | "leave" | "sick" | "training" | "office" | "other";

export interface CodeInfo {
  ru: string;
  group: CodeGroup;
}

/** Расшифровка кодов графика (по легенде отчётов Air Astana / FlyArystan). */
export const CODE_INFO: Record<string, CodeInfo> = {
  OFF: { ru: "Выходной", group: "off" },
  ROFF: { ru: "Запрошенный выходной", group: "off" },
  BOFF: { ru: "Выходной в день рождения", group: "off" },
  MOFF: { ru: "Обязательный выходной", group: "off" },
  ASD: { ru: "Резерв (день)", group: "standby" },
  ASN: { ru: "Резерв (ночь)", group: "standby" },
  AVLB: { ru: "На связи (Available)", group: "standby" },
  CTSD: { ru: "Резерв на случай ЧС (день)", group: "standby" },
  CTSN: { ru: "Резерв на случай ЧС (ночь)", group: "standby" },
  HOMX: { ru: "Домашний резерв", group: "standby" },
  VAC: { ru: "Отпуск", group: "leave" },
  CVAC: { ru: "Отпуск", group: "leave" },
  UUPL: { ru: "Отпуск за свой счёт", group: "leave" },
  SICK: { ru: "Больничный", group: "sick" },
  HYGT: { ru: "Гигиена (обучение)", group: "training" },
  MED1: { ru: "Медкомиссия", group: "training" },
  SEPA: { ru: "Аварийно-спасательная подготовка", group: "training" },
  T320: { ru: "Обучение на A320", group: "training" },
  CRM: { ru: "CRM", group: "training" },
  ACRM: { ru: "Доп. CRM", group: "training" },
  ASEC: { ru: "Авиационная безопасность", group: "training" },
  ASE1: { ru: "Авиабезопасность, день 1", group: "training" },
  ASM1: { ru: "Авиабезопасность, модуль 1", group: "training" },
  DGRC: { ru: "Опасные грузы", group: "training" },
  FACC: { ru: "Первая помощь", group: "training" },
  IPST: { ru: "Вводное обучение", group: "training" },
  LHS: { ru: "Охрана труда", group: "training" },
  GT: { ru: "Наземное обучение", group: "training" },
  OFG: { ru: "Офис на земле", group: "office" },
  PROJ: { ru: "Проектная работа в офисе", group: "office" },
  MEET: { ru: "Собрание", group: "office" },
  RECR: { ru: "Отбор кандидатов", group: "office" },
};

export const GROUP_RU: Record<CodeGroup, string> = {
  off: "Выходные",
  standby: "Резерв",
  leave: "Отпуск",
  sick: "Больничный",
  training: "Обучение",
  office: "Офис и проекты",
  other: "Прочее",
};

export function codeInfo(code: string, legend?: Record<string, string>): CodeInfo {
  return CODE_INFO[code] ?? { ru: legend?.[code] ?? code, group: "other" };
}

/** Токены, похожие на коды, но не являющиеся ими. */
export const IGNORED_TOKENS = new Set(["NR"]);
