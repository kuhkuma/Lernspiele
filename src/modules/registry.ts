/** Eingebaute Lernmodule. Weitere Module kommen über den Import im Lernstudio hinzu. */
import { LearningModuleSchema, type LearningModule } from "../schemas/module";
import germanyContent from "./germany/content.json";
import germanyMaps from "./germany/maps.json";
import mathModule from "./demo-math/module.json";

export const BUILTIN_RAW: unknown[] = [{ ...germanyContent, maps: germanyMaps.maps }, mathModule];

export const BUILTIN_MODULES: LearningModule[] = BUILTIN_RAW.map((raw) => LearningModuleSchema.parse(raw));

export const BUILTIN_IDS = new Set(BUILTIN_MODULES.map((m) => m.id));
