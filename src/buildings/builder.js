import * as T from "three";
import { clamp, color, mix, seedRandom, timeSlicer } from "../core/utils.js";
import { bakeArchitectureAOAsync } from "./architectureAO.js";
import { Batch, splitIntoTilesAsync } from "./batch.js";
import {
  addProfileRoof,
  balcony,
  beam,
  bottomTri,
  bindPrimitives,
  box,
  chimneyHead,
  facadeColors,
  facadePanel,
  fixtureBox,
  flowerBox,
  roofProfileShape,
  segment,
  signedArea,
  timberColors,
  topTri,
  windowFrame,
} from "./primitives.js";
import { bindBuildings, getBuildingContext } from "./context.js";
import {
  addReconstructedFacadeDetails,
  addReconstructedRoof,
  emitOrientedStep,
  lowestRoofAlong,
  meshOutline,
  pcrsRoofMaterial,
  pcrsRoofTint,
  reconstructedFacades,
  reconstructedRoofFixtures,
  renderedStepWalls,
  roofHeightAt,
  roofWallSpans,
} from "./roofs.js";
import { eaveCarpentry, roofNeighbours } from "./roofEaves.js";
import { drawStretches } from "./wallRenders.js";
import { painted, ribbedSheets, sheetStops } from "./ribbedSheets.js";
import { addStreetFacade, bindFacades, preloadFacades, streetFacades } from "./facades/index.js";
import { civicParts, coveredBasins, highlightedHouseId, lodgingById } from "./landmarks/ids.js";

/** Overhangs and half-hips of the roofs drawn from a LiDAR profile (panoramas 2iQTcb, ldxdWf and psfAJA, October 2024). */
const PROFILE_ROOFS={
  next:[{left:1.2,right:.7,back:.54,front:1.95},{from:3.95,slope:.47}],
};

// 46 and 171: the porch front (edge 6) is drawn by sharedPorch.js.
const STONE_PORCH_HOUSE = "BATIMENT0000000216586881";
// Walls that the façade module of the house draws in full, or that stand inside a house of two parcels.
const drawnApart = { 5: [5], 17: [5, 6, 7, 8, 13, 14], 47: [0, 1, 2, 3], 73: [0, 1] };

/** Footprints of the cadastre that hold no building of their own: nothing on the photographs, or 161, a piece of 1. */
const unbuiltFootprints = (geo) =>
  new Set([...(geo.surveyedVacantFootprints ?? []), "BATIMENT0000000216586930", "BATIMENT0000000216583838"]);

/** The woods were read on boards in the shade: the timber texture halves them, the panoramas show them this much lighter. */
const WOOD_LIGHT = 1.4;

let landmarksCache = null;
let landmarksPromise = null;

export function loadLandmarks() {
  if (landmarksCache) return Promise.resolve(landmarksCache);
  if (!landmarksPromise) {
    landmarksPromise = import("./landmarks/index.js").then((mod) => {
      landmarksCache = mod;
      return mod;
    });
  }
  return landmarksPromise;
}

export const CONTEXT_CELL_SIZE = 1500;

function pointInRing(px, pz, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if ((az > pz) !== (bz > pz) && px < ((bx - ax) * (pz - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

export async function addBuildings(ctx = null, list = null) {
  const resolved = ctx ? bindBuildings(ctx) : getBuildingContext();
  const { geo, batches, ground, slice: passedSlice } = resolved;
  if (batches && geo) bindFacades({ batches, geo });
  const accent = new Map();
  const sharedExtensions=resolved.sharedExtensions??new Set(Object.values(geo.roofScans).flatMap(scan=>scan.joinedFootprints??(scan.joinedFootprint?[scan.joinedFootprint]:[])));
  // 176 (BATIMENT0000000216586930): a 5 m-high BD TOPO block west of the sheds below the parking; the
  // Savoie PCRS 5 cm shows only tree cover there and Street View sDH9N / Z48HXH (13 m, Oct. 2024) show
  // the hedge and nothing above it. It stood as a lone stone tower: left out.
  const vacantFootprints=resolved.vacantFootprints??unbuiltFootprints(geo);
  const items = list ?? geo.buildings;
  const carriesOn=roofNeighbours(geo);
  const needsDetailed = items.some((b) => b[5] || b[8]);
  let landmarks = landmarksCache;
  if (needsDetailed) {
    const [, loadedLandmarks] = await Promise.all([preloadFacades(), loadLandmarks()]);
    landmarks = loadedLandmarks;
  }
  const slice = passedSlice ?? timeSlicer();
  for (const [rings, roof, base, rgb, style, near, landmark, axis, fid] of items) {
    await slice();
    if(vacantFootprints.has(fid))continue;
    if(fid==="BATIMENT0000000216583934"){landmarks.addLaneFountain();continue;}
    if(fid==="BATIMENT0000000216583868"){landmarks.addVirageChalet();continue;}
    if(fid==="BATIMENT0000000216583866"){landmarks.addPeachChalet();continue;}
    if(fid==="BATIMENT0000000334738770"){landmarks.addBoulderChalet();continue;}
    if(fid==="BATIMENT0000000216583878"){landmarks.addTulipChalet();continue;}
    if(fid==="BATIMENT0000002331805700")continue; // open shed of the same yard
    if(fid==="BATIMENT0000000216583865"||fid==="BATIMENT0000000216583867")continue; // parts of the same house
    if(fid==="BATIMENT0000000216583933"){landmarks.addVillardWoodShed(resolved);continue;}
    if(fid==="BATIMENT0000000216583912"){landmarks.addVillardTrackShelter(resolved);continue;}
    if(fid==="BATIMENT0000000216583919"){landmarks.addOrchardChalet();continue;}
    if(fid==="BATIMENT0000000295082920"){landmarks.addIronChalet();continue;}
    if(fid==="BATIMENT0000000216583900"){landmarks.addLowerLaneWorkshop();continue;}
    if(fid==="BATIMENT0000000216583928"){landmarks.addDiamondChalet();landmarks.addDiamondYard();continue;}
    if(fid==="BATIMENT0000000295082921"){landmarks.addStepChalet();continue;}
    if(fid==="BATIMENT0000000216586931"){landmarks.addCouventFountain();continue;}
    if(landmark==="chapel"){landmarks.addSalette();continue;}
    if(fid==="BATIMENT0000000216583932"){landmarks.addBlockBarn();continue;}
    if(fid==="BATIMENT0000000216583855"){landmarks.addFarmEnd();continue;}
    if(fid==="BATIMENT0000000012689489"){landmarks.addYodineHouse();continue;}
    if(fid==="BATIMENT0000000216586919"){landmarks.addFireStation();landmarks.addStationYard();landmarks.addNoticeBoards();continue;}
    if(fid==="BATIMENT0000000216583875"){landmarks.addParishRoom();continue;}
    if(fid==="BATIMENT0000000216586920"){landmarks.addStreetBarn();continue;}
    if(fid==="BATIMENT0000000216586922")continue; // 53, wing of the same barn
    if(fid==="BATIMENT0000000216583874"){landmarks.addBendHouse();continue;}
    if(fid==="BATIMENT0000000216583877"){landmarks.addGardenHouse();continue;}
    if(fid==="BATIMENT0000000216586890"){landmarks.addCondaminesHouse();continue;}
    if(fid==="BATIMENT0000000216583850"){landmarks.addLaneRow();continue;}
    if(fid==="BATIMENT0000000216583918"){landmarks.addSlopeHouse();continue;}
    if(fid==="BATIMENT0000000012689458"){landmarks.addDriveHouse();continue;}
    if(fid==="BATIMENT0000000216583887"){landmarks.addRoadChalet();continue;}
    if(fid==="BATIMENT0000000216583911"){landmarks.addTerraceFarm();continue;}
    if(fid==="BATIMENT0000000216583910"){landmarks.addLatticeHouse();continue;}
    if(fid==="BATIMENT0000000216583871"){landmarks.addHipBarn();continue;}
    if(fid==="BATIMENT0000000216583869"){landmarks.addCarvedChalet();continue;}
    if(fid==="BATIMENT0000000216583835"){landmarks.addRustRoofFarm();continue;}
    if(fid==="BATIMENT0000002331805702"){landmarks.addHeartChalet();continue;}
    if(fid==="BATIMENT0000002331805688"){landmarks.addBlockHouse();continue;}
    if(fid==="BATIMENT0000000129537808"){landmarks.addLongFarm();continue;}
    if(fid==="BATIMENT0000000216583924"){landmarks.addBalconyFarm();continue;}
    if(fid==="BATIMENT0000000129537822"){landmarks.addFirChalet();continue;}
    if(fid==="BATIMENT0000000216583923"){landmarks.addTwinGarage();continue;}
    if(fid==="BATIMENT0000000216583915"){landmarks.addLanceChalet();continue;}
    if(fid==="BATIMENT0000000216583920"){landmarks.addLoggiaTerrace();continue;}
    if(fid==="BATIMENT0000000216586918"){landmarks.addYellowHouse();continue;}
    if(fid==="BATIMENT0000000334738780"){landmarks.addLarchChalet();continue;}
    if(fid==="BATIMENT0000000216583881"){landmarks.addBendFarm();landmarks.addBendFarmValley(); landmarks.addBendFarmYard();continue;}
    if(fid==="BATIMENT0000000216583880"||fid==="BATIMENT0000000216583885")continue; // terrace and corner room of the same farm
    if(fid==="BATIMENT0000000216583897")continue;
    if(fid==="BATIMENT0000000216583898"){landmarks.addBarnLeanTo();continue;}
    if(fid==="BATIMENT0000000334738925"){landmarks.addBasinHouse();landmarks.addBasinTerraces();continue;}
    if(fid==="BATIMENT0000000216586896"){landmarks.addStoneGarden();continue;}
    if(fid==="BATIMENT0000000216586870"){landmarks.addLaneGarage();continue;}
    if(fid==="BATIMENT0000000216586876"){landmarks.addDoubleBarn();landmarks.addIrisWall();continue;}
    if(fid==="BATIMENT0000000216586875")continue; // 142, lean-to of the same barn
    if(fid==="BATIMENT0000000216586873"){landmarks.addLimedHouse();continue;}
    if(fid==="BATIMENT0000000216586874")continue; // porch of the same house
    if(fid==="BATIMENT0000000216586898"){landmarks.addRowHouse();landmarks.addRowLane();landmarks.addRowYard();landmarks.addGableHouse();landmarks.addGableLane();continue;}
    if(fid==="BATIMENT0000000216586899")continue; // lane strip of 18
    if(fid==="BATIMENT0000000216586879"){landmarks.addSaletteRoofs();landmarks.addSaletteLane();landmarks.addSaletteCorner();landmarks.addSaletteRoad();landmarks.addSaletteGarden();landmarks.addToninHouse();continue;}
    if(fid==="BATIMENT0000000216586877"||fid==="BATIMENT0000000216586878")continue; // porch and shed of the same row
    if(fid==="BATIMENT0000000216583852"){landmarks.addOldBarn();landmarks.addBoardAnnexe();landmarks.addBarnTerrace();continue;}
    if(fid==="BATIMENT0000000216586928"){landmarks.addOrangeHouse();landmarks.addPicketGarden();continue;}
    if(fid==="BATIMENT0000000216586900"){landmarks.addLongHouse();landmarks.addLongGalleries();continue;}
    if(fid==="BATIMENT0000000216583903"){landmarks.addVillageCorner();continue;}
    if(fid==="BATIMENT0000000216583853"){landmarks.addChurch();continue;}
    if(fid==="BATIMENT0000000216583860"){landmarks.addPresbytery();continue;}
    if(fid==="BATIMENT0000000216583861"){landmarks.addCarParkChalet();continue;}
    if(fid==="BATIMENT0000000216583862"){landmarks.addSolarChalet();continue;}
    if(fid==="BATIMENT0000000216583858"){landmarks.addLoggiaChalet();continue;}
    if(fid==="BATIMENT0000000216583857"||fid==="BATIMENT0000000216583856"||fid==="BATIMENT0000000216583859")continue; // 83, 162 and 163, parts of 120
    if(fid==="BATIMENT0000000216583884"){landmarks.addLanternHouse();continue;}
    if(fid==="BATIMENT0000002493159819"){landmarks.addLoftHouse();continue;}
    if(fid==="BATIMENT0000000216583886")continue; // eave and landing of 127, drawn with it
    if(fid==="BATIMENT0000000216586889"||fid==="BATIMENT0000000216586891")continue; // 145 and 146, parts of 16
    if(fid==="BATIMENT0000000216583876")continue; // 36, barn under the roof of 125
    if(fid==="BATIMENT0000000012689856"){landmarks.addPlankGarage();continue;}
    if(fid==="BATIMENT0000000216586901"){landmarks.addPaleChalet();continue;}
    if(fid==="BATIMENT0000000295082984"){landmarks.addFretworkChalet();landmarks.addTredardGarden();landmarks.addRedGateChalet();continue;} // With its small neighbour, too recent for the BD TOPO
    if(fid==="BATIMENT0000000012689500"){landmarks.addRoundLogChalet();continue;}
    if(fid==="BATIMENT0000000216586929"){landmarks.addSquaredLogChalet();continue;}
    if(fid==="BATIMENT0000000216586924"){landmarks.addPinkHouse();continue;}
    if(fid==="BATIMENT0000000216586885"||fid==="BATIMENT0000000216583830")continue;
    if(fid==="BATIMENT0000000216583831"){landmarks.addCinderBarn();continue;}
    if(fid==="BATIMENT0000000216586906"){landmarks.addLowBarn();continue;}
    if(fid==="BATIMENT0000000216583913")continue;
    if(fid==="BATIMENT0000000216583914"){landmarks.addVerandaHouse();continue;}
    if(fid==="BATIMENT0000002008963796"){landmarks.addWorkshop();continue;}
    if(fid==="BATIMENT0000000216586886"){landmarks.addDeckChalet();continue;}
    if(fid==="BATIMENT0000000216586923")continue; // porch of 97, drawn with it
    if(fid==="BATIMENT0000000216586913"){landmarks.addHalfHipBarn();continue;}
    if(fid==="BATIMENT0000000216586927"){landmarks.addBlackGableHouse();continue;}
    if(fid==="BATIMENT0000002244653928"){landmarks.addLarchCube();continue;}
    if(fid==="BATIMENT0000000216586883"){landmarks.addBridgeChalet();continue;}
    if(fid==="BATIMENT0000000216586884")continue; // footbridge of 93, drawn with it
    if(fid==="BATIMENT0000000216586926"){landmarks.addCrossedFarm();continue;}
    if(fid==="BATIMENT0000000216586925")continue; // East dwelling of the same farm, drawn by addCrossedFarm
    if(fid==="BATIMENT0000000216583863"){landmarks.addLarchHouse();continue;}
    if(fid==="BATIMENT0000000216586915"){landmarks.addTrunkFountainHouse();continue;}
    if(fid==="BATIMENT0000000216586917")continue; // 21, back of the same house
    if(fid==="BATIMENT0000000012689462")continue; // shed 110, pulled down with the cellar before it
    if(fid==="BATIMENT0000000216583854")continue; // 119, balcony of the same farm
    if(fid==="BATIMENT0000000334738873"){landmarks.addLowerVillardChalet(resolved);continue;}
    if(sharedExtensions.has(fid)||fid===highlightedHouseId||fid===geo.josephBarn.id||fid===geo.farm101.id||civicParts.has(fid)||coveredBasins.has(fid))continue;
    const scan=geo.roofScans[fid];
    const reconstructed=scan?.streetModel?null:geo.reconstructedRoofs[fid];
    const detailedScan=scan;
    const ring=rings[0];
    const center=ring.reduce((s,p)=>[s[0]+p[0]/ring.length,s[1]+p[1]/ring.length],[0,0]);
    const close=Boolean(near);
    const random=seedRandom((Math.round(center[0]*31+center[1]*91)+63244)>>>0);
    const evidence=geo.residentialPalette[fid],street=streetFacades[fid];
    const facade=reconstructed&&reconstructedFacades[fid];
    const lodging=lodgingById.get(fid);
    const name=lodging==="next"?"yodineNeighbor":lodging;
    const roofProfile=name&&geo.roofProfiles?.[name]?roofProfileShape(geo.roofProfiles[name],...(PROFILE_ROOFS[lodging]??[.54])):null;
    const isMairie=landmark==="mairie";
    const isVillardChapel=fid==="BATIMENT0000000334738825";
    const roofMin=reconstructed?.minHeight??Math.min(...ring.map(p=>p[2]));
    const roofTop=reconstructed?.maxHeight??Math.max(...ring.map(p=>p[2]));
    const plaster=color((typeof facade?.wall==="function"?null:facade?.wall)||street?.wall||evidence?.wall||(isVillardChapel?0xf4f2ec:isMairie?0xe4c2a9:facadeColors[Math.floor(random()*facadeColors.length)]));
    const timber=color(facade?.wood||street?.wood||evidence?.wood||timberColors[Math.floor(random()*timberColors.length)]).clone().multiplyScalar(WOOD_LIGHT);
    const stone=color(facade?.stone||street?.stone||0xb1a18f).multiplyScalar(facade?.stone||street?.stone?1:.84+random()*.24);
    // The village rubble is grey gneiss and schist: keep each tint's value but take 60 % of its
    // beige cast out, which the warm evening light would otherwise push to tan (Street View 2024).
    {const l=(stone.r+stone.g+stone.b)/3;stone.r=mix(stone.r,l,.6);stone.g=mix(stone.g,l,.6);stone.b=mix(stone.b,l*1.02,.6);}
    const isBarn=facade?.balcony?false:evidence?Boolean(evidence.simple):style===1||random()<.14;
    const oldWall=street?.masonry??(evidence?Boolean(evidence.stone):close&&!isMairie&&!isVillardChapel&&random()<.35);
    const woodUpper=facade?.wood?true:street?Boolean(street.wood):evidence?Boolean(evidence.wood):!isMairie&&!isVillardChapel&&(isBarn||random()<.70);
    const roofColor=pcrsRoofTint[fid]!=null?color(pcrsRoofTint[fid]):reconstructed?.color!=null?color(reconstructed.color):street?.roof?color(street.roof):evidence?color(evidence.roof):new T.Color().setRGB(rgb[0]/255,rgb[1]/255,rgb[2]/255,T.SRGBColorSpace);
    const metal=isMairie||random()<.72;
    const roofType=pcrsRoofMaterial[fid]??reconstructed?.material??street?.roofType??(street?.rust||evidence?.rust?"rustedZinc":street||evidence||metal?"zinc":"slate");
    const edges=[];
    const verandas=facade?.balcony??(evidence?Boolean(evidence.balcony):close&&!isBarn&&!landmark&&!isVillardChapel&&random()<.58);
    const eaveBoards=(woodUpper||metal)&&street?.number!==40&&street?.number!==27&&street?.number!==46&&street?.number!==54&&street?.number!==89&&street?.number!==93&&!street?.plainRoof;
    const wallRings=reconstructed?(reconstructed.rings??rings):roofProfile?[roofProfile.ring]:scan?.wallRing?[scan.wallRing]:rings;
    for(const [j,r] of wallRings.entries()){
      const isHole=j>0&&pointInRing(r[0][0],r[0][1],wallRings[0]);
      const orientation=(isHole?-1:1)*(Math.sign(signedArea(r))||1);
      for(let i=0;i<r.length;i++){
        const a=r[i],b=r[(i+1)%r.length];
        if(Math.hypot(a[0]-b[0],a[1]-b[1])<.035)continue;
        const e=segment(a,b,orientation);
        if(j===0)edges.push(e);
        if(j===0&&(drawnApart[street?.number]?.includes(i)||street?.number===111&&e.normal[0]>.78&&e.normal[1]>.28))continue;
        if(j===0&&fid===STONE_PORCH_HOUSE&&i===6){
          landmarks.addSharedStonePorch(e,resolved);
          continue;
        }
        const groundA=close?Math.min(base+.05,ground(a[0],a[1]))-.20:base-.29;
        const groundB=close?Math.min(base+.05,ground(b[0],b[1]))-.20:base-.29;
        const shed=lodging==="roadBarnWest"||lodging==="roadBarnEast";
        const splitY=(typeof facade?.split==="function"?facade.split(e):facade?.split)??(typeof street?.split==="function"?street.split(e,i):street?.split)??(lodging==="next"?59.12:
          // 129: only the lower (north) volume has boards under its eaves; the tall volume is ochre render up
          // to the roof (UvUQ2PsK, b4DaA_LM, MRh4PNag).
          lodging==="schoolWest"?(i>=10&&i<=14?59.44:99):shed?base+.74:Math.min(roofMin-.29,base+Math.max(2.2,(roofMin-base)*.58)));
        const streetFloor=typeof street?.floor==="function"?street.floor(e,i):street?.floor;
        const plinth=streetFloor??Math.min(roofMin-.24,base+(street?.number===35?.15:isVillardChapel?.22:close?.61:.28));
        const concreteBlock=typeof street?.block==="function"?street.block(e):street?.block;
        const masonry=typeof facade?.masonry==="function"?facade.masonry(e):facade?.masonry??(typeof street?.masonry==="function"?street.masonry(e,i):oldWall);
        const aged=typeof street?.aged==="function"?street.aged(e,i):street?.aged;
        const limed=typeof street?.limed==="function"?street.limed(e,i):street?.limed;
        const lowerMaterial=concreteBlock?"block":masonry?"stone":street?.roughcast?.(e,i)?"roughcast":limed?"limed":aged?"aged":"plaster";
        const lowerColor=masonry||concreteBlock?stone:typeof facade?.wall==="function"?color(facade.wall(e)):street?.wallOf?color(street.wallOf(e)):plaster;
        const useScanWall=detailedScan&&!reconstructed&&!roofProfile&&j===0;
        const roofA=useScanWall?scan.wall[i]:a[2];
        const roofB=useScanWall?scan.wall[(i+1)%r.length]:b[2];
        // The walls of the Villard chapel stay under the roof built in finishSaintJoseph.
        const dip=isVillardChapel?.13:0,upperA=Math.max(roofA,groundA+1)-dip,upperB=Math.max(roofB,groundB+1)-dip;
        const roofJoins=reconstructed?.wallJoins?.[j]?.[i]??(j===0?reconstructed?.joins?.[i]:null);
        const repair=reconstructed?roofJoins:!roofProfile&&j===0?scan?.joins?.[i]:null;
        let spans=roofWallSpans(repair,upperA,upperB,reconstructed?0:.035);
        if(reconstructed&&reconstructed.mesh?.length){
          const clampY=(t,h)=>{
            const [ix,,iz]=e.at(e.len*t,0,-0.05);
            const rh=roofHeightAt(reconstructed.mesh,ix,iz);
            return rh!==null&&h>rh+0.04?rh-0.02:h;
          };
          const clamped=[];
          for(const [s0,s1,y0,y1] of spans){
            const steps=4;
            let prevT=s0,prevY=clampY(s0,y0),needSub=false;
            for(let k=1;k<=steps;k++){
              const tk=mix(s0,s1,k/steps),yk=mix(y0,y1,k/steps);
              if(clampY(tk,yk)<yk-0.01)needSub=true;
            }
            if(!needSub&&prevY>=y0-0.01){clamped.push([s0,s1,y0,y1]);continue;}
            for(let k=1;k<=steps;k++){
              const tk=mix(s0,s1,k/steps),yk=clampY(tk,mix(y0,y1,k/steps));
              clamped.push([prevT,tk,prevY,yk]);
              prevT=tk;prevY=yk;
            }
          }
          spans=clamped;
        }
        const openGarage=street?.number===76&&j===0&&e.normal[1]>.85&&Math.abs(b[0]-a[0])>.1;
        // 120: the loggia (BD TOPO 163) opens the gable (edge 5) and its south-east end (edge 6) above
        // the first floor; the covered terrace (162) opens the north-west band (edges 0-4) under the eave.
        const gallery=j===0&&street?.number===120&&(i===5||i===6);
        const terrace120=j===0&&street?.number===120&&i<=4;
        // Garage 114: open car bay on the north wall, x 4.6-7.8 m (Street View egeor5 / 7DOlno, 2024).
        const garage114=j===0&&street?.number===114&&(i===4||i===5);
        const shedOpening=garage114||j===0&&(street?.number===98&&i===0)||terrace120;
        const annexPorch=j===0&&street?.number===34&&i===6;
        const logShed=j===0&&street?.number===155&&(i===4||i===5);
        const openBayBuilding=j===0&&street&&[34,42,47,98,114,142,155].includes(street.number);
        const terraceArch=street?.number===29&&i===28;
        const arches=j!==0?[]:terraceArch?[[e.len*.57,.71,60.27,.65]]:[];
        const stoneArch=arches.length>0;
        const archRoof=(u,spanCenter)=>{
          const [center,radius,spring,rise]=arches.find(([center,radius])=>Math.abs(spanCenter-center)<=radius+e.len*.0001);
          return spring+rise*Math.sqrt(Math.max(0,1-((u-center)/radius)**2));
        };
        const archCuts=arches.flatMap(([center,radius])=>Array.from({length:15},(_,k)=>
          (center+radius*Math.cos(k*Math.PI/14))/e.len));
        const ranges=annexPorch?[[.06,.92]]:logShed?[[0,1]]:stoneArch?arches.map(([center,radius])=>
          [(center-radius)/e.len,(center+radius)/e.len]):openGarage?[[100.51,102.58],[106.24,109.18]].map(
          interval=>interval.map(x=>(x-a[0])/(b[0]-a[0]))):shedOpening?(garage114?(i===4?[[.55,1]]:[[0,.52]]):street?.number===98?[[.04,.94]]:street?.number===38?[[.214,.925]]:terrace120?[[0,1]]:[[.085,.48]]):gallery?(i===5?[[.5696,1]]:[[0,1]]):[];
        const gableRecess=openGarage?(107.40-a[0])/(b[0]-a[0]):null;
        const bounds=ranges.length?[...ranges.flat(),...archCuts,...(gableRecess!=null?[gableRecess]:[])].sort((a,b)=>a-b):null;
        const isOpen=(t)=>ranges.some(([a,b])=>t>=a-.0001&&t<=b+.0001);
        if(bounds){
          spans=spans.flatMap(([a,b,h0,h1])=>{
            const levels=[a,...bounds.filter(t=>t>a+.0001&&t<b-.0001),b];
            const height=t=>mix(h0,h1,(t-a)/(b-a));
            return levels.slice(1).map((t,j)=>[levels[j],t,height(levels[j]),height(t)]);
          });
        }
        // Boards on a part of the wall only: [from, to, level of their foot], in metres along the edge.
        const boarded=j===0?street?.boarded?.(e):null;
        if(boarded){
          spans=spans.flatMap(([a,b,h0,h1])=>{
            const levels=[a,...boarded.slice(0,2).map(u=>u/e.len).sort((x,y)=>x-y).filter(t=>t>a+.0001&&t<b-.0001),b];
            const height=t=>mix(h0,h1,(t-a)/(b-a));
            return levels.slice(1).map((t,k)=>[levels[k],t,height(levels[k]),height(t)]);
          });
        }
        const stretches=j===0?street?.stretches?.(e,i):null;
        if(stretches){drawStretches(e,spans,stretches,groundA,groundB);continue;}
        if(close&&streetFloor==null){
          const plasterFoot=isVillardChapel||street?.plainFoot||street?.number===151||street?.number===45||lodging==="next";
          const material=plasterFoot?"plaster":concreteBlock?"block":"stone";
          const shade=street?.plainFoot?lowerColor:plasterFoot?color(street?.number===151?0xc9c5b5:0xd9d2bf):stone;
          if(openGarage||shedOpening||stoneArch||logShed||annexPorch){
            for(const [a,b] of spans)if(!isOpen((a+b)*.5)){
              facadePanel(e,material,e.len*a,e.len*b,mix(groundA,groundB,a),mix(groundA,groundB,b),plinth,plinth,shade);
            }
          }else facadePanel(e,material,0,e.len,groundA,groundB,plinth,plinth,shade);
        }
        // Below the boards the render is one panel, whatever the number of slopes above it.
        const wholeFoot=woodUpper&&close&&!streetFloor&&!boarded&&!ranges.length&&!openBayBuilding&&!gallery&&spans.length>1
          &&spans[0][0]<.001&&spans.at(-1)[1]>.999&&splitY>plinth+.05&&spans.every(([,,ha,hb])=>Math.min(ha,hb)>splitY);
        if(wholeFoot)facadePanel(e,lowerMaterial,0,e.len,plinth,plinth,splitY,splitY,lowerColor);
        for(const [start,end,ha,hb] of spans){
          if(logShed&&i>=4)continue; // open gable over the wood piles, see landmarks/logShelters.js
          const x0=e.len*start,x1=e.len*end;
          const opening=isOpen((start+end)*.5);
          if(gallery&&opening){
            // Open from the paved entrance up to the eave beam: the recessed walls of both floors, the
            // loggia and its railing are drawn in the 120 branch.
            const deck=63.02,headA=Math.max(deck,ha-.2),headB=Math.max(deck,hb-.2);
            facadePanel(e,lowerMaterial,x0,x1,plinth,plinth,deck,deck,lowerColor);
            facadePanel(e,"timber",x0,x1,headA,headB,ha,hb,timber);
            continue;
          }
          const lintel=annexPorch?50.64:logShed?Math.max(ha,hb):openGarage?40.81:shedOpening?Math.min(ha,hb)-.18:72.80;
          const lowA=opening?(stoneArch?archRoof(x0,(x0+x1)*.5):Math.max(plinth,Math.min(ha,lintel))):close?plinth:mix(groundA,groundB,start);
          const lowB=opening?(stoneArch?archRoof(x1,(x0+x1)*.5):Math.max(plinth,Math.min(hb,lintel))):close?plinth:mix(groundA,groundB,end);
          const ta=Math.max(lowA+.025,ha),tb=Math.max(lowB+.025,hb);
          const bayX=e.at((x0+x1)*.5,0)[0];
          if(street?.number===27&&e.normal[1]<-.91&&bayX<-104.82)continue;
          if(woodUpper&&close){
            const middle=(x0+x1)/2,foot=!boarded?splitY:middle>boarded[0]&&middle<boarded[1]?boarded[2]:99;
            const splitA=clamp(foot,lowA,ta),splitB=clamp(foot,lowB,tb);
            if(!streetFloor&&!wholeFoot)facadePanel(e,lowerMaterial,x0,x1,lowA,lowB,splitA,splitB,lowerColor);
            if(street?.number===32){
              const eaves=51.76;
              const h0=clamp(eaves,splitA,ta),h1=clamp(eaves,splitB,tb);
               facadePanel(e,"freshTimber",x0,x1,splitA,splitB,h0,h1,timber,0,true);
               facadePanel(e,"freshTimber",x0,x1,h0,h1,ta,tb,timber);
            }else if(gableRecess==null||(start+end)*.5<gableRecess){
              facadePanel(e,"timber",x0,x1,splitA,splitB,ta,tb,timber,0,street?.horizontal);
            }
          }else{
            facadePanel(e,lowerMaterial,x0,x1,lowA,lowB,ta,tb,lowerColor);
          }
          if(street?.number===120&&(i===8||i===9)){
            const inEdge=segment(e.b,e.a,orientation);
            const ix0=e.len-x1,ix1=e.len-x0;
            const splitA=clamp(splitY,lowA,ta),splitB=clamp(splitY,lowB,tb);
            facadePanel(inEdge,lowerMaterial,ix0,ix1,lowB,lowA,splitB,splitA,lowerColor,.03);
            facadePanel(inEdge,"timber",ix0,ix1,splitB,splitA,tb,ta,timber,.03);
          }
          if(openBayBuilding&&close&&!opening&&!(logShed&&i>=4)){
            const inEdge=segment(e.b,e.a,orientation);
            const ix0=e.len-x1,ix1=e.len-x0;
            if(woodUpper){
              const splitA=clamp(splitY,lowA,ta),splitB=clamp(splitY,lowB,tb);
              if(!streetFloor&&splitA>lowA+.01||splitB>lowB+.01){
                facadePanel(inEdge,lowerMaterial,ix0,ix1,lowB,lowA,splitB,splitA,lowerColor,.03);
              }
              if(ta>splitA+.01||tb>splitB+.01){
                facadePanel(inEdge,"timber",ix0,ix1,splitB,splitA,tb,ta,timber,.03,street?.horizontal);
              }
            }else{
              facadePanel(inEdge,lowerMaterial,ix0,ix1,lowB,lowA,tb,ta,lowerColor,.03);
            }
          }
          if(close&&eaveBoards&&!reconstructed&&!logShed&&lodging!=="schoolWest"&&e.len>1.1&&x1-x0>.025){
            beam("timber",e.at(x0,ta-.04,.10),e.at(x1,tb-.04,.10),.13,timber);
          }
        }
        if(openGarage){
          const dark=color(0x2b2824),floorY=Math.min(groundA,groundB)-.2;
          for(const [r0,r1] of ranges){
            const x0=e.len*r0,x1=e.len*r1;
            if(x1-x0<=.05)continue;
            const bayX=e.at((x0+x1)*.5,0)[0],shift=bayX<104?-3.55:-3.72,soffit=40.81;
            facadePanel(e,"paint",x0,x1,floorY,floorY,soffit+.14,soffit+.14,dark,shift);
            for(const [u,dir] of [[x0,1],[x1,-1]]){
              const p0=e.at(u,0,0),p1=e.at(u,0,shift);
              const s=segment([p1[0],p1[2]],[p0[0],p0[2]],1);
              const dot=s.normal[0]*e.along[0]+s.normal[1]*e.along[1];
              const side=dot*dir>0?s:segment([p1[0],p1[2]],[p0[0],p0[2]],-1);
              facadePanel(side,"paint",0,side.len,floorY,floorY,soffit+.14,soffit+.14,dark);
            }
            bottomTri(batches.paint,e.at(x0,soffit,0),e.at(x1,soffit,0),e.at(x1,soffit,shift),dark);
            bottomTri(batches.paint,e.at(x0,soffit,0),e.at(x1,soffit,shift),e.at(x0,soffit,shift),dark);
            if(bayX>=104){
              const [bx0,,bz0]=e.at(x0,0,shift),[bx1,,bz1]=e.at(x1,0,shift);
              const f0=e.at(x0,mix(groundA,groundB,r0)-.02,0),f1=e.at(x1,mix(groundA,groundB,r1)-.02,0);
              const b0=[bx0,ground(bx0,bz0)+.08,bz0],b1=[bx1,ground(bx1,bz1)+.08,bz1];
              topTri(batches.paint,f0,f1,b1,dark);
              topTri(batches.paint,f0,b1,b0,dark);
            }
          }
        }
        if(!close||landmark||isVillardChapel||lodging||street||j>0||e.len<2.2)continue;
        const low=Math.max(ground(e.at(e.len*.5,0,.3)[0],e.at(e.len*.5,0,.3)[2]),base);
        const edgeHeight=roofJoins?.length?Math.max(...spans.flatMap(span=>span.slice(2))):Math.min(a[2],b[2]);
        const h=edgeHeight-low;
        if(h<2.0)continue;
        if(reconstructed&&addReconstructedFacadeDetails(fid, e, i, low, edgeHeight, timber, spans, resolved))continue;
        if(evidence?.loft&&e.normal[1]>.48&&e.len>3.0){
          const opening=e.len*.52,center=e.len*.49;
          const reveal=Math.min(1.28,h*.31);
          // A wide opening needs to fit below the eaves over its whole width.
          const from=(center-opening*.53)/e.len,to=(center+opening*.53)/e.len;
          const ceiling=roofJoins?lowestRoofAlong(spans,from,to,edgeHeight):edgeHeight;
          const y=Math.min(edgeHeight-Math.max(.78,h*.19),ceiling-reveal*.5-.18);
          if(y-reveal*.5>low+1.8){
            fixtureBox(e,"timber",center,y,.06,opening,reveal,.101,0x554639);
            fixtureBox(e,"paint",center,y,.112,opening*.89,reveal*.87,.024,0x34312a);
            for(let j=0;j<5;j++)fixtureBox(e,"timber",center+opening*(j/4-.5),y,.137,.083,reveal,.073,0x6b5240);
            fixtureBox(e,"timber",center,y-reveal*.47,.15,opening*1.03,.097,.096,0x725f4c);
          }
        }
        const columns=Math.max(1,Math.floor(e.len/(isBarn?4.9:2.5)));
        const floors=Math.min(3,Math.max(1,Math.floor((h-.55)/2.2)));
        const shutterColor=evidence?.shutter?color(evidence.shutter):isBarn?timber:random()<.24?color(0x596460):timber;
        const balconySide=verandas&&e.len>3.4&&h>4.6&&(evidence?e.normal[1]>.55:e.normal[1]>.46||e.normal[0]<-.7);
        const balconyFloor=f=>balconySide&&(f===1||evidence?.balcony===2&&f===2);
        for(let f=0;f<floors;f++){
          const y=low+1.55+f*2.28;
          if(y+1.05>edgeHeight)continue;
          for(let k=0;k<columns;k++){
            const w=e.len*(k+1)/(columns+1);
            if(repair?.length){
              const f=w/e.len;
              const span=spans.find(([a,b])=>f>=a&&f<=b);
              if(span&&y+.81>mix(span[2],span[3],(f-span[0])/(span[1]-span[0])))continue;
            }
            if(isBarn&&f===0&&k===Math.floor(columns/2)&&e.normal[1]>.05) {
              fixtureBox(e,"timber",w,low+1.01,.05,Math.min(1.67,e.len*.42),2.02,.125,timber);
            } else {
              const wide=isBarn?.54:.73+random()*.23,tall=isBarn?.60:.96+random()*.26,wanted=evidence?Boolean(evidence.shutter):!isBarn&&random()<.76;
              // Both leaves folded back need as much wall again as the window: none where two windows stand too close.
              windowFrame(e,w,y,wide,tall,shutterColor,wanted&&e.len/(columns+1)>(columns>1?2:1)*wide+.36);
              if(!evidence&&f===1&&balconySide&&random()<.44){
                fixtureBox(e,"timber",w,y-.58,.22,.92,.20,.24,0x72513a);
                flowerBox(e,w,y-.5,.22,.86,[0xc81a20,0xdc4a38],{box:null,seed:i*7});
              }
            }
          }
          if(balconyFloor(f)&&(!roofJoins||roofJoins.every(([, ,h0,h1])=>Math.min(h0,h1)>y+.4))){
            balcony(e,e.len*.5,y-1.08,e.len*.86,timber);
          }
        }
        if (!evidence && isBarn && e.normal[1]>.15 && e.len>4 && random()<.45) {
          for(let row=0;row<5;row++)for(let k=0;k<10;k++){
            const [x,y,z]=e.at(.53+k*.18,low+.10+row*.147,.34+(row%2)*.02);
            const end=e.at(.53+k*.18,y,.70);
            beam("timber",[x,y,z],end,.073,0xa17950,true);
          }
        }
      }
    }
    const fall=[-axis[1],axis[0]];
    const overhang=close?(street?.overhang??(isVillardChapel?.63:isMairie?.16:.38)):.03;
    const roofUv=(p)=>[(p[0]*axis[0]+p[2]*axis[1])*.28,(p[0]*fall[0]+p[2]*fall[1])*.25+p[1]*.14];
    const expand=(x,z,y)=>{
      const r=Math.hypot(x-center[0],z-center[1]);
      const a=1+overhang/Math.max(r,1);
      return [center[0]+(x-center[0])*a,y+.055,center[1]+(z-center[1])*a];
    };
    const sheets=close?[]:null,steel=sheets&&roofType==="zinc",edgeBatch=batches[steel?"paint":"zinc"];
    const cover=(uv,...face)=>steel?sheets.push({face,tint:roofColor,uv}):batches[roofType].tri(...face,roofColor,uv);
    if(isVillardChapel){
      // Its separate eaves and open bell gable are built in finishSaintJoseph.
    }else if(reconstructed){
      const fascia=street?.fascia?color(street.fascia):roofColor;
      reconstructed.pcrsTint=pcrsRoofTint[fid]!=null;
      // Purlin ends under the verges are off: where a verge has little or no overhang they stood on
      // the wall or in the air ("crochets dans le vide", owner's review, 22 Nov 2026).
      if(!reconstructed.drawnWith)addReconstructedRoof(reconstructed, roofType, roofColor, fascia, timber, roofUv, false,
        renderedStepWalls.has(fid) ? ["plaster", plaster] : null, resolved, fid, sheets);
      if(close&&!reconstructed.drawnWith)eaveCarpentry(batches,reconstructed.mesh,meshOutline(reconstructed.mesh),timber,!isBarn,reconstructed.overhang,(...edge)=>carriesOn(fid,...edge));
      for(const [x,z,foot,top,width,mat,shade] of reconstructedRoofFixtures[fid]??[]){
        const yaw=-Math.atan2(axis[1],axis[0]);
        if(mat==="plaster"){
          box(mat,x,(foot+top-.3)*.5,z,width,top-foot-.3,width,yaw,shade);
          chimneyHead(x,top,z,width,yaw,shade);
          continue;
        }
        box(mat,x,(foot+top)*.5,z,width,top-foot,width,yaw,shade);
        box("zinc",x,top,z,width+.11,.09,width+.11,yaw,0x7e8180);
      }
    }else if(roofProfile){
      addProfileRoof(roofProfile,roofType,roofColor,{sheets});
    }else if(detailedScan){
      const [verts,mesh]=[[],scan.fill?scan.mesh.concat(scan.fill):scan.mesh],boundary=new Map();
      for(let i=0;i<mesh.length;i+=3)verts.push([mesh[i],mesh[i+2]+.03,mesh[i+1]]);
      function addEdge(a,b){
        const ka=a.map(v=>v.toFixed(4)).join(","),kb=b.map(v=>v.toFixed(4)).join(",");
        const k=ka<kb?ka+"|"+kb:kb+"|"+ka;
        if(boundary.has(k))boundary.delete(k);else boundary.set(k,[a,b]);
      }
      const fascia=street?.fascia?color(street.fascia):steel?painted(roofColor):roofColor;
      const underShade=fascia.clone().multiplyScalar(0.85);
      const down=(pt)=>[pt[0],pt[1]-.12,pt[2]];
      for(let i=0;i<verts.length;i+=3){
        const [p,q,r]=verts.slice(i,i+3);
        const upDir=(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]);
        if(upDir<0){
          cover([roofUv(p),roofUv(r),roofUv(q)],p,r,q);
          addEdge(p,r);addEdge(r,q);addEdge(q,p);
        }else if(upDir>1e-8){
          cover([roofUv(p),roofUv(q),roofUv(r)],p,q,r);
          addEdge(p,q);addEdge(q,r);addEdge(r,p);
        }
        bottomTri(batches[close?"timber":roofType],down(p),down(q),down(r),close?timber:underShade,[roofUv(p),roofUv(q),roofUv(r)]);
      }
      if(close)eaveCarpentry(batches,mesh,[...boundary.values()],timber,!isBarn,scan.overhang,(...edge)=>carriesOn(fid,...edge));
      for(const [p,q] of boundary.values()){
        const a=[p[0],p[1]-.18,p[2]],b=[q[0],q[1]-.18,q[2]];
        edgeBatch.quad(q,p,a,b,fascia);
      }
      const [stepMat,stepShade]=renderedStepWalls.has(fid)?["plaster",plaster]:["timber",timber];
      const scanHeightAt=(x,z)=>roofHeightAt(mesh,x,z);
      for(const face of scan.steps||[]){
        const points=face.map(([x,z,y])=>[x,y,z]);
        emitOrientedStep(batches[stepMat],points,stepShade,scanHeightAt);
      }
    }else{
      const underShade=roofColor.clone().multiplyScalar(0.85);
      const down=(pt)=>[pt[0],pt[1]-.12,pt[2]];
      const boundary=new Map();
      const addEdge=(a,b)=>{
        const ka=a.map(v=>v.toFixed(3)).join(","),kb=b.map(v=>v.toFixed(3)).join(",");
        const k=ka<kb?ka+"|"+kb:kb+"|"+ka;
        if(boundary.has(k))boundary.delete(k);else boundary.set(k,[a,b]);
      };
      for(let i=0;i<roof.length;i+=9){
        const p=expand(roof[i],roof[i+1],roof[i+2]),q=expand(roof[i+3],roof[i+4],roof[i+5]),r=expand(roof[i+6],roof[i+7],roof[i+8]);
        const upDir=(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]);
        if(upDir<0){
          cover([roofUv(p),roofUv(r),roofUv(q)],p,r,q);
          addEdge(p,r);addEdge(r,q);addEdge(q,p);
        }else if(upDir>1e-8){
          cover([roofUv(p),roofUv(q),roofUv(r)],p,q,r);
          addEdge(p,q);addEdge(q,r);addEdge(r,p);
        }
        if(close)bottomTri(batches[roofType],down(p),down(q),down(r),underShade,[roofUv(p),roofUv(q),roofUv(r)]);
      }
      if(close){
        const fascia=street?.fascia?color(street.fascia):steel?painted(roofColor):roofColor;
        for(const [p,q] of boundary.values()){
          const a=[p[0],p[1]-.12,p[2]],b=[q[0],q[1]-.12,q[2]];
          edgeBatch.quad(q,p,a,b,fascia);
        }
      }
    }
    if(sheets?.length)ribbedSheets(sheets,sheetStops[fid]);
    if(close&&!reconstructed&&!evidence&&!street?.plainRoof&&roofTop-roofMin>.47&&!landmark&&!isVillardChapel&&!isBarn&&random()<.60){
      const x=center[0]+axis[0]*.82,z=center[1]+axis[1]*.82;
      box("stone",x,roofTop+.21,z,.58,1.07,.61,-Math.atan2(axis[1],axis[0]),0xa18b7d);
      box("iron",x,roofTop+.80,z,.71,.12,.75,-Math.atan2(axis[1],axis[0]),0x504945);
    }
    if(street)addStreetFacade(street, { edges, center, roofTop, ring, fid }, resolved);
    if(landmark||isVillardChapel||lodging)accent.set(lodging||landmark||"villardChapel",{edges,roofTop,base,axis,center,ring});
  }
  return accent;
}

export function createContextBuildingSystem({ quality, architecture, onBuilt = null }) {
  const contextGroup = new T.Group();
  contextGroup.name = "contextBuildings";
  contextGroup.userData.isContext = true;
  contextGroup.matrixAutoUpdate = false;
  contextGroup.visible = Boolean(quality.contextBuildingsEnabled);
  architecture.add(contextGroup);

  const contextCells = [];
  let pendingArgs = null;
  let built = false;
  let buildingPromise = null;
  let lastEnabled = null;
  let lastMaxDist = null;
  let lastCamX = NaN;
  let lastCamZ = NaN;

  function build(args) {
    if (built) return Promise.resolve();
    if (buildingPromise) return buildingPromise;

    const promise = (async () => {
      const {
        near0Buildings,
        geo,
        mats,
        ground,
        anisotropy,
        physical,
        terrainGrids,
      } = args;
      const shadow = args.shadow !== undefined ? Boolean(args.shadow) : Boolean(quality.contextBuildingsShadow);
      if (!near0Buildings.length) {
        built = true;
        pendingArgs = null;
        contextGroup.visible = false;
        lastEnabled = false;
        return;
      }
      if (!quality.contextBuildingsEnabled) {
        pendingArgs = args;
        contextGroup.visible = false;
        lastEnabled = false;
        return;
      }
      pendingArgs = null;

      const finiteCells = Number.isFinite(quality.contextBuildingsDistance);
      const cellSize = finiteCells ? CONTEXT_CELL_SIZE : Infinity;
      const buckets = new Map();
      for (const b of near0Buildings) {
        const rings = b[0];
        const ring = rings[0];
        let sx = 0;
        let sz = 0;
        for (const p of ring) {
          sx += p[0];
          sz += p[1];
        }
        const cx = sx / ring.length;
        const cz = sz / ring.length;
        const ix = finiteCells ? Math.floor(cx / cellSize) : 0;
        const iz = finiteCells ? Math.floor(cz / cellSize) : 0;
        const key = finiteCells ? `${ix}_${iz}` : "all";
        let cell = buckets.get(key);
        if (!cell) {
          cell = {
            key,
            ix,
            iz,
            buildings: [],
            minX: Infinity,
            maxX: -Infinity,
            minZ: Infinity,
            maxZ: -Infinity,
          };
          buckets.set(key, cell);
        }
        cell.buildings.push(b);
        for (const r of rings) {
          for (const p of r) {
            if (p[0] < cell.minX) cell.minX = p[0];
            if (p[0] > cell.maxX) cell.maxX = p[0];
            if (p[1] < cell.minZ) cell.minZ = p[1];
            if (p[1] > cell.maxZ) cell.maxZ = p[1];
          }
        }
      }

      const frontMat = (m) => {
        const c = m.clone();
        c.side = T.FrontSide;
        if (m.onBeforeCompile) c.onBeforeCompile = m.onBeforeCompile;
        if (m.customProgramCacheKey) c.customProgramCacheKey = m.customProgramCacheKey;
        return c;
      };
      const stage2Batches = {
        plaster: new Batch(frontMat(mats.plaster), contextGroup),
        zinc: new Batch(frontMat(mats.zinc), contextGroup),
        slate: new Batch(frontMat(mats.slate), contextGroup),
      };
      const sharedExtensions = new Set(
        Object.values(geo.roofScans).flatMap((scan) => scan.joinedFootprints ?? (scan.joinedFootprint ? [scan.joinedFootprint] : []))
      );
      const vacantFootprints = unbuiltFootprints(geo);
      const slice = args.slice ?? timeSlicer(4);

      const addedCells = [];
      let currentCellGroup = null;
      try {
        for (const cell of buckets.values()) {
          await slice();
          const cellGroup = new T.Group();
          currentCellGroup = cellGroup;
          cellGroup.name = `contextCell_${cell.key}`;
          cellGroup.userData.isContext = true;
          cellGroup.matrixAutoUpdate = false;

          for (const batch of Object.values(stage2Batches)) batch.parent = cellGroup;
          bindPrimitives({ batches: stage2Batches, architecture: cellGroup, ground, anisotropy, physical });
          const cellCtx = {
            geo,
            batches: stage2Batches,
            architecture: cellGroup,
            ground,
            anisotropy,
            physical,
            terrainGrids,
            sharedExtensions,
            vacantFootprints,
            slice,
          };
          await addBuildings(cellCtx, cell.buildings);

          const cellEntries = [];
          for (const [matKey, batch] of Object.entries(stage2Batches)) {
            await slice();
            const geometry = await batch.buildIndexedGeometryAsync(slice);
            if (geometry) cellEntries.push({ key: matKey, batch, geometry });
          }
          await bakeArchitectureAOAsync(cellEntries, ground, slice);
          for (const { key: matKey, batch, geometry } of cellEntries) {
            await slice();
            const mesh = batch.commitGeometry(geometry, shadow, shadow);
            if (!mesh) continue;
            mesh.name = `context_${matKey}_${cell.key}`;
            mesh.userData.isContext = true;
            mesh.updateMatrix();
            mesh.matrixAutoUpdate = false;
          }

          await splitIntoTilesAsync(cellGroup, slice);
          const meshes = [];
          for (const obj of cellGroup.children) {
            if (!obj.isMesh) continue;
            obj.userData.isContext = true;
            obj.updateMatrix();
            obj.matrixAutoUpdate = false;
            meshes.push(obj);
          }
          cellGroup.updateMatrix();
          await slice();
          contextGroup.add(cellGroup);
          addedCells.push(cellGroup);
          currentCellGroup = null;

          if (!finiteCells) {
            for (const m of meshes) {
              if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
              const bs = m.geometry.boundingSphere;
              contextCells.push({
                group: cellGroup,
                sharedGroup: true,
                meshes: [m],
                cx: bs ? bs.center.x : (cell.minX + cell.maxX) * 0.5,
                cz: bs ? bs.center.z : (cell.minZ + cell.maxZ) * 0.5,
                radiusXZ: bs ? bs.radius : Math.hypot(cell.maxX - cell.minX, cell.maxZ - cell.minZ) * 0.5,
                visible: true,
              });
            }
          } else {
            contextCells.push({
              group: cellGroup,
              sharedGroup: false,
              meshes,
              cx: (cell.minX + cell.maxX) * 0.5,
              cz: (cell.minZ + cell.maxZ) * 0.5,
              radiusXZ: Math.hypot(cell.maxX - cell.minX, cell.maxZ - cell.minZ) * 0.5,
              visible: true,
            });
          }
        }
      } catch (err) {
        if (currentCellGroup) {
          currentCellGroup.traverse((o) => {
            if (o.isMesh) o.geometry?.dispose();
          });
        }
        for (const cg of addedCells) {
          contextGroup.remove(cg);
          cg.traverse((o) => {
            if (o.isMesh) o.geometry?.dispose();
          });
        }
        contextCells.length = 0;
        throw err;
      }

      built = true;
      contextGroup.visible = Boolean(quality.contextBuildingsEnabled);
      contextGroup.updateMatrixWorld(true);
      lastEnabled = null;
      lastMaxDist = null;
      lastCamX = NaN;
      lastCamZ = NaN;
    })().finally(() => {
      if (buildingPromise === promise) buildingPromise = null;
    });
    buildingPromise = promise;
    return promise;
  }

  function updateContextBuildings(camera) {
    if (!built) {
      if (quality.contextBuildingsEnabled && pendingArgs && !buildingPromise) {
        build(pendingArgs)
          .then(() => {
            onBuilt?.();
            updateContextBuildings(camera);
          })
          .catch((err) => {
            console.error("Lazy context buildings build failed:", err);
          });
      }
      return;
    }
    if (!contextCells.length) return;
    if (!quality.contextBuildingsEnabled) {
      if (lastEnabled !== false) {
        contextGroup.visible = false;
        for (const cell of contextCells) {
          if (cell.visible) {
            cell.visible = false;
            if (!cell.sharedGroup) cell.group.visible = false;
            for (const m of cell.meshes) m.visible = false;
          }
        }
        lastEnabled = false;
        lastMaxDist = null;
        lastCamX = NaN;
        lastCamZ = NaN;
      }
      return;
    }

    if (lastEnabled !== true) {
      contextGroup.visible = true;
      for (const cell of contextCells) {
        if (cell.sharedGroup) cell.group.visible = true;
      }
      lastEnabled = true;
    }

    const maxDist = quality.contextBuildingsDistance;
    if (!Number.isFinite(maxDist)) {
      if (lastMaxDist !== Infinity) {
        for (const cell of contextCells) {
          if (!cell.visible) {
            cell.visible = true;
            if (!cell.sharedGroup) cell.group.visible = true;
            for (const m of cell.meshes) m.visible = true;
          }
        }
        lastMaxDist = Infinity;
      }
      return;
    }

    const camX = camera.position.x;
    const camZ = camera.position.z;
    if (lastMaxDist === maxDist && Math.abs(camX - lastCamX) < 1 && Math.abs(camZ - lastCamZ) < 1) return;
    lastMaxDist = maxDist;
    lastCamX = camX;
    lastCamZ = camZ;

    for (const cell of contextCells) {
      const dx = cell.cx - camX;
      const dz = cell.cz - camZ;
      const limit = maxDist + cell.radiusXZ;
      const vis = dx * dx + dz * dz <= limit * limit;
      if (cell.visible !== vis) {
        cell.visible = vis;
        if (!cell.sharedGroup) cell.group.visible = vis;
        for (const m of cell.meshes) m.visible = vis;
      }
    }
  }

  return {
    contextGroup,
    contextCells,
    isBuilt: () => built,
    build,
    updateContextBuildings,
  };
}
