/**
 * Abstraktion für eine spätere direkte KI-Anbindung (Modus B). In Version 1 gibt es bewusst
 * KEINEN aktiven Anbieter: Die App ruft zur Laufzeit keine KI auf und enthält keine API-Schlüssel.
 *
 * Eine echte Anbindung muss über einen eigenen Server (z. B. Cloudflare Worker mit Secret) laufen,
 * der den Schlüssel serverseitig hält, Kosten begrenzt und nur für Erwachsene erreichbar ist.
 * Siehe docs/AI_MODULE_GENERATION.md.
 */
export interface ModuleGenerationRequest {
  prompt: string;
}

export interface ModuleGenerationResult {
  /** Rohtext der Antwort – wird anschließend wie ein manueller Import validiert. */
  text: string;
}

export interface AiProvider {
  readonly id: string;
  readonly label: string;
  /** false, solange kein serverseitiger Endpunkt eingerichtet ist */
  isConfigured(): boolean;
  generateModule(req: ModuleGenerationRequest): Promise<ModuleGenerationResult>;
}

/** Platzhalter-Anbieter: meldet ehrlich, dass nichts eingerichtet ist. */
export const noProvider: AiProvider = {
  id: "none",
  label: "Keine KI-Anbindung",
  isConfigured: () => false,
  generateModule: () => Promise.reject(new Error("In dieser Version ist keine direkte KI-Anbindung eingerichtet. Bitte Modus A (Prompt kopieren, Ergebnis importieren) verwenden.")),
};

export function activeProvider(): AiProvider {
  return noProvider;
}
