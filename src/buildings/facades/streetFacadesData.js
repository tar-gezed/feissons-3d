import { louvredHouseWalls } from "../landmarks/louvredHouse.js";
import { stoneHouseWalls } from "../landmarks/stoneHouse.js";
import { greenHouseWalls } from "../landmarks/greenHouse.js";
import { chaletWalls } from "../landmarks/villardChalet.js";
import { toolShedWalls } from "../landmarks/toolShed.js";
import { rowEndWalls } from "../landmarks/villardCorner.js";
import { laneChaletWalls } from "../landmarks/laneChalet.js";
import { hayBarnWalls } from "../landmarks/hayBarn.js";
import { boardedHouseWalls } from "../landmarks/boardedHouse.js";
import { terraceHouseWalls } from "../landmarks/terraceHouse.js";
import { villardRowWalls } from "../landmarks/villardRow.js";
import { roadBarnWalls } from "../landmarks/roadBarn.js";
import { balconyHouseWalls } from "../landmarks/balconyHouse.js";
import { porchHouseWalls } from "../landmarks/porchHouse.js";
import { doubleHouseWalls } from "../landmarks/doubleHouse.js";
import { roadShedWalls } from "../landmarks/roadShed.js";

// Distance along the southwest wall of the lower Villard barn, opening radius, spring and rise.
export const streetFacades = {
  BATIMENT0000000216583839:{number:1, wall:0xe3cdba, wood:0xb27449, split:-10.23,
    stretches:(e,i)=>i===0?[{to:99,bands:[[-11.15,"plaster",0xe6e1d8],[99,"timber",0xb27449]]}]:i===1?[{to:1.73,bands:[[-11.15,"plaster",0xe6e1d8],[99,"timber",0xb27449]]},{to:99,bands:[[-12.7,"plaster",0xe6e1d8],[99,"timber",0xb27449]]}]:null, overhang:.94},
  BATIMENT0000000216583894:{number:7, wall:0xc3c1ba, plainFoot:true, wallOf:e=>e.normal[1]>.8?0xefe9d8:0xc3c1ba, wood:0xc29463, split:60.41, overhang:.83},
  BATIMENT0000000216583863:{number:32, wall:0xf7f5ee, wood:0xd8924f, split:49.56, overhang:.80},
  // JEnTYS / m0DXS1 (2024): grey rubble walls, the upper part of the road front boarded in grey
  // weathered planks (no concrete block).
  BATIMENT0000000216583834:{number:26, masonry:()=>true, block:e=>e.normal[1]<-.5, stone:0xb8b6ae, wood:0x9e9a8e, split:e=>e.normal[1]<-.5?0:-12.2, roof:0xa8adae, overhang:.61},
  BATIMENT0000000216583836:{number:27, stretches:toolShedWalls, block:true, stone:0xacaaa0, wood:0x8a5940, split:e=>e.normal[0]<-.9?-21:e.normal[1]>.9?-26.45:-24.52, roof:0x939ba0},
  BATIMENT0000000216583879:{number:37, wood:0x96603f, floor:-27.11, split:-27.11, roof:0x606669, overhang:.46},
  BATIMENT0000000216583883:{number:38, stretches:roadBarnWalls, masonry:true, stone:0xa89e8c, wood:0xb3ad9f, split:52.2, plainRoof:true},
  BATIMENT0000000216586881:{number:46, stretches:stoneHouseWalls, stone:0xa9afb6, wood:0x9d9388, plainRoof:true},
  BATIMENT0000000216586918:{number:51, wall:0xdcc48c, wood:0x92735c, split:e=>e.normal[0]<-.85?91.60:96.45, roof:0x9a7f69, overhang:.61},
  BATIMENT0000000216586929:{number:54, wall:0xc2ad97, wood:0xa26a4a, split:73.19, roof:0x8a8882, overhang:.93, horizontal:true},
  BATIMENT0000000216583882:{number:62, masonry:false, limed:true, wall:0xcdbd9c, wood:0x927456, split:e=>e.normal[1]<-.90?54.70:56.52, roof:0x909797},
  BATIMENT0000000216583913:{number:65, floor:-2.62, wall:0xdcd1bf, roof:0x524d49},
  BATIMENT0000000216583914:{number:132, plainRoof:true},
  BATIMENT0000000129537822:{number:74, wall:0xe7dbca, wood:0x89614b, split:43.65, roof:0x67696a, overhang:.77},
  BATIMENT0000000216583893:{number:76, plainFoot:true, wall:0xe6dacc, wood:0x71503c, split:43.88, roof:0x7b7d80, overhang:.74},
  BATIMENT0000000216586880:{number:144, stretches:louvredHouseWalls, wood:0xb8714c, plainRoof:true},
  BATIMENT0000000216586892:{number:47,wall:0xaea392,stone:0xaba293,wood:0x8a7866,
    split:74.14,masonry:()=>true,plainRoof:true},
  BATIMENT0000000216586893:{number:17,stretches:(e,i)=>i===9||i===10?[{to:i===10?4.6:99,bands:[[99,"masonry",0xb3a593]]},{to:99,bands:[[74.7,"limed",0xbdaa94],[99,"masonry",0xb3a593]]}]:i===11||i===12?[{to:99,bands:[[74.7,"limed",0xbdaa94],[99,"masonry",0xb3a593]]}]:null,
    wall:0xb0a594,stone:0xada290,wood:0x8e7f70,
    split:(e,i)=>i>=5&&i<=8?77.78:i>=9&&i<=12?99.0:i<=4?78.68:i===15?73.4:77.06,masonry:()=>true,plainRoof:true},
  BATIMENT0000000216583830:{number:115,wall:0xb9bcb2,stone:0xabaeaa,block:true,roof:0xb0bdba,plainRoof:true},
  BATIMENT0000000216583831:{number:116,wall:0xc2bdb1,stone:0xb7b8af,block:true,split:40,plainRoof:true},
  BATIMENT0000000216583923:{number:137,wall:0xc5beb0,stone:0xb4b3ac,wood:0x957153,
    split:99,block:true,roof:0x6c7473,roofType:"zinc",plainRoof:true},
  BATIMENT0000000216583892:{number:6, stretches:porchHouseWalls, wall:0xbcb1a8, stone:0xb6ad9f, wood:0x978b80, plainRoof:true},
  BATIMENT0000000216586883:{number:93, wall:0xd8d4c4, wood:0x927458, roof:0x7d8993,
    split:e=>(e.a[0]+e.b[0])*.5> -194?71.50:70.51},
  BATIMENT0000000216586912:{number:92, wall:0x989b91, stone:0x9da1a2, roof:0x88948d, fascia:0xc3c8bd, block:true, roofType:"rustedZinc", plainRoof:true},
  BATIMENT0000000216586909:{number:95, wall:0xdbd0bc, stone:0xb5a89a, wood:0x7d6552, roof:0x9da7a5, split:72.05, plainRoof:true},
  BATIMENT0000000216586907:{number:78, stretches:doubleHouseWalls, wall:0x8f8d84, stone:0x99948a, wood:0x5a3d30, roof:0x9ba09a, split:72.2, plainRoof:true},
  BATIMENT0000000216583915:{number:88, wall:0xa59f93, stone:0x9f998e, wood:0x74503b, masonry:true, split:35.62, roof:0x68757a, plainRoof:true},
  BATIMENT0000000216586915:{number:96, wall:0xf0eade, stone:0xb6a99b, wood:0xa0684c, masonry:false, split:73.95, plainRoof:true},
  BATIMENT0000000216586910:{number:173, stretches:roadShedWalls, wall:0xb4ab98, wood:0x7a6c5e, roof:0x9da6a5, roofType:"zinc", split:e=>e.normal[0]<-.50?66.87:66.05, plainRoof:true},
  BATIMENT0000000216583881:{number:126, wall:0xdac7a4, stone:0xd5c6a8, wood:0x87694f, roof:0x839096,
    masonry:false, limed:e=>e.normal[1]<.66, split:e=>e.normal[1]<-.78?55.36:e.normal[1]>.74?52.48:54.31, plainRoof:true},
  BATIMENT0000000012689474:{number:111, wall:0xb5ab98, stone:0xa89d8c, wood:0x87745f, roof:0xa1adac,
    split:5.61, roofType:"zinc", plainRoof:true},
  BATIMENT0000002244653928:{number:102, wall:0xd7cbb8, stone:0xb4aa96, wood:0xdc9a68, roof:0x788487,
    floor:72.64, split:72.64, horizontal:true, fascia:0xb6bdba, plainRoof:true},
  BATIMENT0000000012689462:{number:110, wall:0xbdb19e, stone:0xa59a89, wood:0x91705a, roof:0xa08b7a,
    split:72.27, roofType:"rustedZinc", plainRoof:true},
  BATIMENT0000000012689500:{number:113, wall:0xc9beaa, stone:0xa99b86, wood:0x795b45, roof:0x777f84,
    masonry:false, split:92.91, plainRoof:true},
  BATIMENT0000002223236623:{number:155,wall:0xa69b87,stone:0xaca898,wood:0x95765b,
    split:34.04,roofType:"zinc",roof:0x788087,plainRoof:true},
  BATIMENT0000000216586895:{number:48, wall:0x7d5d43, stone:0x8d8a84, wood:0x7a5a40, split:59.0, masonry:()=>false,
    roof:0x4b4f52, roofType:"zinc", plainRoof:true,
    // White corrugated sheets under the boards of the lane side (MMMds5, yUX9ug).
    stretches:e=>e.normal[0]>.8?[{to:99, bands:[[62.3,"zinc",0xf4f6f4,true],[99,"timber",0x93583c]]}]:[{to:99, bands:[[99,"timber",0x86705a]]}]},
  BATIMENT0000000216586906:{number:94, aged:true, wall:0xa9a8a1, stone:0xa79f90, wood:0x8a5c3c, masonry:()=>false, split:70.6, plainRoof:true},
  // Le Tredard (gite 73G113117): Gites de France Savoie listing photos and Street View VZtcjb (2024).
  BATIMENT0000000295082984:{number:24, wall:0xe9e5dc, stone:0xd8d5cd, wood:0xa36a40, roof:0x4d5256, masonry:true},
  BATIMENT0000000216586924:{number:97, wall:0xe6dcc0, stone:0xb2ab9c, wood:0x8a5f40, masonry:()=>false, split:78.6,
    roof:0x6f5d50, roofType:"slate", plainRoof:true},
  // Roof colours checked on the Savoie PCRS 5 cm for buildings without Street View coverage.
  BATIMENT0000000216586903:{number:20, wall:0xc0aa91, wood:0x876048, roof:0xc3c6c3, roofType:"zinc"},
  BATIMENT0000000012689456:{number:109, wall:0xb9b2a3, roof:0xc8cbc8, roofType:"zinc"},
  BATIMENT0000000216583880:{number:165, wall:0xd9c7b1, wood:0x8f5d3f, roof:0xa3abaf, roofType:"zinc"},
  BATIMENT0000000216586872:{number:66, wall:0xb8aa95, wood:0x745544, roof:0xc0c5c6, roofType:"zinc"},
  BATIMENT0000000216586871:{number:91, wall:0xbdab94, wood:0x755a45, roof:0xc0c5c6, roofType:"zinc"},
  BATIMENT0000002331805692:{number:104, wall:0xb9b2a3, wood:0x7a6048, roof:0x8c9ca6, roofType:"zinc"},
  BATIMENT0000000216583896:{number:129, wall:0xd7b592, stone:0xb7ab98, wood:0x664a3b, masonry:()=>false, plainFoot:true,
    // One ochre render all round: the south front only looks cream on the photos taken into the
    // sun (tD2nWTwU shows its shaded strips). Dark boards on the west wall (l5l04WEE, cBqVvCkF, Oct. 2024) and on the school side, above the porch (n21lfl, LqfyHsav).
    boarded:e=>e.normal[0]<-.8?(e.len>7?[1.36,5.36,56.28]:[0,0,99]):e.normal[0]>.8?(e.len>6?[0,5.55,57.04]:[0,0,99]):null,
    split:e=>e.normal[1]>.59?61.42:66},
  BATIMENT0000000334738770:{number:72, wall:0xeeede8, stone:0xb9b4a8, wood:0xb27c4b, split:54.9, roof:0x4d5358, overhang:.8, plainRoof:true},
  BATIMENT0000000216583889:{number:63,wall:0xb4a391,stone:0xaaa18e,wood:0x7a5445,
    split:46.62,masonry:()=>true,roofType:"zinc",roof:0x929595,plainRoof:true},
  BATIMENT0000000216583925:{number:10,wall:0xb5aa94,stone:0xa79f8b,wood:0x857869,
    split:46.78,masonry:()=>true,roofType:"rustedZinc",roof:0xa49a90,plainRoof:true},
  BATIMENT0000000216583921:{number:9,stretches:hayBarnWalls,wall:0xd8cfb8,stone:0xbcb29a,wood:0x91735c,
    split:47.72,masonry:()=>true,plainRoof:true},
  BATIMENT0000000216583922:{number:136,stretches:hayBarnWalls,wall:0xc4baa4,stone:0xb4ad9b,wood:0x8d755d,
    split:46.24,masonry:()=>true,plainRoof:true,roof:0x8a6456},
  BATIMENT0000000216583926:{number:169,wall:0xf0dc9c,stone:0xb7b3a2,wood:0x9d7254,
    split:(e,i)=>i===4?53.33:i===1||i===0?52.75:i===7?53.13:53.54,
    masonry:()=>false,roofType:"zinc",roof:0x787f7e,plainRoof:true},
  // btpzFrHl / hFeHvlpE / tD2nWTwU (2024): grey-mauve painted horizontal boards on a rubble base.
  BATIMENT0000000216583890:{number:4,wall:0xc5bbab,stone:0xa9a59b,wood:0xc9ab99,
    split:(e,i)=>i===3?50.45:i>=4?50.95:i===0?49.85:50.55,
    floor:(e,i)=>i===1||i===2?50.55:undefined,
    horizontal:true,masonry:()=>true,roofType:"zinc",roof:0x6f7c82,plainRoof:true},
  BATIMENT0000000216583936:{number:141,wall:0xcfccc4,stone:0xc6c3ba,block:()=>true,masonry:()=>false,plainRoof:true},
  BATIMENT0000000216586908:{number:150,wall:0xa7a69f,stone:0xa79d88,wood:0x6f6053,
    split:69.93,masonry:()=>false,roofType:"zinc",roof:0x8c9493,plainRoof:true},
  BATIMENT0000000216586904:{number:172,stretches:balconyHouseWalls,wall:0x948b7d,stone:0xa7a087,wood:0x8b8375,
    split:(e,i)=>i<2?74.29:i===2?73.83:80.0,masonry:()=>false,roofType:"zinc",roof:0x909393,plainRoof:true},
  BATIMENT0000000216586925:{number:175,wall:0xd5cdb8,stone:0xa6a08e,wood:0x827764,
    split:(e,i)=>i===0?71.25:70.97,masonry:(e,i)=>i===0||i===3,roofType:"zinc",roof:0x8f9392,plainRoof:true},
  // lALM4H / jFlrzw (2024): the road wall is grey lime render worn to "pierre vue" over rubble.
  BATIMENT0000000216586926:{number:22,wall:0xf1eee6,stone:0xb29d80,wood:0x8f7663,
    split:(e,i)=>i===4?70.42:i===7?72.15:i===8?72.98:i===9?71.01:70.93,
    masonry:(e,i)=>i===0||i===7||i===8||i===9,roofType:"zinc",roof:0x8f9693,plainRoof:true},
  // cxYDtN / 2NwsE4 (2024): a recent chalet clad in fresh orange larch from the ground to the eaves.
  BATIMENT0000000334738780:{number:73,wall:0xc6b8a0,stone:0xa49a84,wood:0xcca486,
    split:()=>66.0,masonry:()=>false,roofType:"zinc",roof:0x929798,plainRoof:true},
  BATIMENT0000000216586927:{number:153,wall:0xe0d8c7,stone:0xb0a492,wood:0x80705a,
    split:(e,i)=>i>=5?75.69:74.80,masonry:()=>false,roofType:"zinc",roof:0x888d8b,plainRoof:true},
  BATIMENT0000000216586911:{number:174,wall:0xf4f2ec,stone:0xbdb5a4,wood:0x6e4a36,plainFoot:true,
    split:(e,i)=>i===4||i===5?68.45:69.42,masonry:()=>false,roofType:"zinc",roof:0x9fa4a5,plainRoof:true},
  BATIMENT0000000129537800:{number:59,wall:0xbcb29a,stone:0xa79f8a,wood:0x8c7158,
    split:65.36,masonry:()=>true,roofType:"zinc",roof:0x757e7d,plainRoof:true},
  BATIMENT0000000216586894:{number:147,wall:0xe9e7e0,stone:0xc4c4c0,wood:0x95573a,
    split:(e,i)=>i>=4?78.26:i===1||i===2?78.2:77.45,masonry:()=>false,horizontal:true,roofType:"zinc",plainRoof:true},
  BATIMENT0000000216586886:{number:70,wall:0xb8b2a3,stone:0xa49e92,wood:0x75604a,
    split:(e,i)=>i===2?69.72:i>=3?67.75:67.11,masonry:()=>false,roofType:"zinc",plainRoof:true},
  BATIMENT0000000216586885:{number:15,wall:0xb6b2a1,stone:0xa49e8e,wood:0x7d654f,
    split:(e,i)=>i===1?66.34:68.55,masonry:()=>false,roofType:"zinc",plainRoof:true},
  BATIMENT0000002223236621:{number:58,wall:0xbbae9a,stone:0xb4a994,wood:0xcf8a68,
    split:59.12,horizontal:true,masonry:()=>true,roof:0x747d83,plainRoof:true},
  BATIMENT0000000216583920:{number:135,wall:0xd5cab7,stone:0xb2ad9b,wood:0x8d6850,
    split:(e,i)=>i===0?40.83:i===1||i===2?40.52:41.63,masonry:(e,i)=>i<=2,
    roofType:"zinc",roof:0x747b7f,plainRoof:true},
  // 34: ZxNbo3 (Oct. 2024) shows a cool blue-grey roughcast above the white plinth, not beige.
  BATIMENT0000000216583873:{number:34,wall:0x8e918e,stone:0xb9b2a1,wood:0x76543c,
    split:(e,i)=>i===2||i===3?50.95:i===4?51.19:51.03,masonry:()=>false,
    roofType:"zinc",roof:0x828b8b,plainRoof:true},
  BATIMENT0000000216583872:{number:124,wall:0x9a9b94,stone:0xb8b2a2,wood:0x76543c,
    split:50.22,roofType:"zinc",roof:0x8b8d87,plainRoof:true},
  BATIMENT0000000216583927:{number:11, stretches:laneChaletWalls, wall:0xbdb5a4, stone:0xbdb5a4, wood:0x5c4334, split:9, plainRoof:true},
  BATIMENT0000000216583897:{number:39,wall:0xc3bcb0,plainRoof:true},
  BATIMENT0000000216583905:{number:41, stretches:(e,i)=>villardRowWalls(e)??rowEndWalls(e)??chaletWalls(e,i), wall:0xcbc6bc, stone:0xa39d91, wood:0x74533f,
    masonry:(e,i)=>i===25||i===26||e.normal[0]>.58, split:(e,i)=>i===26?-19.66:-19.8,
    plainRoof:true},
  BATIMENT0000000216583840:{number:28, stretches:greenHouseWalls, wall:0xd6d1c6, stone:0xaaa595, wood:0x7d5644,
    split:-15.25,
    masonry:(e,i)=>i>=7&&i<=13,plainRoof:true},
  BATIMENT0000000216583833:{number:159, stretches:terraceHouseWalls, wall:0xc6c4bc, stone:0xa7a196, wood:0x9a8367, split:-7.8, plainRoof:true},
  BATIMENT0000000216583899:{number:130, stretches:boardedHouseWalls, wall:0xc6bfae, stone:0xaea698, wood:0xa8754f,
    split:(e,i)=>i===7?-3.22:i===9?-3.16:i===4?-1.82:i===3?-3.48:i===8?-5.85:-2.45,
    masonry:(e,i)=>i===4||i===8||i===9, plainRoof:true},
  BATIMENT0000000216583935:{number:45,wall:0xc1bbae,wood:0x847260,split:62.58,horizontal:true,
    roof:0x465156,roofType:"zinc",masonry:false,plainRoof:true},
  BATIMENT0000000216583933:{number:44, wall:0xad9b85, stone:0xa69b85, wood:0x8c7058,
    masonry:()=>true, split:-16.09, plainRoof:true},
  BATIMENT0000000216583832:{number:117, wall:0xa29d8d, stone:0xa3a18e, wood:0x8c7864, roof:0x869491,
    masonry:()=>true, split:e=>e.normal[0]>.48&&e.normal[1]<-.45?-15.35:-15.58, roofType:"zinc", plainRoof:true},
  BATIMENT0000000216583866:{number:122, wall:0xd6c4a7, stone:0xb0a28b, wood:0x825e45, roof:0x6f8188,
    split:e=>e.normal[0]>.35&&e.normal[1]<-.86?67.16:65.14, roofType:"zinc", plainRoof:true}
};
