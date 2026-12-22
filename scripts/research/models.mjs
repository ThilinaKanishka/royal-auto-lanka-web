/** Research helper: every brand's Carsensor model list, for build-carsensor.mjs and commons-photos.mjs. */
import { MODELS as TOYOTA } from "./toyota-models.mjs";
import { MODELS as NISSAN } from "./nissan-models.mjs";
import { MODELS as HONDA } from "./honda-models.mjs";

export const MODELS = [...TOYOTA, ...NISSAN, ...HONDA];
