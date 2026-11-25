import { PrismaClient } from '../generated/central';

const p = new PrismaClient();

async function main() {
  const rows = await p.$queryRaw<
    Array<{
      slug: string;
      db_host: string;
      db_name: string;
      db_user: string;
      pwd_len: number;
      head: string | null;
    }>
  >`SELECT slug, db_host, db_name, db_user,
           LENGTH(db_password) AS pwd_len,
           LEFT(db_password, 8) AS head
    FROM schools
    ORDER BY slug`;

  console.table(rows);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => p.$disconnect());