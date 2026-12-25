"""Light received by the flowers, and their pictures (Blender 4.3+/5.x).

  blender -b --factory-startup -P tools/foliage/bake_flowers.py -- bake OUT_DIR [--only 0,3]
  blender -b --factory-startup -P tools/foliage/bake_flowers.py -- look OUT_DIR --textures DIR [--only 0,3 --lod 0 --spp 96]

`bake` writes OUT_DIR/flower_<k>.npz: the three levels of model k and, at each vertex, how much of the sky it sees and
how much of the sun reaches it for four headings of the plant, a quarter of a turn apart. The sun of the scene never
moves: the page mixes the two headings on either side of the plant's own, and each petal keeps its exact shade without
a texel of shadow map. Leaves and petals let a part of the light through: a ray is weakened, not stopped.
"""
import math, re, sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import flower_models as fm  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
MODE, OUT = argv[0], Path(argv[1])
OUT.mkdir(parents=True, exist_ok=True)


def opt(name, default):
    return type(default)(argv[argv.index("--" + name) + 1]) if "--" + name in argv else default


ONLY = [int(v) for v in opt("only", ",".join(map(str, range(len(fm.MODELS))))).split(",")]
SUN = np.array([-0.702, 0.547, 0.456])
SUN /= np.linalg.norm(SUN)
THROUGH = 0.30  # share of the light that crosses a petal or a leaf


def sphere(n, seed):
    """Directions of the upper half of the sky, evenly spread, as seen by a level ground (cosine)."""
    k = np.arange(n) + 0.5
    y = np.sqrt(1 - k / n)
    a = k * fm.GOLDEN + seed
    r = np.sqrt(1 - y * y)
    return np.stack([np.cos(a) * r, y, np.sin(a) * r], 1)


def light(tree, p, d, off, limit=4):
    """Part of the light that comes from direction d at point p."""
    o, left = Vector(p) + Vector(d) * off, 1.0
    for _ in range(limit):
        hit, _, _, far = tree.ray_cast(o, Vector(d), 3.0)
        if hit is None:
            return left
        left *= THROUGH
        o = hit + Vector(d) * 0.0008
    return 0.0


def bake(k):
    levels = [fm.build(k, lod) for lod in range(3)]
    store = dict(name=fm.MODELS[k][0])
    # The full plant shades the three levels: they look alike.
    full = levels[0]
    tree = BVHTree.FromPolygons([tuple(v) for v in full["position"]], [tuple(int(i) for i in t) for t in full["index"]])
    turned = []
    for q in range(4):  # plant turned by q quarters about y: its own sun turns the other way
        a = -q * math.pi / 2
        c, s = math.cos(a), math.sin(a)
        turned.append([SUN[0] * c + SUN[2] * s, SUN[1], -SUN[0] * s + SUN[2] * c])
    for lod, m in enumerate(levels):
        pos, hangs = m["position"], m["position"][:, 1].min() < -0.05
        off = (0.0012, 0.0025, 0.010)[lod]
        # Vertices of one petal lie close together: one ray in each of eight directions of a small disc is enough.
        sky, sun = np.zeros(len(pos)), np.zeros((len(pos), 4))
        for i, v in enumerate(pos):
            v = (v[0], v[1] if hangs else max(v[1], 0.004), v[2])
            sky[i] = np.mean([light(tree, v, d, off, 3) for d in sphere(20, (i % 7) * 0.9)])
            for q, d in enumerate(turned):
                wide = [d, (d[0] + 0.03, d[1] + 0.02, d[2]), (d[0] - 0.02, d[1], d[2] - 0.03)]
                sun[i, q] = np.mean([light(tree, v, fm.unit(w), off) for w in wide])
        if lod:  # a coarse vertex stands for its neighbourhood
            a = m["index"]
            for value in (sky, *sun.T):
                mean = value[a].mean(1)
                acc, n = np.zeros(len(pos)), np.zeros(len(pos))
                for c in range(3):
                    np.add.at(acc, a[:, c], mean)
                    np.add.at(n, a[:, c], 1)
                value[:] = np.where(n > 0, acc / np.maximum(n, 1), value)
        m["sky"], m["sun"] = sky, sun
        for key in ("position", "normal", "uv", "extra", "index", "sky", "sun"):
            store[f"{key}{lod}"] = np.asarray(m[key], np.int32 if key == "index" else np.float32)
        print(k, store["name"], lod, len(pos), "sky %.2f sun %.2f" % (sky.mean(), sun.mean()), flush=True)
    np.savez_compressed(OUT / f"flower_{k}.npz", **store)


TINTS = dict(geranium=(0.60, 0.012, 0.018), trailing=(0.62, 0.02, 0.05), mum=(0.72, 0.42, 0.03), dahlia=(0.78, 0.16, 0.16), zinnia=(0.66, 0.05, 0.04),
             hollyhock=(0.60, 0.10, 0.30), aster=(0.30, 0.20, 0.55), daisies=(0.8, 0.8, 0.78), heather=(0.42, 0.07, 0.24), rose=(0.75, 0.42, 0.36), lavender=(0.36, 0.19, 0.72), lavenderfall=(0.36, 0.19, 0.72), lavandin=(0.60, 0.48, 0.74), lavenderball=(0.4, 0.45, 0.3), oleander=(0.80, 0.22, 0.36), cotoneaster=(0.5, 0.03, 0.02))


def material(textures):
    mat = bpy.data.materials.new("flower")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    new = nt.nodes.new
    link = nt.links.new
    pic = new("ShaderNodeTexImage")
    pic.image = bpy.data.images.load(str(Path(textures) / "flowers.webp"))
    pic.image.alpha_mode = "CHANNEL_PACKED"
    hue = new("ShaderNodeVertexColor")
    hue.layer_name = "hue"
    sep = new("ShaderNodeSeparateColor")
    sep.mode = "HSV"
    link(pic.outputs["Color"], sep.inputs[0])
    grey = new("ShaderNodeMapRange")
    grey.inputs[1].default_value, grey.inputs[2].default_value, grey.inputs[3].default_value, grey.inputs[4].default_value = 0.08, 0.25, 1, 0
    link(sep.outputs[1], grey.inputs[0])
    mask = new("ShaderNodeMath")
    mask.operation = "MULTIPLY"
    link(grey.outputs[0], mask.inputs[0])
    link(hue.outputs["Alpha"], mask.inputs[1])
    tint = new("ShaderNodeMix")
    tint.data_type, tint.blend_type = "RGBA", "MULTIPLY"
    link(mask.outputs[0], tint.inputs[0])
    link(pic.outputs["Color"], tint.inputs[6])
    link(hue.outputs["Color"], tint.inputs[7])
    front = new("ShaderNodeBsdfPrincipled")
    front.inputs["Roughness"].default_value = 0.62
    link(tint.outputs[2], front.inputs["Base Color"])
    back = new("ShaderNodeBsdfTranslucent")
    link(tint.outputs[2], back.inputs["Color"])
    both, cut, clear, out = new("ShaderNodeMixShader"), new("ShaderNodeMixShader"), new("ShaderNodeBsdfTransparent"), new("ShaderNodeOutputMaterial")
    both.inputs[0].default_value = 0.35
    link(front.outputs[0], both.inputs[1])
    link(back.outputs[0], both.inputs[2])
    edge = new("ShaderNodeMath")
    edge.operation = "GREATER_THAN"
    edge.inputs[1].default_value = 0.5
    link(pic.outputs["Alpha"], edge.inputs[0])
    link(edge.outputs[0], cut.inputs[0])
    link(clear.outputs[0], cut.inputs[1])
    link(both.outputs[0], cut.inputs[2])
    link(cut.outputs[0], out.inputs[0])
    return mat


def look():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    scene.cycles.device, scene.cycles.samples, scene.cycles.use_denoising = "GPU", opt("spp", 96), True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 0.3
    world = bpy.data.worlds.new("sky")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.45, 0.62, 1.0, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    lamp = bpy.data.lights.new("sun", "SUN")
    lamp.energy, lamp.angle, lamp.color = 4.2, 0.009, (1, 0.93, 0.84)
    lamp_o = bpy.data.objects.new("sun", lamp)
    lamp_o.rotation_euler = Vector((SUN[0], -SUN[2], SUN[1])).to_track_quat("Z", "Y").to_euler()
    scene.collection.objects.link(lamp_o)
    mat = material(opt("textures", str(HERE.parents[1] / "assets/textures")))
    ground = bpy.data.meshes.new("g")
    ground.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
    gm = bpy.data.materials.new("g")
    gm.use_nodes = True
    gm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.20, 0.19, 0.16, 1)
    ground.materials.append(gm)
    scene.collection.objects.link(bpy.data.objects.new("g", ground))
    cam = bpy.data.cameras.new("c")
    cam_o = bpy.data.objects.new("c", cam)
    scene.collection.objects.link(cam_o)
    scene.camera = cam_o
    size = opt("size", 640)
    scene.render.resolution_x = scene.render.resolution_y = size
    lods = [int(v) for v in opt("lod", "0").split(",")]
    for k in ONLY:
        for lod in lods:
            m = fm.build(k, lod)
            mesh = bpy.data.meshes.new("m")
            pos = m["position"]
            mesh.from_pydata([(x, -z, y) for x, y, z in pos.tolist()], [], m["index"].tolist())
            uv = mesh.uv_layers.new(name="uv")
            loops = m["index"].reshape(-1)
            flat = m["uv"][loops].copy()
            flat[:, 1] = 1 - flat[:, 1]
            uv.data.foreach_set("uv", flat.astype(np.float32).ravel())
            hue = mesh.color_attributes.new(name="hue", type="FLOAT_COLOR", domain="POINT")
            tint = np.array(TINTS.get(m["name"], (1, 1, 1)))
            colours = np.ones((len(pos), 4), np.float32)
            colours[:, :3] = tint * (0.80 + 0.4 * m["extra"][:, 1:2])
            colours[:, 3] = m["extra"][:, 0]
            hue.data.foreach_set("color", colours.ravel())
            mesh.materials.append(mat)
            for poly in mesh.polygons:
                poly.use_smooth = True
            o = bpy.data.objects.new("m", mesh)
            scene.collection.objects.link(o)
            top, reach = pos[:, 1].max(), np.hypot(pos[:, 0], pos[:, 2]).max()
            far = max(top, reach * 1.6) * opt("far", 2.4)
            aim = Vector((0, 0, top * 0.52 if opt("aim", 0.0) == 0 else top * opt("aim", 0.0)))
            cam_o.location = aim + Vector((-0.45, -0.83, 0.42)).normalized() * far
            cam_o.rotation_euler = (cam_o.location - aim).to_track_quat("Z", "Y").to_euler()
            cam.angle = 0.50
            scene.render.filepath = str(OUT / f"look_{k}_{lod}.png")
            bpy.ops.render.render(write_still=True)
            bpy.data.objects.remove(o)


if MODE == "look":
    look()
else:
    for k in ONLY:
        bake(k)
