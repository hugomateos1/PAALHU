// Gives the one database connection to every model.
// Controllers import from here:  import { dishesModel } from '../models/index.js';
import db from '../db/connection.js';
import { createCategoriesModel } from './categoriesModel.js';
import { createDishesModel } from './dishesModel.js';
import { createDrinksModel } from './drinksModel.js';
import { createSetMenusModel } from './setMenusModel.js';
import { createTablesModel } from './tablesModel.js';
import { createCustomersModel } from './customersModel.js';
import { createReservationsModel } from './reservationsModel.js';
import { createOrdersModel } from './ordersModel.js';
import { createOrderItemsModel } from './orderItemsModel.js';
import { createReviewsModel } from './reviewsModel.js';
import { createUsersModel } from './usersModel.js';

export const categoriesModel = createCategoriesModel(db);
export const dishesModel = createDishesModel(db);
export const drinksModel = createDrinksModel(db);
export const setMenusModel = createSetMenusModel(db);
export const tablesModel = createTablesModel(db);
export const customersModel = createCustomersModel(db);
export const reservationsModel = createReservationsModel(db);
export const ordersModel = createOrdersModel(db);
export const orderItemsModel = createOrderItemsModel(db);
export const reviewsModel = createReviewsModel(db);
export const usersModel = createUsersModel(db);
