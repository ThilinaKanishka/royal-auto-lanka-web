/** The intent classifier trained from the starting examples, as the server trains it from the examples table. */
import { catalogFromFiles } from "./catalog-from-files";
import { buildIntentModel } from "../../lib/assistant/parser";
import { SEED_EXAMPLES } from "../../lib/assistant/training/examples";

export const catalog = catalogFromFiles();
/** ASSISTANT_RULES_ONLY=1 runs the tests without the classifier (to compare). */
export const classifier = process.env.ASSISTANT_RULES_ONLY ? null : buildIntentModel(catalog, SEED_EXAMPLES);
