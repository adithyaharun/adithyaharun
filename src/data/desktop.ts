import type { GlyphName } from "../ui/PixelIcon";
import { PORTFOLIO } from "./portfolio";
import { LINKS } from "./profile";

export type IconId = "profile" | "portfolio" | "cv" | "mail" | "github" | "linkedin";

export const ICONS: { id: IconId; glyph: GlyphName; label: string; shortcut?: boolean; status: string }[] = [
  { id: "profile", glyph: "doc", label: "PROFILE.DOC", status: "PROFILE.DOC | DOCUMENT FILE | 4 KB" },
  { id: "portfolio", glyph: "folder", label: "PORTFOLIO", status: `PORTFOLIO | FILE FOLDER | ${PORTFOLIO.length} OBJECT(S)` },
  { id: "cv", glyph: "doc", label: "RESUME.PDF", shortcut: true, status: "OPEN THE RESUME" },
  { id: "mail", glyph: "mail", label: "MAIL.EXE", shortcut: true, status: `MAIL TO ${LINKS.emailAddress.toUpperCase()}` },
  { id: "github", glyph: "web", label: "GITHUB.URL", shortcut: true, status: "OPEN GITHUB.COM/ADITHYAHARUN" },
  { id: "linkedin", glyph: "web", label: "LINKEDIN.URL", shortcut: true, status: "OPEN LINKEDIN.COM/IN/ADITHYAHARUN" },
];
