import { PrismaService } from '../../prisma/prisma.service';

export async function resolveRoleForLocation(
  prisma: PrismaService,
  userId: string,
  locationId: string | null,
): Promise<string | null> {
  if (locationId) {
    const specific = await prisma.userLocationRole.findUnique({
      where: { userId_locationId: { userId, locationId } },
      include: { role: true },
    });
    if (specific) return specific.role.name;
  }

  const orgWide = await prisma.userLocationRole.findFirst({
    where: { userId, locationId: null },
    include: { role: true },
  });
  return orgWide?.role.name ?? null;
}
