'use strict';

const INDEXES = [
  { table: 'bookings', name: 'idx_bookings_status_created_at', columns: ['status', 'created_at'] },
  { table: 'bookings', name: 'idx_bookings_user_created_at', columns: ['user_id', 'created_at'] },
  {
    table: 'booking_payments',
    name: 'idx_booking_payments_status_created_at',
    columns: ['verification_status', 'created_at'],
  },
];

async function existingIndexNames(queryInterface, table) {
  const indexes = await queryInterface.showIndex(table);
  return new Set(indexes.map((index) => index.name));
}

module.exports = {
  async up(queryInterface) {
    const namesByTable = {};
    for (const index of INDEXES) {
      if (!namesByTable[index.table]) {
        namesByTable[index.table] = await existingIndexNames(queryInterface, index.table);
      }
      if (!namesByTable[index.table].has(index.name)) {
        await queryInterface.addIndex(index.table, index.columns, { name: index.name });
        namesByTable[index.table].add(index.name);
      }
    }
  },

  async down(queryInterface) {
    const namesByTable = {};
    for (const index of INDEXES) {
      if (!namesByTable[index.table]) {
        namesByTable[index.table] = await existingIndexNames(queryInterface, index.table);
      }
      if (namesByTable[index.table].has(index.name)) {
        await queryInterface.removeIndex(index.table, index.name);
        namesByTable[index.table].delete(index.name);
      }
    }
  },
};
