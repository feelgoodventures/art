// Builds a tiny 3D file (.glb) of one or more canvases at their real size, for the phone's AR
// viewer. Each canvas is a thin box (about 1.2" deep, dark edges) with the painting on the front.
// The front faces +Z and the back sits at z = 0, which is what "hang on a wall" expects.

export type GlbPiece = {
  /** JPEG of the painting. */
  jpeg: ArrayBuffer;
  /** Real size in meters. */
  width: number;
  height: number;
  /** Center position in meters (gallery wall), y up. */
  x?: number;
  y?: number;
};

const DEPTH = 0.03;

type Prim = { positions: number[]; normals: number[]; uvs?: number[]; indices: number[] };

function quad(p: Prim, corners: number[][], n: number[], uv?: number[][]) {
  const base = p.positions.length / 3;
  for (let i = 0; i < 4; i++) {
    p.positions.push(...corners[i]);
    p.normals.push(...n);
    if (uv && p.uvs) p.uvs.push(...uv[i]);
  }
  p.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function pieceGeometry(w: number, h: number, cx: number, cy: number): { front: Prim; edge: Prim } {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = 0, z1 = DEPTH;
  const front: Prim = { positions: [], normals: [], uvs: [], indices: [] };
  // glTF pictures start at the top-left, so the top of the canvas gets v = 0.
  quad(front, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[0, 1], [1, 1], [1, 0], [0, 0]]);
  const edge: Prim = { positions: [], normals: [], indices: [] };
  quad(edge, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1]); // back
  quad(edge, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0]); // top
  quad(edge, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]); // bottom
  quad(edge, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]); // left
  quad(edge, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]); // right
  return { front, edge };
}

export function buildGlb(pieces: GlbPiece[]): Blob {
  const chunks: Uint8Array[] = [];
  let length = 0;
  const bufferViews: Record<string, unknown>[] = [];
  const accessors: Record<string, unknown>[] = [];

  const addView = (bytes: Uint8Array, target?: number) => {
    const pad = (4 - (length % 4)) % 4;
    if (pad) { chunks.push(new Uint8Array(pad)); length += pad; }
    const view: Record<string, unknown> = { buffer: 0, byteOffset: length, byteLength: bytes.byteLength };
    if (target) view.target = target;
    chunks.push(bytes);
    length += bytes.byteLength;
    bufferViews.push(view);
    return bufferViews.length - 1;
  };
  const addFloats = (values: number[], type: "VEC2" | "VEC3", withBounds = false) => {
    const arr = new Float32Array(values);
    const view = addView(new Uint8Array(arr.buffer), 34962);
    const size = type === "VEC2" ? 2 : 3;
    const acc: Record<string, unknown> = { bufferView: view, componentType: 5126, count: values.length / size, type };
    if (withBounds) {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < values.length; i += 3) for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], values[i + k]); max[k] = Math.max(max[k], values[i + k]);
      }
      acc.min = min; acc.max = max;
    }
    accessors.push(acc);
    return accessors.length - 1;
  };
  const addIndices = (values: number[]) => {
    const arr = new Uint16Array(values);
    const bytes = new Uint8Array(arr.buffer);
    const view = addView(bytes, 34963);
    accessors.push({ bufferView: view, componentType: 5123, count: values.length, type: "SCALAR" });
    return accessors.length - 1;
  };

  const images: Record<string, unknown>[] = [];
  const textures: Record<string, unknown>[] = [];
  const materials: Record<string, unknown>[] = [
    { name: "canvas edge", pbrMetallicRoughness: { baseColorFactor: [0.15, 0.15, 0.15, 1], metallicFactor: 0, roughnessFactor: 0.9 } },
  ];
  const meshes: Record<string, unknown>[] = [];
  const nodes: Record<string, unknown>[] = [];

  pieces.forEach((piece, i) => {
    const { front, edge } = pieceGeometry(piece.width, piece.height, piece.x ?? 0, piece.y ?? 0);
    const imgView = addView(new Uint8Array(piece.jpeg));
    images.push({ bufferView: imgView, mimeType: "image/jpeg" });
    textures.push({ source: images.length - 1, sampler: 0 });
    materials.push({
      name: `painting ${i + 1}`,
      pbrMetallicRoughness: { baseColorTexture: { index: textures.length - 1 }, metallicFactor: 0, roughnessFactor: 1 },
    });
    const frontPrim = {
      attributes: { POSITION: addFloats(front.positions, "VEC3", true), NORMAL: addFloats(front.normals, "VEC3"), TEXCOORD_0: addFloats(front.uvs!, "VEC2") },
      indices: addIndices(front.indices),
      material: materials.length - 1,
    };
    const edgePrim = {
      attributes: { POSITION: addFloats(edge.positions, "VEC3", true), NORMAL: addFloats(edge.normals, "VEC3") },
      indices: addIndices(edge.indices),
      material: 0,
    };
    meshes.push({ name: `painting ${i + 1}`, primitives: [frontPrim, edgePrim] });
    nodes.push({ name: `painting ${i + 1}`, mesh: meshes.length - 1 });
  });

  const pad = (4 - (length % 4)) % 4;
  if (pad) { chunks.push(new Uint8Array(pad)); length += pad; }

  const json = {
    asset: { version: "2.0", generator: "WallGlamUp" },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes, meshes, materials, textures, images,
    samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }],
    accessors, bufferViews,
    buffers: [{ byteLength: length }],
  };
  let jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jpad = (4 - (jsonBytes.byteLength % 4)) % 4;
  if (jpad) {
    const padded = new Uint8Array(jsonBytes.byteLength + jpad);
    padded.set(jsonBytes);
    padded.fill(0x20, jsonBytes.byteLength);
    jsonBytes = padded;
  }

  const total = 12 + 8 + jsonBytes.byteLength + 8 + length;
  const header = new DataView(new ArrayBuffer(20));
  header.setUint32(0, 0x46546c67, true); // "glTF"
  header.setUint32(4, 2, true);
  header.setUint32(8, total, true);
  header.setUint32(12, jsonBytes.byteLength, true);
  header.setUint32(16, 0x4e4f534a, true); // "JSON"
  const binHeader = new DataView(new ArrayBuffer(8));
  binHeader.setUint32(0, length, true);
  binHeader.setUint32(4, 0x004e4942, true); // "BIN"
  return new Blob([header.buffer as ArrayBuffer, jsonBytes as BlobPart, binHeader.buffer as ArrayBuffer, ...(chunks as BlobPart[])], {
    type: "model/gltf-binary",
  });
}
