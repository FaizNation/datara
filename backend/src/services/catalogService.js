const {
  EventType,
  Service,
  ServicePrice,
  MenuCategory,
  Menu,
  BundlePackage,
  BundleItem,
} = require('../models');
const { paginateModel } = require('../utils/pagination');

async function getActiveEventTypes(query = {}) {
  return paginateModel(
    EventType,
    {
      where: { is_active: true },
      order: [['id', 'ASC']],
    },
    query
  );
}

async function getActiveServices(query = {}) {
  return paginateModel(
    Service,
    {
      where: { is_active: true },
      include: [
        {
          model: ServicePrice,
          as: 'prices',
          where: { is_active: true },
          required: false,
        },
      ],
      order: [['id', 'ASC']],
    },
    query
  );
}

async function getActiveMenus(query = {}) {
  const { service_code, category_slug } = query;

  const serviceWhere = { is_active: true };
  if (service_code) {
    serviceWhere.code = service_code;
  }

  const categoryWhere = { is_active: true };
  if (category_slug) {
    categoryWhere.slug = category_slug;
  }

  return paginateModel(
    Menu,
    {
      where: { is_active: true },
      include: [
        {
          model: Service,
          as: 'service',
          where: serviceWhere,
          attributes: ['id', 'code', 'name', 'service_type'],
        },
        {
          model: MenuCategory,
          as: 'category',
          where: categoryWhere,
          attributes: ['id', 'name', 'slug'],
        },
        {
          model: ServicePrice,
          as: 'service_price',
          required: false,
          attributes: ['id', 'price_per_portion', 'label'],
        },
      ],
      order: [
        ['service_id', 'ASC'],
        ['price_per_portion', 'ASC'],
        ['id', 'ASC'],
      ],
    },
    query
  );
}

async function getActiveBundles(query = {}) {
  return paginateModel(
    BundlePackage,
    {
      where: { is_active: true },
      include: [
        {
          model: BundleItem,
          as: 'items',
          required: false,
        },
      ],
      order: [['price', 'ASC']],
    },
    query
  );
}

module.exports = {
  getActiveEventTypes,
  getActiveServices,
  getActiveMenus,
  getActiveBundles,
};
