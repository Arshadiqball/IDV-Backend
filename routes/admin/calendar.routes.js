const express = require("express");
const router = express.Router();
const calendarCtrl = require("../../controllers/admin/calendar.controller");
const calendarValidation = require("../../validations/admin/calendar.validation");
const routeMiddlewares = require('../routeMiddlewares');



router.post(
    "/getAllEventByDate",
    routeMiddlewares.adminAuth, 
    routeMiddlewares.validateRequest(calendarValidation.getAllEventByDate),
    calendarCtrl.getAllEventByDate
);

module.exports = router;
