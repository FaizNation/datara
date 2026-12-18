// Cek isi database dengan cepat.
//   node scripts/db-check.js            -> daftar tabel + jumlah baris (Aiven via .env.production)
//   node scripts/db-check.js menus      -> tampilkan 10 baris tabel menus
//   node scripts/db-check.js --local    -> pakai database lokal dari .env
const fs = require('fs');
const path = require('path');

const backendDir = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const useLocal = args.includes('--local');
const tableArg = args.find((a) => !a.startsWith('--'));

const envFile = useLocal
  ? path.join(backendDir, '.env')
  : path.join(backendDir, '.env.production');
if (!fs.existsSync(envFile)) {
  console.error(`File env tidak ditemukan: ${envFile}`);
  process.exit(1);
}
require('dotenv').config({ path: envFile });
if (useLocal) process.env.NODE_ENV = 'development';

const mysql = require('mysql2/promise');
const dbConfig = require('../src/config/database.js');
const envName = process.env.NODE_ENV === 'production' ? 'production' : 'development';
const cfg = dbConfig[envName];

async function main() {
  const conn = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.username,
    password: cfg.password,
    database: cfg.database,
    ssl: cfg.dialectOptions && cfg.dialectOptions.ssl,
  });

  console.log(`Terhubung ke ${cfg.host}:${cfg.port}/${cfg.database} (${envName})\n`);

  const [tableRows] = await conn.query('SHOW TABLES');
  const tables = tableRows.map((row) => Object.values(row)[0]);

  if (tableArg) {
    if (!tables.includes(tableArg)) {
      console.error(`Tabel "${tableArg}" tidak ada. Pilihan: ${tables.join(', ')}`);
      await conn.end();
      process.exit(1);
    }
    const [rows] = await conn.query(`SELECT * FROM \`${tableArg}\` LIMIT 10`);
    console.table(rows);
    await conn.end();
    return;
  }

  for (const table of tables) {
    const [[row]] = await conn.query(`SELECT COUNT(*) AS n FROM \`${table}\``);
    console.log(table.padEnd(32), row.n);
  }
  await conn.end();
}

main().catch((err) => {
  console.error('Gagal cek database:', err.message);
  process.exit(1);
});
