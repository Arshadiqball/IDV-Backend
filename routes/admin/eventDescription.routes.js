const express = require('express');
const routeMiddlewares = require('../routeMiddlewares');
const eventDescriptionCtrl = require("../../controllers/admin/eventDescription.controller");
const router = express.Router();
const eventDescriptionVallidation = require("../../validations/admin/eventDescription.validation")

router.post('/addEventDescription',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(eventDescriptionVallidation.addEventDescriptionSchema),
    eventDescriptionCtrl.addEventDescription
);

router.post("/getEventDescriptionList",
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(eventDescriptionVallidation.getEventDescriptionListSchema),
    eventDescriptionCtrl.getEventDescriptionList
)

router.post("/updateEventDescription",
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(eventDescriptionVallidation.updateEventDescriptionSchema),
    eventDescriptionCtrl.updateEventDescription
)

router.post("/deleteEventDescription",
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(eventDescriptionVallidation.deleteEventDescriptionSchema),
    eventDescriptionCtrl.deleteEventDescription
)

module.exports = router