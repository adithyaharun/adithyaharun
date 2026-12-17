import { HOLIDAY } from "../../lib/holiday";
import type { Layout } from "../layout";
import { Christmas } from "./Christmas";
import { Easter } from "./Easter";
import { Halloween } from "./Halloween";
import { Lunar } from "./Lunar";
import { NewYear } from "./NewYear";
import { Ramadan } from "./Ramadan";

const THEMES = { christmas: Christmas, newyear: NewYear, halloween: Halloween, easter: Easter, lunar: Lunar, ramadan: Ramadan };

export function Holiday({ layout }: { layout: Layout }) {
  const Theme = HOLIDAY && THEMES[HOLIDAY];
  return Theme ? <Theme layout={layout} /> : null;
}
