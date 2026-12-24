import { getBuildingContext } from "../context.js";
import { civicParts } from "./ids.js";
import { addCarParkGarden } from "./carParkGarden.js";
import { addSchoolStreet } from "./schoolStreet.js";
import { addSchoolWing } from "./schoolWing.js";
import { addTownHall } from "./townHall.js";

export { civicParts };

/** Town hall and school wing, terrace included. */
export function addCivicCampus(ctx = null) {
  const { geo } = getBuildingContext(ctx);
  const survey = geo.civicSurvey;
  const [ox, oz] = survey.origin;
  const [ax, az] = survey.axis;
  const [bx, bz] = survey.depth;
  const at = (u, v) => [ox + ax * u + bx * v, oz + az * u + bz * v];
  const hall = addTownHall(survey, at);
  addSchoolWing(survey.schoolRoof, hall);
  addSchoolStreet();
  addCarParkGarden();
}
