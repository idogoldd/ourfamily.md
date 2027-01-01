import { languages } from "./wording.ts";
export { languages, translate, relevant } from "./wording.ts";
import { z } from "zod";

// translations/<language>.json maps the exact original wording to its translation.

export const translation = z.strictObject({
  strings: z.record(
    z.string().min(1).max(20000),
    z.string().trim().min(1).max(20000),
  ),
});
export type Strings = Record<string, string>;
export type Translations = { [K in (typeof languages)[number]]?: Strings };
