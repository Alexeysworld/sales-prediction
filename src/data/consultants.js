// Default data is empty — real data is loaded via PDF upload on the "Данные" tab
// or hardcoded here. After uploading, data is persisted in localStorage.
//
// Поля консультанта:
//   meetings { "YYYY-MM": N } — все первые встречи по месяцам
//   sales    { "YYYY-MM": N } — все продажи (привязаны к месяцу встречи)
//   hotM / hotS               — горячие встречи / продажи
//   m2       { "YYYY-MM": N } — вторые встречи (всего), для CR во вторую встречу
//   hotM2                     — горячие вторые встречи
export const D = [
  { name: "Артур Саидов", team: "MS1", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
  { name: "Филипп Москалёв", team: "MS1", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
  { name: "Денис Попов", team: "MS1", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
  { name: "Софья Сычёва", team: "MS1", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
  { name: "Валерия Паис", team: "MS2", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
  { name: "Вероника Гужова", team: "MS2", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
  { name: "Анастасия Антонова", team: "MS2", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
  { name: "Виктория Пантелеева", team: "MS2", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
  { name: "Артём Колдунов", team: "MS3", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
  { name: "Евгений Тагиров", team: "MS3", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
  { name: "Вадим Жигалёв", team: "MS3", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
  { name: "Василий Ковалёв", team: "MS3", meetings: {}, sales: {}, hotM: {}, hotS: {}, m2: {}, hotM2: {} },
];
