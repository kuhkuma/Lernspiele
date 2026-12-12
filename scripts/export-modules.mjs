// Exportiert die eingebauten Module als importierbare JSON-Dateien nach public/modules/.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
mkdirSync(new URL("../public/modules/", import.meta.url), { recursive: true });
const math = read("../src/modules/demo-math/module.json");
writeFileSync(new URL("../public/modules/einmaleins-schatz.json", import.meta.url), JSON.stringify(math, null, 1));
const germany = { ...read("../src/modules/germany/content.json"), maps: read("../src/modules/germany/maps.json").maps };
writeFileSync(new URL("../public/modules/deutschland.json", import.meta.url), JSON.stringify(germany));
console.log("Module exportiert: public/modules/einmaleins-schatz.json, public/modules/deutschland.json");
