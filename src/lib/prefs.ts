import { MOBILE } from "./viewport";

export const prefs = { crt: true, large: false, hidden: false, view: (MOBILE ? "list" : "icons") as "list" | "icons" };
