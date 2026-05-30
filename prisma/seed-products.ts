/**
 * One-off / repeatable seed: inserts demo products for an organization.
 * Usage: ORGANIZATION_ID=<uuid> COUNT=1000 npx ts-node prisma/seed-products.ts
 */
import { PrismaClient, UnitOfMeasure } from '@prisma/client';

const ORGANIZATION_ID =
  process.env.ORGANIZATION_ID ?? '4009d83c-656f-4504-a340-e293b9bfe7a1';
const COUNT = Math.min(Number(process.env.COUNT ?? 1000), 10_000);
const BATCH_SIZE = 100;
const SKU_PREFIX = process.env.SKU_PREFIX ?? 'SEED';

const UOM_VALUES = Object.values(UnitOfMeasure);

async function main() {
  const prisma = new PrismaClient();

  const org = await prisma.organization.findUnique({
    where: { id: ORGANIZATION_ID },
    select: { id: true, name: true, subscriptionPlan: true },
  });

  if (!org) {
    throw new Error(`Organization not found: ${ORGANIZATION_ID}`);
  }

  const existing = await prisma.product.count({
    where: {
      organizationId: ORGANIZATION_ID,
      sku: { startsWith: `${SKU_PREFIX}-` },
    },
  });

  if (existing >= COUNT) {
    console.log(
      `Already have ${existing} products with SKU prefix ${SKU_PREFIX}-; nothing to do.`,
    );
    await prisma.$disconnect();
    return;
  }

  const toCreate = COUNT - existing;
  const startIndex = existing + 1;

  console.log(
    `Seeding ${toCreate} products for "${org.name}" (${org.subscriptionPlan})…`,
  );

  let inserted = 0;

  for (let batchStart = startIndex; batchStart < startIndex + toCreate; batchStart += BATCH_SIZE) {
    const batchEnd = Math.min(batchStart + BATCH_SIZE, startIndex + toCreate);
    const rows = [];

    for (let i = batchStart; i < batchEnd; i++) {
      const sku = `${SKU_PREFIX}-${String(i).padStart(4, '0')}`;
      const uom = UOM_VALUES[i % UOM_VALUES.length];
      const cost = Number((5 + (i % 50) * 0.5).toFixed(2));
      const price = Number((cost * 1.35).toFixed(2));

      rows.push({
        organizationId: ORGANIZATION_ID,
        sku,
        name: `Demo Product ${i}`,
        unitOfMeasure: uom,
        costPrice: cost,
        sellingPrice: price,
        taxRate: -1,
        barcode: `BAR${String(i).padStart(8, '0')}`,
        description: `Seeded catalog item #${i}`,
        isActive: true,
      });
    }

    const result = await prisma.product.createMany({
      data: rows,
      skipDuplicates: true,
    });

    inserted += result.count;
    console.log(`  batch ${batchStart}–${batchEnd - 1}: +${result.count}`);
  }

  const total = await prisma.product.count({
    where: { organizationId: ORGANIZATION_ID },
  });

  console.log(`Done. Inserted ${inserted} new rows (${total} products total for org).`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
