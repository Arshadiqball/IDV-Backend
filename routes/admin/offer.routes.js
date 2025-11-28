const offerController = require('../../controllers/admin/offer.controller');
const express = require('express');
const routeMiddlewares = require('../routeMiddlewares');
const offerValidation = require('../../validations/admin/offer.validation');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');

const multerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname == 'image') {
            if (!fs.existsSync('public/offer_image')) {
                fs.mkdirSync('public/offer_image');
            }
            cb(null, "public/offer_image");
        }

    },
    filename: (req, file, cb) => {
        const ext = file.mimetype.split("/")[1];
        const unique = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
        cb(null, `img_${Date.now()}${unique}.${ext}`);
    },
});
let upload = multer({ storage: multerStorage });

router.post(
    '/createOffer',
    upload.single("image"),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(offerValidation.createOffer),
    offerController.createOffer
);

router.post(
    '/updateOffer',
    upload.single("image"),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(offerValidation.updateOffer),
    offerController.updateOffer
);

router.post(
    '/deleteOffer',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(offerValidation.deleteOffer),
    offerController.deleteOffer
);

router.post(
    '/getAllOffer',
    routeMiddlewares.adminAuth,
    offerController.getAllOffer
);

module.exports = router;
