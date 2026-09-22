import { importProductImages } from "../lib/import-images";
import { prisma } from "../lib/prisma";

importProductImages({ skipRemote: process.argv.includes("--cards") })
  .then((summary) => {
    console.log("Image import finished", summary);
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());