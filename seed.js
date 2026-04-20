const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.upsert({
    where: { username: 'Admin.Ha' },
    update: {},
    create: {
      username: 'Admin.Ha',
      password: 'Admin123',
      fullName: 'Administrador Global',
      company: 'HelpWork Corp',
      position: 'Gerente General',
      department: 'Global',
      role: 'ADMINISTRADOR',
    },
  });

  const agent1 = await prisma.user.upsert({
    where: { username: 'Pedro.Soporte' },
    update: {},
    create: {
      username: 'Pedro.Soporte',
      password: 'password123',
      fullName: 'Pedro Gomez',
      company: 'HelpWork Corp',
      position: 'Técnico IT',
      department: 'Soporte IT interno',
      role: 'AGENTE',
    },
  });
  
  const agent2 = await prisma.user.upsert({
    where: { username: 'Luis.Dev' },
    update: {},
    create: {
      username: 'Luis.Dev',
      password: 'password123',
      fullName: 'Luis Martinez',
      company: 'HelpWork Corp',
      position: 'Desarrollador Backend',
      department: 'Desarrollo',
      role: 'AGENTE',
    },
  });

  const cliente = await prisma.user.upsert({
    where: { username: 'Maria.Cliente' },
    update: {},
    create: {
      username: 'Maria.Cliente',
      password: 'password123',
      fullName: 'Maria Perez',
      company: 'Acme SA',
      position: 'Analista de Negocios',
      department: 'Ventas',
      role: 'CLIENTE',
    },
  });

  console.log('Seeded users successful!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
