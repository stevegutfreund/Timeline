const eventCtrl = require("../controllers/event.controller");
const Joi = require("joi");
const { requireAuth, optionalAuth } = require("../middleware/auth");

const { Router } = require("./route");
let router = new Router({ topic: "events" });

// ROUTES

router.route({
  topic: "",
  method: "get",
  route: "/",
  query: Joi.object({
    text: Joi.string().optional(),
    beginText: Joi.string().optional(),
    endText: Joi.string().optional(),
    tags: Joi.string().optional(),
    begin: Joi.number().integer().optional(),
    end: Joi.number().integer().optional(),
  }),
  cbs: [eventCtrl.getEvents], // No auth required for reading
  authorization: false,
  example: {
    query: {
      text: "מבול",
      beginText: "לידת אברהם",
      endText: "פטירת אברהם",
      tags: "נח,אדם הראשון",
      begin: 1500,
      end: 1700,
    },
  },
});

router.route({
  topic: "",
  method: "post",
  route: "/",
  body: Joi.object({
    year: Joi.number().integer().required(),
    yearTo: Joi.number().integer().allow(null).optional(),
    text: Joi.string().optional(),
    references: Joi.array().items(Joi.string()).optional(),
  }),
  cbs: [requireAuth, eventCtrl.addEvent], // Authentication required for adding
  authorization: false,
  example: {
    body: {
      year: 1656,
      text: "תחילת המבול",
      references: ["בראשית ז יא"],
    },
  },
});

router.route({
  topic: "",
  method: "put",
  route: "/:uuid",
  params: Joi.object({ uuid: Joi.string().guid().required() }),
  body: Joi.object({
    year: Joi.number().integer().required(),
    yearTo: Joi.number().integer().allow(null).optional(),
    text: Joi.string().required(),
    references: Joi.array().items(Joi.string()).optional(),
  }),
  cbs: [requireAuth, eventCtrl.updateEvent],
  authorization: false,
  example: {
    params: { uuid: "5d0420de-e6c6-4329-86b5-a3abaef65c76" },
    body: { year: 2928, text: "תחילת בניין בית המקדש הראשון", references: ["מלכים א ו א"] },
  },
});

router.route({
  topic: "",
  method: "delete",
  route: "/:uuid",
  params: Joi.object({ uuid: Joi.string().guid().required() }),
  cbs: [requireAuth, eventCtrl.deleteEvent],
  authorization: false,
  example: { params: { uuid: "5d0420de-e6c6-4329-86b5-a3abaef65c76" } },
});

router.route({
  topic: "",
  method: "post",
  name: "dump",
  route: "/dump",
  cbs: [requireAuth, eventCtrl.dumpEventsToFile], // Authentication required for dumping
  authorization: false,
});

module.exports = router;
