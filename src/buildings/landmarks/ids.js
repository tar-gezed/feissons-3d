import { carpentryWorkshopId } from "../roofs.js";

export const civicParts = new Set([
  "BATIMENT0000000216583908",
  "BATIMENT0000002008963814",
  "BATIMENT0000000216583907",
  "BATIMENT0000000295082975",
]);

export const coveredBasins = new Map([
  ["BATIMENT0000000216583870", [0.54, 0.84]],
  ["BATIMENT0000000216583930", [0.12, 0.99]],
]);

export const lodgingIds = {
  yodine: "BATIMENT0000000012689489",
  next: "BATIMENT0000000012689465",
  tredard: "BATIMENT0000000295082984",
  schoolWest: "BATIMENT0000000216583896",
  schoolNorthwest: "BATIMENT0000000216586900",
  schoolSoutheast: carpentryWorkshopId,
  roadBarnWest: "BATIMENT0000000216583925",
  roadBarnEast: "BATIMENT0000000216583889",
};

export const lodgingById = new Map(Object.entries(lodgingIds).map(([name, id]) => [id, name]));

export const highlightedHouseId = "BATIMENT0000000216583917";
