/** IDs der eingebauten Illustrationen. Module dürfen nur diese verwenden (keine externen Bilder). */
export const ILLUSTRATION_IDS = [
  "train", "mountain", "castle", "palace", "harbor", "lighthouse", "gate", "cathedral", "windmill", "bicycle",
  "car", "grapes", "bear", "horse", "book", "skyscraper", "lake", "island", "cliffs", "nutcracker",
  "sky-disc", "tower", "cheese", "chocolate", "bricks", "crown", "violin", "bridge", "dumpling", "town-musicians",
  "letter", "parcel", "compass", "treasure", "coin", "gem", "key", "star", "river", "alps",
  "sea", "map", "tulip", "clock", "flag", "puzzle", "magnifier", "detective", "lab", "certificate", "calculator",
] as const;

export type IllustrationId = (typeof ILLUSTRATION_IDS)[number];
export const ILLUSTRATION_SET: ReadonlySet<string> = new Set(ILLUSTRATION_IDS);
