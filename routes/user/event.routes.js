const eventCtrl = require('../../controllers/user/event.controller');
const config = require('../../config/common.config');
const express = require('express');
const ResponseFormatter = require('../../utils/response-formatter');
const formatter = new ResponseFormatter();
const venueValidation = require('../../validations/user/eventValidation');
const routeMiddlewares = require('../routeMiddlewares');
const multer = require('multer');
const fs = require('fs');
const publicPath = basedir + "/public/";
const { checkVersion } = require('../routeMiddlewares');

//Configuration for Multer
const multerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname == 'event_image') {
            if (!fs.existsSync('public/eventImage')) {
                fs.mkdirSync('public/eventImage');
            }
            cb(null, "public/eventImage");
        }

    },
    filename: (req, file, cb) => {
        const ext = file.mimetype.split("/")[1];
        const unique = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
        cb(null, `img_${Date.now()}${unique}.${ext}`);
    },
});

const upload = multer({ storage: multerStorage });


const router = express.Router();

router.use(checkVersion);

router.post(
    "/eventOfferList",
    upload.none(),
    routeMiddlewares.authorize,
    eventCtrl.eventOfferList
);
router.post(
    "/createEvent",
    upload.any(),
    routeMiddlewares.validateRequest(venueValidation.createEventSchema),
    routeMiddlewares.authorize,
    eventCtrl.createEvent
);
router.post(
    "/editEvent",
    upload.any(),
    routeMiddlewares.validateRequest(venueValidation.editEventSchema),
    routeMiddlewares.authorize,
    eventCtrl.editEvent
);
router.post(
    "/eventDetails",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.eventDetailsSchema),
    routeMiddlewares.authorize,
    eventCtrl.eventDetails
);
router.post(
    "/upcomingEvent",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.upcomingEventSchema),
    routeMiddlewares.authorize,
    eventCtrl.upcomingEvent
);
router.post(
    "/saveDraftEventList",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.saveDraftEventListSchema),
    routeMiddlewares.authorize,
    eventCtrl.saveDraftEventList
);
router.post(
    "/dateWiseUpcomingEvent",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.dateWiseUpcomingEventSchema),
    routeMiddlewares.authorize,
    eventCtrl.dateWiseUpcomingEvent
);
router.post(
    "/closeEvent",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.closeEventSchema),
    routeMiddlewares.authorize,
    eventCtrl.closeEvent
);

router.post(
    "/duplicateEvent",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.duplicateEventSchema),
    routeMiddlewares.authorize,
    eventCtrl.duplicateEvent
);

router.post(
    "/getEventList",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.getEventListSchema),
    routeMiddlewares.authorize,
    eventCtrl.getEventList
);

router.post(
    "/getInvitedMember",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.getInvitedMemberSchema),
    routeMiddlewares.authorize,
    eventCtrl.getInvitedMember
);

router.post(
    "/pendingInvitationList",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.pendingInvitationListSchema),
    routeMiddlewares.authorize,
    eventCtrl.pendingInvitationList
)

module.exports = router