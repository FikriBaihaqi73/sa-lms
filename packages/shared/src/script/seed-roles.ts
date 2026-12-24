import { getPrisma } from "#infrastructure/database/client";

async function main() {
  const prisma = getPrisma();
  console.log("Seeding roles...");

  const rolesToSeed: {
    name: string;
    description: string;
    aliases?: string[];
  }[] = [
    {
      name: "superadmin",
      description: "System Owner / Super Administrator",
    },
    {
      name: "admin",
      description: "Institution Administrator",
    },
    {
      name: "guardian",
      description: "Guardian User",
    },
    {
      name: "role_teacher",
      aliases: ["teacher"],
      description: "Teacher / Instructor",
    },
    {
      name: "student",
      description: "Student User",
    },
  ];

  for (const role of rolesToSeed) {
    const roleNames = [role.name, ...(role.aliases ?? [])];
    let existingRole = null;
    for (const name of roleNames) {
      existingRole = await prisma.role.findUnique({ where: { name } });
      if (existingRole) break;
    }

    if (!existingRole) {
      await prisma.role.create({
        data: { name: role.name, description: role.description },
      });
      console.log(`Created role: ${role.name}`);
    } else if (existingRole.deletedAt) {
      await prisma.role.update({
        where: { id: existingRole.id },
        data: { deletedAt: null, description: role.description },
      });
      console.log(`Restored soft-deleted role: ${role.name}`);
    } else {
      console.log(`Role already exists: ${existingRole.name}`);
    }
  }

  console.log("Seeding finished.");
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  const prisma = getPrisma();
  await prisma.$disconnect();
  process.exit(1);
});
