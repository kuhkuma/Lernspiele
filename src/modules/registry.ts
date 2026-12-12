/**
 * Eingebaute Lernmodule.
 * - BUILTIN: fest eingebaut (Deutschlandreise).
 * - SAMPLES: Beispielmodule, die beim ersten Start über die normale Import-Pipeline
 *   (Validierung → Freigabe) installiert werden – genau wie importierte Module.
 */
import { LearningModuleSchema, type LearningModule } from "../schemas/module";
import germanyContent from "./germany/content.json";
import germanyMaps from "./germany/maps.json";
import mathModule from "./demo-math/module.json";

export const BUILTIN_RAW: unknown[] = [{ ...germanyContent, maps: germanyMaps.maps }];
export const SAMPLE_RAW: unknown[] = [mathModule];

export const BUILTIN_MODULES: LearningModule[] = BUILTIN_RAW.map((raw) => LearningModuleSchema.parse(raw));
export const BUILTIN_IDS = new Set(BUILTIN_MODULES.map((m) => m.id));
