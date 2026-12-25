'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('booking_items', 'configuration_type', {
      type: Sequelize.ENUM('buffet', 'joglo', 'bundle', 'snack_box'),
      allowNull: false,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('booking_items', 'configuration_type', {
      type: Sequelize.ENUM('buffet', 'joglo', 'bundle'),
      allowNull: false,
    });
  },
};
