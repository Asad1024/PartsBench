/**
 * Regenerate product placeholder cards / optional remote images into data/catalog.json.
 * Usage: npx tsx scripts/import-images.ts [--cards]
 */
import { importProductImages } from "../lib/import-images";

const cardsOnly = process.argv.includes("--cards");

importProductImages({ skipRemote: cardsOnly })
  .then((summary) => {
    console.log(summary);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
