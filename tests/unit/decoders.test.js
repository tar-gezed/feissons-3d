import { describe, expect, it } from "vitest";
import { decodeGradBytes } from "../../src/world/terrainMath.js";
import {
  parseBuildingsHeader,
  parseBuildingsNear0,
  parseBuildingsNear1,
} from "../../src/world/grids.js";
import { decodeTreesAndCanopy } from "../../src/workers/forestWorker.js";

function encodeGrad(vals, w, h) {
  const n = w * h;
  const out = new Uint8Array(n * 2);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const idx = j * w + i;
      const west = i > 0 ? vals[j * w + (i - 1)] : 0;
      const north = j > 0 ? vals[(j - 1) * w + i] : 0;
      const nw = i > 0 && j > 0 ? vals[(j - 1) * w + (i - 1)] : 0;
      const pred = j === 0 ? west : i === 0 ? north : west + north - nw;
      let s = (vals[idx] - pred) & 0xffff;
      if (s >= 32768) s -= 65536;
      const zz = ((s << 1) ^ (s >> 15)) & 0xffff;
      out[idx] = zz & 0xff;
      out[n + idx] = (zz >> 8) & 0xff;
    }
  }
  return out;
}

describe("binary decoders", () => {
  it("decodes 2-plane grad terrain grids losslessly", () => {
    const w = 4;
    const h = 3;
    const scale = 10;
    const offset = 1250;
    const rawVals = [
      12500, 12512, 12530, 12515,
      12540, 12555, 12572, 12560,
      12585, 12600, 12625, 12610,
    ];
    const encoded = encodeGrad(rawVals, w, h);
    const heights = decodeGradBytes(encoded, { w, h, scale, offset });
    expect(heights).toBeInstanceOf(Float32Array);
    expect(heights.length).toBe(w * h);
    for (let i = 0; i < rawVals.length; i++) {
      expect(heights[i]).toBeCloseTo(rawVals[i] / scale - offset, 4);
    }
  });

  it("parses buildings.bin v2 near=1 and quantized near=0 records", () => {
    const buf = new ArrayBuffer(256);
    const view = new DataView(buf);
    const bytes = new Uint8Array(buf);

    // Header (24 B)
    bytes.set([0x46, 0x42, 0x4c, 0x44], 0); // "FBLD"
    view.setUint32(4, 2, true);
    view.setUint32(8, 1, true); // near1Count
    view.setUint32(12, 1, true); // near0Count

    let pos = 24;
    // Near=1 record: flags (near=1, style=2, landmark=1 church -> 1 | (2<<1) | (1<<3) = 13)
    bytes[pos] = 13;
    bytes[pos + 1] = 200;
    bytes[pos + 2] = 180;
    bytes[pos + 3] = 160;
    view.setFloat32(pos + 4, 42.5, true); // base
    view.setFloat32(pos + 8, 1, true); // axisX
    view.setFloat32(pos + 12, 0, true); // axisZ
    bytes[pos + 16] = 1; // ringCount
    bytes[pos + 17] = 3; // fidLen
    pos += 18;
    bytes.set([0x42, 0x30, 0x31], pos); // "B01"
    pos += 3;
    view.setUint16(pos, 3, true); // nPts
    pos += 2;
    for (const [x, z, y] of [
      [0, 0, 50],
      [4, 0, 50],
      [4, 4, 52],
    ]) {
      view.setFloat32(pos, x, true);
      view.setFloat32(pos + 4, z, true);
      view.setFloat32(pos + 8, y, true);
      pos += 12;
    }
    view.setUint16(pos, 3, true); // nVerts
    view.setUint16(pos + 2, 1, true); // nTris
    pos += 4;
    for (const [x, z, y] of [
      [0, 0, 50],
      [4, 0, 50],
      [4, 4, 52],
    ]) {
      view.setFloat32(pos, x, true);
      view.setFloat32(pos + 4, z, true);
      view.setFloat32(pos + 8, y, true);
      pos += 12;
    }
    view.setUint16(pos, 0, true);
    view.setUint16(pos + 2, 1, true);
    view.setUint16(pos + 4, 2, true);
    pos += 6;

    const near1ByteLength = pos - 24;
    const near0Start = pos;
    // Near=0 record
    bytes[pos] = 1 << 1; // style=1
    bytes[pos + 1] = 120;
    bytes[pos + 2] = 130;
    bytes[pos + 3] = 140;
    view.setFloat32(pos + 4, 100.0, true); // base
    view.setFloat32(pos + 8, 500.0, true); // ox
    view.setFloat32(pos + 12, -200.0, true); // oz
    view.setInt16(pos + 16, 32767, true); // axisX
    view.setInt16(pos + 18, 0, true); // axisZ
    bytes[pos + 20] = 1; // ringCount
    pos += 21;
    view.setUint16(pos, 3, true); // nPts
    pos += 2;
    for (const [qx, qz, qy] of [
      [0, 0, 500],
      [300, 0, 500],
      [300, 400, 600],
    ]) {
      view.setInt16(pos, qx, true);
      view.setInt16(pos + 2, qz, true);
      view.setInt16(pos + 4, qy, true);
      pos += 6;
    }
    view.setUint16(pos, 0, true); // nVerts
    view.setUint16(pos + 2, 0, true); // nTris
    pos += 4;

    const near0ByteLength = pos - near0Start;
    view.setUint32(16, near1ByteLength, true);
    view.setUint32(20, near0ByteLength, true);

    const exactBuf = buf.slice(0, pos);
    const hdr = parseBuildingsHeader(exactBuf);
    expect(hdr).toEqual({
      version: 2,
      near1Count: 1,
      near0Count: 1,
      near1ByteLength,
      near0ByteLength,
    });

    const n1 = parseBuildingsNear1(exactBuf, hdr);
    expect(n1).toHaveLength(1);
    expect(n1[0][2]).toBeCloseTo(42.5);
    expect(n1[0][4]).toBe(2);
    expect(n1[0][5]).toBe(1);
    expect(n1[0][6]).toBe("church");
    expect(n1[0][8]).toBe("B01");

    const n0 = parseBuildingsNear0(exactBuf, hdr, 0.01);
    expect(n0).toHaveLength(1);
    expect(n0[0][0][0][2]).toEqual([503, -196, 106]);
    expect(n0[0][5]).toBe(0);
    expect(n0[0][8]).toBe("");
  });

  it("decodes trees.bin and tree-canopy.bin quantized buffers", () => {
    const treesBuf = new ArrayBuffer(12);
    const tView = new DataView(treesBuf);
    const tBytes = new Uint8Array(treesBuf);
    tView.setInt16(0, 100, true);
    tView.setInt16(2, -200, true);
    tBytes[4] = 50;
    tBytes[5] = 1;
    tView.setInt16(6, 0, true);
    tView.setInt16(8, 0, true);
    tBytes[10] = 10;
    tBytes[11] = 2;

    const canopyBuf = new ArrayBuffer(8);
    const cView = new DataView(canopyBuf);
    const cBytes = new Uint8Array(canopyBuf);
    cView.setUint32(0, 1, true);
    cBytes[4] = 42;
    cBytes[5] = 35;
    cView.setInt16(6, 15708, true);

    const trees = decodeTreesAndCanopy(
      treesBuf,
      { count: 2, xOffset: 10, zOffset: -20, xzScale: 0.5, hMin: 2, hScale: 0.25 },
      canopyBuf,
      { count: 1, diameterScale: 0.1, bearingScale: 1e-4 }
    );
    expect(trees[0]).toEqual([60, -120, 14.5, 1]);
    expect(trees[1][0]).toBe(10);
    expect(trees[1][1]).toBe(-20);
    expect(trees[1][2]).toBe(4.5);
    expect(trees[1][3]).toBe(2);
    expect(trees[1][4]).toBeCloseTo(4.2, 5);
    expect(trees[1][5]).toBeCloseTo(3.5, 5);
    expect(trees[1][6]).toBeCloseTo(1.5708, 4);
  });
});
