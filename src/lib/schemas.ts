import { z } from "zod";

const requiredCode = z
  .string()
  .trim()
  .min(2, "Code must be at least 2 characters")
  .max(30, "Code must be at most 30 characters");

const requiredName = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(120, "Name must be at most 120 characters");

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
  .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a valid hex #RRGGBB")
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
  color: hexColor,
  description: optionalText,
});

export const factionSchema = z.object({
  code: requiredCode,
  name: requiredName,
  description: optionalText,
  primary_color: hexColor,
  secondary_color: hexColor,
  tertiary_color: hexColor,
});

export const factionGroupSchema = z.object({
  code: requiredCode,
  name: requiredName,
  faction_code: optionalCode,
  description: optionalText,
  primary_color: hexColor,
  secondary_color: hexColor,
  tertiary_color: hexColor,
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

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
