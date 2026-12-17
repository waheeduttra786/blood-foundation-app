export const PHONE_MAX = 16;
export const NAME_MAX = 80;
export const CITY_MAX = 60;
export const AREA_MAX = 60;
export const HOSPITAL_MAX = 120;
export const NOTE_MAX = 500;
export const UNITS_MAX = 20;

// Accepts Pakistani numbers like 03001234567, +92 300 1234567, 0300-1234567
export function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^\+?\d{10,15}$/.test(cleaned);
}

export function isValidName(name: string): boolean {
  return name.trim().length >= 3 && name.trim().length <= NAME_MAX;
}

export function isNonEmpty(value: string, max: number): boolean {
  const v = value.trim();
  return v.length >= 2 && v.length <= max;
}

export function cleanPhone(phone: string): string {
  return phone.replace(/[^\d+\s-]/g, '').trim().slice(0, PHONE_MAX);
}

export function waLink(phone: string, text?: string): string {
  const digits = phone.replace(/\D/g, '').replace(/^0/, '92');
  const q = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${q}`;
}
