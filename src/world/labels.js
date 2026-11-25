import * as T from "three";
import { byId, mix, vector } from "../core/utils.js";
import { ground } from "./grids.js";

// The readout changes on every camera frame. Only touch the DOM when a value changes, and set
// the compass angle on the compass itself so the style change does not invalidate the whole UI.
const bearingDirection = new T.Vector3();

export function createReadout() {
  return {
    bearing: null,
    angle: null,
    altitude: null,
    bearingNode: byId("bearing"),
    altitudeNode: byId("altitude"),
    compass: document.querySelector(".compass"),
  };
}

let defaultReadout = null;

export function updateBearing(camera, readout = (defaultReadout ??= createReadout())) {
  camera.getWorldDirection(bearingDirection);
  const degrees = (Math.atan2(bearingDirection.x, -bearingDirection.z) * 180) / Math.PI;
  const bearing = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"][Math.round((degrees + 360) / 45) % 8];
  const angle = -degrees + "deg";
  const altitude = Math.round(camera.position.y + 1200);
  if (bearing !== readout.bearing) readout.bearingNode.textContent = readout.bearing = bearing;
  if (angle !== readout.angle) readout.compass.style.setProperty("--bearing", (readout.angle = angle));
  if (altitude !== readout.altitude) {
    readout.altitude = altitude;
    readout.altitudeNode.textContent = altitude.toLocaleString("fr-FR") + " M · CAMÉRA";
  }
}

export function setupGeographicLabels({ geo, camera, stage, stageLayout }) {
  const layer = byId("geographic-labels");
  const ns = "http://www.w3.org/2000/svg";
  const svg = (tag, attributes) => {
    const node = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  };
  const selected = { places: false, peaks: false };
  const measure = document.createElement("canvas").getContext("2d");
  measure.font = "600 13px system-ui";
  const labels = Object.entries(geo.toponyms).flatMap(([kind, items]) =>
    items.map(([name, x, z, rank]) => {
      const altitude = ground(x, z);
      const group = svg("g", { class: kind, "data-name": name, visibility: "hidden" });
      const line = svg("line", { x1: 0, x2: 0, y2: 0 });
      const dot = svg("circle", { r: 2.65 });
      const title = svg("text", { "text-anchor": "middle" });
      title.textContent = name;
      group.append(line, dot, title);
      layer.append(group);
      return {
        name,
        kind,
        rank,
        group,
        line,
        title,
        width: measure.measureText(name).width + 17,
        foot: vector(x, altitude + (kind === "peaks" ? 2.5 : 1.4), z),
      };
    })
  );
  const point = new T.Vector3();
  const shown = new Set();

  function terrainVisible(foot, isPeak) {
    const eye = camera.position;
    const span = Math.hypot(eye.x - foot.x, eye.z - foot.z);
    if (span < 12) return true;
    const last = span - (isPeak ? Math.min(62, span * 0.02) : 7);
    const first = Math.min(11, span * 0.2);
    const margin = isPeak ? Math.min(20, span * 0.00065 + 1) : Math.min(7, span * 0.00055 + 0.7);
    for (let d = first; d < last; d += Math.min(58, Math.max(4, d * 0.026, (span - d) * 0.0055))) {
      const t = d / span;
      const x = mix(eye.x, foot.x, t);
      const z = mix(eye.z, foot.z, t);
      const y = mix(eye.y, foot.y, t);
      if (ground(x, z) > y + margin) return false;
    }
    return true;
  }

  function draw() {
    if (!selected.places && !selected.peaks) {
      for (const item of shown) item.group.setAttribute("visibility", "hidden");
      shown.clear();
      return;
    }
    const { w, h } = stageLayout;
    const compact = w < 650;
    const minY = compact ? 150 : 104;
    const maxY = h - (compact ? 95 : 94);
    if (!stageLayout.boxes) {
      const bounds = stage.getBoundingClientRect();
      stageLayout.boxes = [...stage.querySelectorAll(".hero h1,.hero .kicker,.hero .coords,.readout,.geography-controls")].flatMap(
        (node) => {
          const r = node.getBoundingClientRect();
          return r.width && r.height
            ? [
                {
                  left: r.left - bounds.left - 9,
                  right: r.right - bounds.left + 9,
                  top: r.top - bounds.top - 6,
                  bottom: r.bottom - bounds.top + 6,
                },
              ]
            : [];
        }
      );
    }
    const uiBoxes = stageLayout.boxes;
    const candidates = [];
    for (const item of labels) {
      if (!selected[item.kind]) continue;
      const distance = camera.position.distanceTo(item.foot);
      if (distance < (item.kind === "places" ? 35 : 130)) continue;
      point.copy(item.foot).project(camera);
      // Keep points between the near and far planes (and in front of the camera).
      if (camera.reversedDepth ? point.z <= 0 || point.z >= 1 : point.z <= -1 || point.z >= 1) continue;
      const x = ((point.x + 1) * w) / 2;
      const y = ((1 - point.y) * h) / 2;
      if (x < item.width / 2 + 8 || x > w - item.width / 2 - 8 || y < minY || y > maxY) continue;
      const priority = item.rank + Math.log2(1 + distance / 800) * 0.29;
      candidates.push({ item, x, y, priority });
    }
    candidates.sort((a, b) => a.priority - b.priority);
    const next = new Set();
    const boxes = [...uiBoxes];
    const counts = { places: 0, peaks: 0 };
    const limit = compact ? 6 : 13;
    for (const { item, x, y } of candidates) {
      if (counts[item.kind] >= limit) continue;
      const left = x - item.width / 2;
      const right = x + item.width / 2;
      const lift = [30, 52, 74].find((height) => {
        const top = y - height - 16;
        const bottom = y - height + 5;
        return top >= minY && !boxes.some((b) => left < b.right && right > b.left && top < b.bottom && bottom > b.top);
      });
      if (!lift || !terrainVisible(item.foot, item.kind === "peaks")) continue;
      item.group.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
      item.line.setAttribute("y1", 3 - lift);
      item.title.setAttribute("y", -lift);
      item.group.setAttribute("visibility", "visible");
      next.add(item);
      counts[item.kind]++;
      boxes.push({ left, right, top: y - lift - 16, bottom: y - lift + 5 });
    }
    for (const item of shown) if (!next.has(item)) item.group.setAttribute("visibility", "hidden");
    shown.clear();
    for (const item of next) shown.add(item);
  }

  for (const kind of Object.keys(selected)) {
    const button = byId("show-" + kind);
    button.disabled = false;
    button.addEventListener("click", () => {
      selected[kind] = !selected[kind];
      button.setAttribute("aria-pressed", String(selected[kind]));
      draw();
    });
  }
  return draw;
}
