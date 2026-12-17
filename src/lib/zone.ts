export const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
export const ZONE_CITY = TIME_ZONE.split("/").pop()!.replace(/_/g, " ").toUpperCase();
