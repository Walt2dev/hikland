// Regenera player/content/vehicles.json desde el catálogo maestro (vehicleCatalog.js).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { OFFICIAL_VEHICLES } from '../engine/vehicleCatalog.js';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'content', 'vehicles.json');
writeFileSync(out, JSON.stringify(OFFICIAL_VEHICLES, null, 2) + '\n', 'utf8');
console.log(`vehicles.json sincronizado: ${OFFICIAL_VEHICLES.length} vehículos`);
