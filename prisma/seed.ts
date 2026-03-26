import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = new PrismaClient({ adapter } as any);

async function main() {
  // Admin user
  const adminPassword = await bcrypt.hash("Admin1234", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      name: "Admin",
      password: adminPassword,
      role: "ADMIN",
    },
  });

  // Sample user
  const userPassword = await bcrypt.hash("User1234", 12);
  const user = await prisma.user.upsert({
    where: { email: "user@example.com" },
    update: {},
    create: {
      email: "user@example.com",
      name: "Usuario Demo",
      password: userPassword,
      role: "USER",
    },
  });

  // Clients
  const clientA = await prisma.client.upsert({
    where: { id: "client-a" },
    update: {},
    create: {
      id: "client-a",
      name: "Acme Corp",
      email: "contacto@acme.com",
      phone: "+52 55 1234 5678",
      company: "Acme Corporation",
    },
  });

  const clientB = await prisma.client.upsert({
    where: { id: "client-b" },
    update: {},
    create: {
      id: "client-b",
      name: "Global Industries",
      email: "info@globalind.com",
      company: "Global Industries S.A. de C.V.",
    },
  });

  // Project 1
  const project1 = await prisma.project.upsert({
    where: { id: "project-1" },
    update: {},
    create: {
      id: "project-1",
      name: "Seguro de Vida Colectivo",
      clientId: clientA.id,
      assignedToId: user.id,
      budget: 150000,
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      status: "ACTIVE",
      notes: "Proyecto prioritario — renovación anual",
    },
  });

  await prisma.stage.createMany({
    skipDuplicates: true,
    data: [
      { id: "s1-1", projectId: project1.id, name: "Initial Docs", order: 0, completed: true, completedAt: new Date(), completedById: admin.id },
      { id: "s1-2", projectId: project1.id, name: "Quote & XOL Val.", order: 1, completed: true, completedAt: new Date(), completedById: user.id },
      { id: "s1-3", projectId: project1.id, name: "Approved Sub.", order: 2, completed: false },
      { id: "s1-4", projectId: project1.id, name: "OA Sent", order: 3, completed: false },
    ],
  });

  await prisma.payment.createMany({
    skipDuplicates: true,
    data: [
      { id: "pay-1", projectId: project1.id, amount: 50000, date: new Date(), method: "Transferencia", reference: "TRF-001", createdById: admin.id },
      { id: "pay-2", projectId: project1.id, amount: 25000, date: new Date(Date.now() - 7 * 86400000), method: "Cheque", reference: "CHK-002", createdById: admin.id },
    ],
  });

  // Project 2
  const project2 = await prisma.project.upsert({
    where: { id: "project-2" },
    update: {},
    create: {
      id: "project-2",
      name: "Póliza GMM Empresarial",
      clientId: clientB.id,
      assignedToId: admin.id,
      budget: 300000,
      deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      status: "ACTIVE",
    },
  });

  await prisma.stage.createMany({
    skipDuplicates: true,
    data: [
      { id: "s2-1", projectId: project2.id, name: "Initial Docs", order: 0, completed: true, completedAt: new Date(), completedById: admin.id },
      { id: "s2-2", projectId: project2.id, name: "Cotización enviada", order: 1, completed: false },
      { id: "s2-3", projectId: project2.id, name: "Aprobación cliente", order: 2, completed: false },
    ],
  });

  // Audit entries
  await prisma.auditLog.createMany({
    skipDuplicates: true,
    data: [
      { id: "al-1", userId: admin.id, action: "CREATED", entity: "PROJECT", entityId: project1.id, projectId: project1.id, message: "Proyecto creado" },
      { id: "al-2", userId: admin.id, action: "CREATED", entity: "PROJECT", entityId: project2.id, projectId: project2.id, message: "Proyecto creado" },
      { id: "al-3", userId: admin.id, action: "PAYMENT_ADDED", entity: "PAYMENT", entityId: "pay-1", projectId: project1.id, message: "Pago de $50,000 registrado" },
    ],
  });

  console.log("✅ Seed completado");
  console.log("   Admin: admin@example.com / Admin1234");
  console.log("   User:  user@example.com  / User1234");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
