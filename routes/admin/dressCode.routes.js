const express = require('express');
const routeMiddlewares = require('../routeMiddlewares');
const dressCodeCtrl = require("../../controllers/admin/dressCode.controller");
const router = express.Router();
const dressCodeVallidation = require("../../validations/admin/dressCode.validation")

router.post('/addDressCode',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(dressCodeVallidation.addDressCodeSchema),
    dressCodeCtrl.addDressCode
);

router.post("/getDressCodeList",
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(dressCodeVallidation.getDressCodeListSchema),
    dressCodeCtrl.getDressCodeList
)

router.post("/updateDressCode",
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(dressCodeVallidation.updateDressCodeSchema),
    dressCodeCtrl.updateDressCode
)

router.post("/deleteDressCode",
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(dressCodeVallidation.deleteDressCodeSchema),
    dressCodeCtrl.deleteDressCode
)

module.exports = router