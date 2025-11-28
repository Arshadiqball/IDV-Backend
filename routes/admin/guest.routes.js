const express = require('express');
const router = express.Router();
const guestController = require('../../controllers/admin/guest.controller');
const guestValidation = require('../../validations/admin/guest.validation');
const routeMiddlewares = require('../routeMiddlewares');

router.post(
    '/getAllEvents',
    routeMiddlewares.validateRequest(guestValidation.getEventListSchema),
    routeMiddlewares.adminAuth,
    guestController.getAllEvents
);

router.post(
    '/getGuestList',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(guestValidation.getGuestListSchema),
    guestController.getGuestList
);
router.post(
    '/messageAllGuest',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(guestValidation.messageAllGuestSchema),
    guestController.messageAllGuest
);

router.post(
    '/approveGuestList',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(guestValidation.approveGuestListSchema),
    guestController.approveGuestList
);

router.post(
    '/GuestStatusUpdate',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(guestValidation.GuestStatusUpdateSchema),
    guestController.GuestStatusUpdate
);

module.exports = router;
