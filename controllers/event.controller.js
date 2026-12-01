const eventService = require("../services/event.service");
const backupService = require("../services/backup.service");

const FILE = "EVENT.CONTROLLER";

module.exports = {
  getEvents,
  addEvent,
  updateEvent,
  deleteEvent,
  loadEventsFromFile,
  dumpEventsToFile,
};

async function getEvents(req, res, next) {
  logger.info(`[${FILE}] got a getEvents request`);

  try {
    let event = await eventService.get(
      req.query.text,
      req.query.tags,
      req.query.begin,
      req.query.end,
      req.query.beginText,
      req.query.endText
    );
    res.status(200).json(event);
  } catch (e) {
    next(e);
  }
}

async function addEvent(req, res, next) {
  logger.info(`[${FILE}] got a addEvent request`);

  try {
    let event = await eventService.add(req.body);
    eventService.dump();
    res.status(200).json(event);
  } catch (e) {
    next(e);
  }
}

// Edits and deletes overwrite data, so snapshot to backups/ first.
async function backupBefore(what) {
  try {
    await backupService.createBackup(what);
  } catch (e) {
    logger.warn(`[${FILE}] backup before "${what}" failed: ${e.message}`);
  }
}

async function updateEvent(req, res, next) {
  logger.info(`[${FILE}] got an updateEvent request`);
  try {
    await backupBefore(`Before editing ${req.params.uuid}`);
    const event = await eventService.update(req.params.uuid, req.body);
    await eventService.dump();
    res.status(200).json(event);
  } catch (e) {
    next(e);
  }
}

async function deleteEvent(req, res, next) {
  logger.info(`[${FILE}] got a deleteEvent request`);
  try {
    await backupBefore(`Before deleting ${req.params.uuid}`);
    const event = await eventService.remove(req.params.uuid);
    await eventService.dump();
    res.status(200).json(event);
  } catch (e) {
    next(e);
  }
}

async function loadEventsFromFile(req, res, next) {
  logger.info(`[${FILE}] got a loadEventsFromFile request`);

  try {
    var data = JSON.parse(req.file.buffer.toString());
    await eventService.addFromJson(data);
    res.status(200).json();
  } catch (e) {
    next(e);
  }
}

async function dumpEventsToFile(req, res, next) {
  logger.info(`[${FILE}] got a dumpEventsToFile request`);

  try {
    await eventService.dump();
    res.status(200).json();
  } catch (e) {
    next(e);
  }
}
