'use strict';

// Katalog 2027 memakai tabel packages; kolom gambar hanya ditambahkan di sana.
module.exports = {
  async up(queryInterface, Sequelize) {
    const packages = await queryInterface.describeTable('packages');
    if (!packages.image_url) {
      await queryInterface.addColumn('packages', 'image_url', {
        type: Sequelize.TEXT('long'),
        allowNull: true,
      });
    }

    // Bersihkan kolom yang dulu salah ditambahkan ke katalog lama (bundle_packages).
    const bundles = await queryInterface.describeTable('bundle_packages');
    if (bundles.image_url) {
      await queryInterface.removeColumn('bundle_packages', 'image_url');
    }
  },

  async down(queryInterface) {
    const packages = await queryInterface.describeTable('packages');
    if (packages.image_url) {
      await queryInterface.removeColumn('packages', 'image_url');
    }
  },
};
