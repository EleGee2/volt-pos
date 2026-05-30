/**
 * Seed inventory levels for products at given locations.
 * Usage:
 *   ORGANIZATION_ID=<uuid> \
 *   LOCATION_IDS=loc1,loc2 \
 *   npx ts-node prisma/seed-inventory.ts
 */
import { Prisma, PrismaClient } from '@prisma/client';

const ORGANIZATION_ID =
  process.env.ORGANIZATION_ID ?? '4009d83c-656f-4504-a340-e293b9bfe7a1';

const LOCATION_IDS = (
  process.env.LOCATION_IDS ??
  '0c0b1ea3-5c01-40df-9827-f4d3fb8c4839,3c30fd7e-f611-4730-8790-393f3129e3e3'
)
  .split(',')
  .map((id) => id.trim())
  .filter(Boolean);

const SKU_PREFIX = process.env.SKU_PREFIX ?? 'SEED';
const BATCH_SIZE = 200;
const BASE_QTY = Number(process.env.BASE_QTY ?? 50);

async function main() {
  const prisma = new PrismaClient();

  const org = await prisma.organization.findUnique({
    where: { id: ORGANIZATION_ID },
    select: { id: true, name: true },
  });
  if (!org) {
    throw new Error(`Organization not found: ${ORGANIZATION_ID}`);
  }

  const locations = await prisma.location.findMany({
    where: { id: { in: LOCATION_IDS }, organizationId: ORGANIZATION_ID },
    select: { id: true, name: true },
  });

  if (locations.length !== LOCATION_IDS.length) {
    const found = new Set(locations.map((l) => l.id));
    const missing = LOCATION_IDS.filter((id) => !found.has(id));
    throw new Error(
      `Location(s) not found for org ${ORGANIZATION_ID}: ${missing.join(', ')}`,
    );
  }

  const products = await prisma.product.findMany({
    where: {
      organizationId: ORGANIZATION_ID,
      sku: { startsWith: `${SKU_PREFIX}-` },
    },
    select: { id: true, sku: true },
    orderBy: { sku: 'asc' },
  });

  if (products.length === 0) {
    throw new Error(`No products with SKU prefix ${SKU_PREFIX}- for org ${ORGANIZATION_ID}`);
  }

  console.log(
    `Seeding inventory for ${products.length} products × ${locations.length} locations ("${org.name}")…`,
  );
  locations.forEach((l) => console.log(`  - ${l.name} (${l.id})`));

  let inserted = 0;
  let skipped = 0;

  for (const [locIndex, location] of locations.entries()) {
    for (let i = 0; i < products.length; i += BATCH_SIZE) {
      const chunk = products.slice(i, i + BATCH_SIZE);
      const rows = chunk.map((product, j) => {
        const n = i + j + 1;
        const qty = BASE_QTY + ((n + locIndex * 17) % 75);
        return {
          productId: product.id,
          locationId: location.id,
          currentQuantity: new Prisma.Decimal(qty),
          reservedQuantity: new Prisma.Decimal(0),
        };
      });

      const result = await prisma.inventoryLevel.createMany({
        data: rows,
        skipDuplicates: true,
      });

      inserted += result.count;
      skipped += rows.length - result.count;
    }
  }

  const totalLevels = await prisma.inventoryLevel.count({
    where: {
      locationId: { in: LOCATION_IDS },
      product: { organizationId: ORGANIZATION_ID, sku: { startsWith: `${SKU_PREFIX}-` } },
    },
  });

  console.log(
    `Done. Created ${inserted} new level(s), skipped ${skipped} existing. ` +
      `${totalLevels} SEED inventory level(s) across these locations.`,
  );

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
