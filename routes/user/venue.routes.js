const venueCtrl = require('../../controllers/user/venue.controller');
const config = require('../../config/common.config');
const express = require('express');
const venueValidation = require('../../validations/user/venueValidation');
const routeMiddlewares = require('../routeMiddlewares');
const multer = require('multer');
const fs = require('fs');
const publicPath = basedir + "/public/";
const { checkVersion } = require('../routeMiddlewares');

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


const router = express.Router();
router.use(checkVersion);

router.post(
    "/venueDetails",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.venueDetailsSchema),
    routeMiddlewares.authorize,
    venueCtrl.venueDetails
);
router.post(
    "/accessToApproveMember",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.accessToApproveMemberSchema),
    routeMiddlewares.authorize,
    venueCtrl.accessToApproveMember
);
router.post(
    "/approvalList",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.approvalListSchema),
    routeMiddlewares.authorize,
    venueCtrl.approvalList
);
router.post(
    "/acceptGuest",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.acceptGuestSchema),
    routeMiddlewares.authorize,
    venueCtrl.acceptGuest
);
router.post(
    "/acceptGuestList",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.acceptGuestListSchema),
    routeMiddlewares.authorize,
    venueCtrl.acceptGuestList
);
router.post(
    "/attendSingleMember",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.attendSingleMemberSchema),
    routeMiddlewares.authorize,
    venueCtrl.attendSingleMember
);
router.post(
    "/attendMember",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.attendMemberSchema),
    routeMiddlewares.authorize,
    venueCtrl.attendMember
);
router.post(
    "/GuestData",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.GuestDataSchema),
    routeMiddlewares.authorize,
    venueCtrl.GuestData
);
router.post(
    "/attendMemberInEvent",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.attendMemberInEventSchema),
    routeMiddlewares.authorize,
    venueCtrl.attendMemberInEvent
);
router.post(
    "/venueList",
    upload.none(),
    routeMiddlewares.validateRequest(venueValidation.venueListSchema),
    routeMiddlewares.authorize,
    venueCtrl.venueList
);

module.exports = router