const express = require('express');
const venueController = require('../../controllers/admin/venue.controller');
const venueValidation = require('../../validations/admin/venue.validations');
const routeMiddlewares = require('../routeMiddlewares');
const multer = require('multer');
const publicPath = basedir + "/public/";
const fs = require('fs');
const router = express.Router();
const path = require('path');

//Configuration for Multer
const multerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname == 'images' || file.fieldname == 'profile') {
            if (!fs.existsSync('public/profile')) {
                fs.mkdirSync('public/profile');
            }
            cb(null, "public/profile");
        }

    },
    filename: (req, file, cb) => {
        const ext = file.mimetype.split("/")[1];
        const unique = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
        cb(null, `img_${Date.now()}${unique}.${ext}`);
    },
});

const upload = multer({ storage: multerStorage });

router.post(
    '/getVenueList',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.getAllVenueByStatusSchema),
    venueController.getVenueList
);

router.post(
    '/getVenueNameList',
    routeMiddlewares.adminAuth,
    venueController.getVenueNameList
);

router.post(
    '/editReason',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.editReasonSchema),
    venueController.editReason
);

router.post(
    '/getSubVenueList',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.getSubVenueSchema),
    venueController.getSubVenueList
);

router.post(
    '/getHistory',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.getHistorySchema),
    venueController.getHistory
);
router.post(
    '/restoreVenue',
    routeMiddlewares.validateRequest(venueValidation.deleteVenueSchema),
    routeMiddlewares.adminAuth,
    venueController.restoreVenue
);

router.post(
    '/deleteVenue',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.deleteVenueSchema),
    venueController.deleteVenue
);

router.post(
    '/getVenueDetails',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.getVenueDetailsSchema),
    venueController.getVenueDetails
);

router.post(
    '/freezeVenue',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.freezeVenueSchema),
    venueController.freezeVenue
);

router.post(
    '/editVenue',
    upload.any(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.editVenueSchema),
    venueController.editVenue
);

router.post(
    '/createVenue',
    upload.any(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.createVenueSchema),
    venueController.createVenue
);
router.post(
    '/addVenueMember',
    upload.single("profile"),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.addVenueMemberSchema),
    venueController.addVenueMember
);
router.post(
    '/editVenueMember',
    upload.single("profile"),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.editVenueMemberSchema),
    venueController.editVenueMember
);

// Accept or Reject Venue
router.post(
    '/venueAcceptReject',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.venueAcceptRejectSchema),
    venueController.venueAcceptReject
);

router.post(
    '/venueIndexingList',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.venueIndexingListSchema),
    venueController.venueIndexingList
);
router.post(
    '/venueIndexingChange',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.venueIndexingChangeSchema),
    venueController.venueIndexingChange
);
router.post(
    '/orderWiseVenue',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.orderWiseVenueSchema),
    venueController.orderWiseVenue
);

router.post(
    '/blockedMemberListByVenue',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.blockedMemberListByVenueSchema),
    venueController.blockedMemberListByVenue
);

router.post(
    '/unBlockedMemberByVenue',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.unBlockedMemberByVenueSchema),
    venueController.unBlockedMemberByVenue
);

router.post('/blockedMemberByVenue',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(venueValidation.blockedMemberByVenueSchema),
    venueController.blockedMemberByVenue
);

module.exports = router;
