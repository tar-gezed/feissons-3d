import { byId } from "../core/utils.js";

export function updateCreditsStatistics(geo) {
  const stat = geo.statistics;
  const count = (n) => Number(n).toLocaleString("fr-FR");
  byId("statistics").textContent =
    count(stat.coreBuildings) + " parties de bâtiments cartographiées dans la zone LiDAR de 3,2 km. " +
    count(stat.detailedFootprints) + " emprises font l’objet d’une reconstruction détaillée. " +
    count(Object.keys(geo.reconstructedRoofs ?? {}).length) + " parties de bâtiments ont une toiture reconstruite, ajustée aux murs cartographiés. " +
    count(stat.closedMeasuredRoofs) + " toitures ont reçu des réparations de surface locales, en plus de la toiture de la ferme ajustée séparément. " +
    count(stat.ignGroundRoadSegments) + " tronçons de routes et de chemins au sol proviennent de l’IGN BD TOPO®. " +
    "Les bords de chaussée à la mairie et au Villard ont été redessinés sur l’IGN BD ORTHO® et vérifiés sur Street View (octobre 2024). " +
    count(stat.lowCanopy) + " houppiers bas ont été localisés grâce au raster de hauteur LiDAR et à l’orthophotographie. " +
    count(stat.canopyProfiles) + " largeurs de houppier ont été estimées à partir du raster de hauteur LiDAR local. " +
    count(stat.pointCloudRoofChecks) + " toitures ont été contrôlées sur les points classifiés ; " + count(stat.pointCloudRoofReplacements) +
    " ont été remplacées dans le relevé initial, leur erreur étant plus faible sur des retours LiDAR mis de côté.";
}
