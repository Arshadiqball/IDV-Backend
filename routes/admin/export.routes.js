const exportCtrl = require('../../controllers/admin/export.controller');
const config = require('../../config/common.config');
const express = require('express');
const multer = require('multer');
const ResponseFormatter = require('../../utils/response-formatter')
const exportValidation = require('../../validations/admin/export.validation');
const routeMiddlewares = require('../routeMiddlewares');

const router = express.Router();

const multerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname == 'document') {
            if (!fs.existsSync('public/document')) {
                fs.mkdirSync('public/document');
            }

            cb(null, "public/document");
        }
    },
    filename: (req, file, cb) => {
        const ext = file.mimetype.split("/")[1];
        const randomNum = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
        cb(null, `img_${Date.now()}${randomNum}.${ext}`);
    },
});

const upload = multer({ storage: multerStorage });
router.use(routeMiddlewares.adminAuth);
router.use(upload.none());

router.post("/getExportVenueList", routeMiddlewares.validateRequest(exportValidation.getAllVenueByStatusSchema), exportCtrl.getExportVenueList);
router.post("/getVenueHistory", routeMiddlewares.validateRequest(exportValidation.getVenueHistorySchema), exportCtrl.getVenueHistory);

router.post("/getMemberList", routeMiddlewares.validateRequest(exportValidation.getAllMemberSchema), exportCtrl.getMemberList);
router.post("/geMembertHistory",  exportCtrl.geMembertHistory);

router.post(
    '/getAllEvents',
    routeMiddlewares.validateRequest(exportValidation.getEventListSchema),
    routeMiddlewares.adminAuth,
    exportCtrl.getAllEvents
);

router.post(
    '/getGuestList',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(exportValidation.getGuestListSchema),
    exportCtrl.getGuestList
);


module.exports = router