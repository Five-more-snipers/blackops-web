import { z } from "zod";

const requiredCode = z
  .string()
  .trim()
  .min(2, "Kode minimal 2 karakter")
  .max(30, "Kode maksimal 30 karakter");

const requiredName = z
  .string()
  .trim()
  .min(1, "Nama wajib diisi")
  .max(120, "Nama maksimal 120 karakter");

const optionalCode = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

const optionalText = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

const hexColor = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna harus hex #RRGGBB")
  .transform((v) => v.toUpperCase());

export const personnelSchema = z.object({
  code: requiredCode,
  full_name: requiredName,
  nickname: optionalText,
  country_code: optionalCode,
  faction_code: optionalCode,
  group_code: optionalCode,
  sub_group_code: optionalCode,
  rank_code: optionalCode,
  class_code: optionalCode,
  weapon_1_code: optionalCode,
  weapon_2_code: optionalCode,
  gadget_1_code: optionalCode,
  gadget_2_code: optionalCode,
  description: optionalText,
});

export const weaponSchema = z.object({
  code: requiredCode,
  name: requiredName,
  manufacturer_code: optionalCode,
  description: optionalText,
});

export const gadgetSchema = z.object({
  code: requiredCode,
  name: requiredName,
  manufacturer_code: optionalCode,
  class_code: optionalCode,
  description: optionalText,
});

export const countrySchema = z.object({
  code: requiredCode,
  name: requiredName,
  description: optionalText,
});

export const classTypeSchema = z.object({
  code: requiredCode,
  name: requiredName,
  description: optionalText,
});

export const factionSchema = z.object({
  code: requiredCode,
  name: requiredName,
  description: optionalText,
});

export const factionGroupSchema = z.object({
  code: requiredCode,
  name: requiredName,
  faction_code: optionalCode,
  description: optionalText,
});

export const subGroupSchema = z.object({
  code: requiredCode,
  name: requiredName,
  group_code: optionalCode,
  description: optionalText,
  primary_color: hexColor,
  secondary_color: hexColor,
});

export const rankLevelSchema = z.object({
  code: requiredCode,
  name: requiredName,
  faction_code: optionalCode,
  description: optionalText,
});

export const manufacturerSchema = z.object({
  code: requiredCode,
  name: requiredName,
  country_code: optionalCode,
  description: optionalText,
});
