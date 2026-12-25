'use strict';

// Bukti pembayaran dikirim sebagai data URL (base64), jadi butuh TEXT panjang.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('booking_payments', 'proof_url', {
      type: Sequelize.TEXT('long'),
      allowNull: false,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('booking_payments', 'proof_url', {
      type: Sequelize.STRING(500),
      allowNull: false,
    });
  },
};
