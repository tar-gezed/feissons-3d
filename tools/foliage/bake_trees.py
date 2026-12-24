"""Path-traced tree impostors and foliage cards (Blender 4.3+/5.x, Cycles).

  blender -b --factory-startup -P tools/foliage/bake_trees.py -- impostors OUT_DIR [--grid 12 --cell 170 --spp 48 --only 0,3 --preview]
  blender -b --factory-startup -P tools/foliage/bake_trees.py -- cards OUT_DIR

The sun of the scene never moves, so each tree is lit once for all, by the scene's own sun and sky,
with full self-shadowing, translucency and bounce light, from GRID x GRID directions of the upper half
sphere (hemi-octahedral layout). Two 16-bit PNGs per view, `sun` and `sky`: linear radiance x 0.5, straight alpha.
tools/foliage/pack_trees.py turns them into the page's texture array.
"""
import math, os, re, sys
from pathlib import Path

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import tree_models as tm  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
MODE, OUT = argv[0], Path(argv[1])
OUT.mkdir(parents=True, exist_ok=True)


def opt(name, default):
    return type(default)(argv[argv.index("--" + name) + 1]) if "--" + name in argv else default


GRID, CELL, SPP = opt("grid", 12), opt("cell", 170), opt("spp", 48)
ONLY = [int(v) for v in opt("only", ",".join(map(str, range(len(tm.SPECIES))))).split(",")]
SUN = np.array([-0.77, 0.60, 0.50])
SUN /= np.linalg.norm(SUN)
toB = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)  # scene (x, y up, z south) -> Blender z up

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "OPTIX"
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == "OPTIX"
cy = scene.cycles
cy.device = "GPU"
cy.samples = SPP
cy.use_adaptive_sampling = False
cy.use_denoising = False
cy.film_exposure = 0.5  # 16-bit PNG holds radiance up to 2
cy.max_bounces = 8
cy.transparent_max_bounces = 8
cy.sample_clamp_indirect = 3
cy.pixel_filter_type = "BLACKMAN_HARRIS"
cy.filter_width = 1.3
scene.render.film_transparent = True
scene.render.use_persistent_data = True
scene.view_settings.view_transform = "Raw" if "Raw" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Standard"
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.color_depth = "16"


def material(name, diffuse, trans=None, trans_mix=0.0, rough=0.5, spec=0.25, vary=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    dif = nt.nodes.new("ShaderNodeBsdfPrincipled")
    dif.inputs["Roughness"].default_value = rough
    dif.inputs["Specular IOR Level"].default_value = spec
    col = nt.nodes.new("ShaderNodeRGB")
    col.outputs[0].default_value = (*diffuse, 1)
    color = col.outputs[0]
    if vary:
        at = nt.nodes.new("ShaderNodeAttribute")
        at.attribute_name = "tint"
        mul = nt.nodes.new("ShaderNodeMix")
        mul.data_type = "RGBA"
        mul.blend_type = "MULTIPLY"
        mul.inputs[0].default_value = 1
        nt.links.new(color, mul.inputs[6])
        nt.links.new(at.outputs["Color"], mul.inputs[7])
        color = mul.outputs[2]
    nt.links.new(color, dif.inputs["Base Color"])
    last = dif.outputs[0]
    if trans:
        tr = nt.nodes.new("ShaderNodeBsdfTranslucent")
        tr.inputs[0].default_value = (*trans, 1)
        mx = nt.nodes.new("ShaderNodeMixShader")
        mx.inputs[0].default_value = trans_mix
        nt.links.new(dif.outputs[0], mx.inputs[1])
        nt.links.new(tr.outputs[0], mx.inputs[2])
        last = mx.outputs[0]
    nt.links.new(last, out.inputs[0])
    return m


MATS = dict(
    bark=material("bark", (0.115, 0.092, 0.070), rough=0.95, spec=0.1),
    barkSpruce=material("barkSpruce", (0.120, 0.082, 0.060), rough=0.95, spec=0.1),
    broad=material("broad", (0.064, 0.074, 0.021), (0.150, 0.162, 0.026), 0.32, 0.62, 0.10, vary=1),
    conifer=material("conifer", (0.030, 0.050, 0.022), (0.045, 0.072, 0.020), 0.16, 0.62, 0.08, vary=1),
    larch=material("larch", (0.270, 0.155, 0.030), (0.350, 0.200, 0.032), 0.30, 0.65, 0.06, vary=1),
)


def mesh_object(name, V, F, mat, tint=None, smooth=False, link=True):
    me = bpy.data.meshes.new(name)
    V = toB(np.asarray(V, np.float64)).astype(np.float32)
    F = np.asarray(F, np.int32)
    k = F.shape[1]
    me.vertices.add(len(V))
    me.vertices.foreach_set("co", V.ravel())
    me.loops.add(F.size)
    me.loops.foreach_set("vertex_index", F.ravel())
    me.polygons.add(len(F))
    me.polygons.foreach_set("loop_start", np.arange(len(F), dtype=np.int32) * k)
    if smooth:
        me.polygons.foreach_set("use_smooth", np.ones(len(F), bool))
    if tint is not None:
        at = me.color_attributes.new("tint", "FLOAT_COLOR", "POINT")
        at.data.foreach_set("color", np.concatenate([tint, np.ones((len(tint), 1))], 1).astype(np.float32).ravel())
    me.materials.append(MATS[mat])
    me.update()
    ob = bpy.data.objects.new(name, me)
    if link:
        scene.collection.objects.link(ob)
    return ob


def leaf_quads(c, axis, n, length, width, fold=0.0):
    """Leaves as pointed quads (base, right, tip, left), slightly folded along the midrib."""
    ax = tm.norm(axis - n * (axis * n).sum(-1, keepdims=True))
    side = np.cross(n, ax)
    L, W = length[:, None] / 2, width[:, None] / 2
    lift = n * W * fold
    v = np.stack([c - ax * L, c + side * W - ax * L * 0.15 + lift, c + ax * L, c - side * W - ax * L * 0.15 + lift], 1)
    return v.reshape(-1, 3), np.arange(len(c) * 4).reshape(-1, 4)


def leaf_shapes(c, axis, n, length, width, fold):
    """Rounder, pointed leaves (two folded halves) for the close-up cards."""
    ax = tm.norm(axis - n * (axis * n).sum(-1, keepdims=True))
    side = np.cross(n, ax)
    L, W = length[:, None], width[:, None] / 2
    at = lambda u, w: c + ax * L * (u - 0.5) + side * W * w + n * W * abs(w) * fold
    v = np.stack([at(0, 0), at(0.16, 0.62), at(0.40, 1.0), at(0.68, 0.72), at(1, 0), at(0.68, -0.72), at(0.40, -1.0), at(0.16, -0.62)], 1)
    f = np.arange(len(c))[:, None, None] * 8 + np.array([[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 6], [0, 6, 7]])
    return v.reshape(-1, 3), f.reshape(-1, 3)


def make_broad(sp):
    if sp.get("form"):
        willow = sp["form"] == "willow"
        seg, strands, rng = tm.strand_tree(sp)
        V, _, F = tm.tubes(*(np.array([s[k] for s in seg]) for k in range(4)), 7)
        mesh_object("wood", V, F, "bark", smooth=True)
        a, b = strands[:, :-1].reshape(-1, 3), strands[:, 1:].reshape(-1, 3)
        V, _, F = tm.tubes(a, b, np.full(len(a), 0.0006), np.full(len(a), 0.0005), 3)
        mesh_object("shoots", V, F, "bark")
        c, ax, n, s = tm.willow_leaves(strands, rng, sp["leaves"], sp["leaf"], *((0.0045,) if willow else tm.SHRUB_LEAF))
        V, F = leaf_quads(c, ax, n, s * 1.5, s * 0.36, 0.2) if willow else leaf_quads(c, ax, n, s * 1.25, s * 0.95, 0.35)
        k = np.clip(rng.normal(1.05, 0.18, len(c)), 0.6, 1.6)[:, None]
        mesh_object("leaves", V, F, "broad", np.repeat(k * (1 + rng.normal(0, 0.08, (len(c), 1)) * np.array([[1.3, 0.4, 0.0]])), 4, 0))
        return
    P, par, rad, depth, rng = tm.broad_skeleton(sp)
    i = np.arange(1, len(P))
    V, _, F = tm.tubes(P[par[i]], P[i], rad[par[i]], rad[i], 6)
    mesh_object("wood", V, F, "bark", smooth=True)
    if sp.get("twigs"):
        a, b = tm.fine_twigs(P, depth, rng, sp["twigs"])
        V, _, F = tm.tubes(a, b, np.full(len(a), 0.00060), np.full(len(a), 0.00025), 3)
        mesh_object("shoots", V, F, "bark")
    cyc = sp["base"] + (1 - sp["base"]) * 0.52
    c, n, s = tm.broad_leaves(P, depth, rng, sp["width"], cyc, sp.get("leaves", 38000), sp.get("leaf", 0.0096))
    V, F = leaf_quads(c, rng.normal(size=c.shape), n, s * 1.25, s, 0.35)
    k = np.clip(rng.normal(1, 0.16, len(c)), 0.6, 1.5)[:, None]
    warm = np.clip(rng.normal(0, 1, len(c)) * 0.10, -0.2, 0.35)[:, None]
    tint = k * (1 + warm * np.array([[1.3, 0.4, 0.0]]))
    mesh_object("leaves", V, F, "broad", np.repeat(tint, 4, 0))


def picture(nt, path, data=False, uv=None):
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(str(path), check_existing=True)
    t.image.colorspace_settings.name = "Non-Color" if data else "sRGB"
    t.image.alpha_mode = "CHANNEL_PACKED"
    t.interpolation = "Smart"
    return t


def orchard_material(kind, part):
    """Bark or leaves from the pictures of orchard_textures.py, the same as on the page."""
    name = f"{kind}_{part}"
    if name in MATS:
        return name
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    link = nt.links.new
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    col, nor = picture(nt, TEX / f"tree_{name}.webp"), picture(nt, TEX / f"tree_{name}_normal.webp", True)
    bump = nt.nodes.new("ShaderNodeNormalMap")
    bump.uv_map = "uv"
    # The page reads the pictures from their top row: their green points down the picture, Blender's up.
    turn = nt.nodes.new("ShaderNodeMix")
    turn.data_type, turn.blend_type = "RGBA", "DIFFERENCE"
    turn.inputs[0].default_value, turn.inputs[7].default_value = 1, (0, 1, 0, 1)
    link(nor.outputs[0], turn.inputs[6])
    link(turn.outputs[2], bump.inputs["Color"])
    at = nt.nodes.new("ShaderNodeAttribute")
    at.attribute_name = "tint"
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    link(at.outputs["Color"], sep.inputs[0])
    link(bump.outputs[0], bsdf.inputs["Normal"])

    def blend(kind_, a, b, f):
        x = nt.nodes.new("ShaderNodeMix")
        x.data_type, x.blend_type = "RGBA", kind_
        for slot, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, (int, float)):
                x.inputs[slot].default_value = v
            elif isinstance(v, tuple):
                x.inputs[slot].default_value = (*v, 1)
            else:
                link(v, x.inputs[slot])
        return x.outputs[2]

    if part == "bark":
        # red: share of the young red-brown skin of the last shoots
        # green: tone of orchard_models.py, from the dark trunk to the bleached top of the limbs (same sums as BARK_GLSL)
        grey = nt.nodes.new("ShaderNodeRGBToBW")
        link(col.outputs[0], grey.inputs[0])
        pale = blend("MULTIPLY", blend("MIX", col.outputs[0], grey.outputs[0], LIMB[kind][0]), LIMB[kind][1], 1.0)
        c = blend("MIX", blend("MIX", col.outputs[0], pale, sep.outputs[1]), YOUNG[kind], sep.outputs[0])
        link(c, bsdf.inputs["Base Color"])
        bsdf.inputs["Roughness"].default_value = 0.72
        bsdf.inputs["Specular IOR Level"].default_value = 0.22
        link(bsdf.outputs[0], out.inputs[0])
    else:
        # green: brightness of the leaf
        c = blend("MULTIPLY", col.outputs[0], at.outputs["Color"], 1.0)
        link(c, bsdf.inputs["Base Color"])
        bsdf.inputs["Roughness"].default_value = 0.55
        bsdf.inputs["Specular IOR Level"].default_value = 0.25
        tr = nt.nodes.new("ShaderNodeBsdfTranslucent")
        link(blend("MULTIPLY", c, (1.0, 0.92, 0.5), 1.0), tr.inputs[0])
        mx, cut, no = nt.nodes.new("ShaderNodeMixShader"), nt.nodes.new("ShaderNodeMixShader"), nt.nodes.new("ShaderNodeBsdfTransparent")
        mx.inputs[0].default_value = 0.30
        link(bsdf.outputs[0], mx.inputs[1]); link(tr.outputs[0], mx.inputs[2])
        step = nt.nodes.new("ShaderNodeMath")
        step.operation = "GREATER_THAN"
        step.inputs[1].default_value = 0.45
        link(col.outputs["Alpha"], step.inputs[0])
        link(step.outputs[0], cut.inputs[0]); link(no.outputs[0], cut.inputs[1]); link(mx.outputs[0], cut.inputs[2])
        link(cut.outputs[0], out.inputs[0])
    MATS[name] = m
    return name


TEX = Path(opt("textures", str(HERE.parents[1] / "assets/textures")))
YOUNG = dict(cherry=(0.165, 0.068, 0.044), apple=(0.135, 0.082, 0.055), willow=(0.230, 0.190, 0.060), pine=(0.170, 0.110, 0.055), beech=(0.110, 0.072, 0.052))  # linear
# Bark of the limbs: share of grey, then its colour. Bleached fruit trees, orange upper bark of the pine (as in bakedTrees.js).
LIMB = dict(cherry=(0.55, (2.75, 2.78, 2.86)), apple=(0.55, (2.75, 2.78, 2.86)), willow=(0.30, (1.35, 1.32, 1.20)), pine=(0.45, (2.70, 1.72, 1.10)), beech=(0.30, (1.15, 1.15, 1.13)))


def make_orchard(sp):
    m = np.load(Path(opt("meshes", str(OUT))) / f"{sp['name']}_{opt('lod', 'hero')}.npz")
    bark = m["c"][:, 2] > 0.9
    young = np.clip((1 - m["c"][:, 2]) / 0.09, 0, 1)
    tone = 0.72 + 0.62 * (m["c"][:, 2] - 0.02) / 0.5
    face = bark[m["f"][:, 0]]
    for part, pick in (("bark", face), ("leaf", ~face)):
        F = m["f"][pick]
        used = np.unique(F)
        to = np.zeros(len(m["p"]), int)
        to[used] = np.arange(len(used))
        tint = np.stack([young, m["c"][:, 3], young], 1) if part == "bark" else np.stack([tone * 1.02, tone, tone * 0.92], 1)
        ob = mesh_object(part, m["p"][used], to[F], orchard_material(sp["kind"], part), tint[used], smooth=True)
        uv = ob.data.uv_layers.new(name="uv")
        c = m["uv"][used][to[F]].reshape(-1, 2)
        # The pictures are read from their top row, as on the page.
        uv.data.foreach_set("uv", np.stack([c[:, 0], 1 - c[:, 1]], 1).astype(np.float32).ravel())
        ob.data.normals_split_custom_set_from_vertices(toB(m["n"][used]).astype(np.float32).tolist())


def make(sp):
    (make_orchard if sp["kind"] in tm.GROWN else make_broad if sp["kind"] == "broad" else make_conifer)(sp)


PROTOS = {}


def proto_mesh(p, larch):
    key = (p, larch)
    if key not in PROTOS:
        nd, seg = tm.branch_proto(p, larch)
        rng = np.random.default_rng(p)
        n = tm.norm(rng.normal(size=(len(nd), 3)) * 0.8 + np.array([0, 0.8, 0]))
        V, F = leaf_quads(nd[:, :3], nd[:, 3:6], n, nd[:, 6], nd[:, 7])
        # Pale young shoots at the tips.
        tip = np.clip((np.abs(nd[:, 2:3]) + nd[:, 0:1] - 0.55) * 1.1, 0, 0.5)
        tint = np.clip(rng.normal(1, 0.20, (len(nd), 1)), 0.5, 1.6) * (1 + tip * np.array([[0.9, 0.9, 0.35]]))
        needles = mesh_object(f"n{p}{larch}", V, F, "larch" if larch else "conifer", np.repeat(tint, 4, 0), link=False)
        a = np.array([s[0] for s in seg]); b = np.array([s[1] for s in seg]); r = np.array([s[2] for s in seg])
        V, _, F = tm.tubes(a, b, r, r * 0.8, 4)
        wood = mesh_object(f"w{p}{larch}", V, F, "barkSpruce", link=False)
        PROTOS[key] = (needles.data, wood.data)
    return PROTOS[key]


def make_conifer(sp):
    from mathutils import Matrix
    larch = sp["kind"] == "larch"
    ys = np.linspace(0, 1, 30)
    lean = np.random.default_rng(sp["seed"] + 1).normal(size=2) * 0.008
    ax = np.stack([lean[0] * np.sin(ys * 3), ys, lean[1] * np.sin(ys * 2.4)], 1)
    r = 0.0125 * (1 - ys) ** 0.9 + 0.0008
    r[0] *= 1.35
    V, _, F = tm.tubes(ax[:-1], ax[1:], r[:-1], r[1:], 8)
    mesh_object("trunk", V, F, "barkSpruce", smooth=True)
    S = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)  # scene -> Blender
    for y, az, pitch, L, p in tm.conifer_branches(sp):
        M = S @ (tm.branch_frame(az, pitch) * L) @ S.T
        o = S @ np.array([np.interp(y, ys, ax[:, 0]), y, np.interp(y, ys, ax[:, 2])])
        m = Matrix([[*M[0], o[0]], [*M[1], o[1]], [*M[2], o[2]], [0, 0, 0, 1]])
        for me in proto_mesh(p, larch):
            ob = bpy.data.objects.new("b", me)
            ob.matrix_world = m
            scene.collection.objects.link(ob)


def lighting(kind):
    """The scene's sun (lighting.js) or its sky (skyHorizon.glsl plus the mean cloud cover), over a meadow."""
    for o in [o for o in scene.objects if o.type == "LIGHT" or o.name.startswith("ground")]:
        bpy.data.objects.remove(o)
    V = np.array([[-30, -0.002, -30], [30, -0.002, -30], [30, -0.002, 30], [-30, -0.002, 30]], float)
    if "grass" not in MATS:
        MATS["grass"] = material("grass", (0.110, 0.130, 0.045), rough=1, spec=0)
    g = mesh_object("ground", V, np.array([[0, 3, 2, 1]]), "grass")
    g.visible_camera = False
    w = scene.world or bpy.data.worlds.new("w")
    scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    bg = nt.nodes.new("ShaderNodeBackground")
    ou = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(bg.outputs[0], ou.inputs[0])
    if kind == "sun":
        bg.inputs[1].default_value = 0
        L = bpy.data.lights.new("sun", "SUN")
        L.energy = 3.35
        L.color = (1.0, 0.855, 0.716)
        L.angle = math.radians(0.53)
        ob = bpy.data.objects.new("sun", L)
        from mathutils import Vector
        ob.rotation_mode = "QUATERNION"
        ob.rotation_quaternion = Vector(toB(SUN)).to_track_quat("Z", "Y")
        scene.collection.objects.link(ob)
    else:
        h, wd = 128, 256
        el = (np.arange(h) + 0.5) / h * np.pi - np.pi / 2
        az = (np.arange(wd) + 0.5) / wd * 2 * np.pi - np.pi  # Blender equirect: u=0.5 looks at +Y... handled below
        E_, A = np.meshgrid(el, az, indexing="ij")
        # Blender maps u = atan2(y, -x) / 2pi + 0.5 on its own axes.
        bx, by, bz = -np.cos(E_) * np.cos(A), np.cos(E_) * np.sin(A), np.sin(E_)
        d = np.stack([bx, bz, -by], -1)
        mu = d @ SUN
        ey = np.maximum(d[..., 1], 0)[..., None]
        band, low = np.exp(-ey * 9), np.exp(-ey * 2.6)
        mix = lambda a, b, t: a + (b - a) * t
        sky = mix(np.array([.036, .104, .292]), np.array([.108, .232, .5]), low)
        sky = mix(sky, np.array([.335, .47, .66]), band * .86) * (0.80 + .27 * mu * mu)[..., None]
        gl = 1 / (1 + 26 * np.maximum(0, 1 - mu))
        sky = sky + np.array([.30, .285, .255]) * (gl * gl)[..., None] * (.55 + .45 * low)
        sky = mix(sky, np.array([.52, .55, .60]), 0.22)
        im = bpy.data.images.new("sky", wd, h, float_buffer=True)
        # The colour space first: changing it reloads the image, which would come back black.
        im.colorspace_settings.name = "Linear Rec.709"
        im.pixels.foreach_set(np.concatenate([sky, np.ones((h, wd, 1))], -1).astype(np.float32).ravel())
        im.update()
        t = nt.nodes.new("ShaderNodeTexEnvironment")
        t.image = im
        nt.links.new(t.outputs[0], bg.inputs[0])


def oct_dir(u, v):
    """Hemi-octahedral decode, y up; must match src/foliage/impostors.js."""
    a, b = u * 2 - 1, v * 2 - 1
    x, z = (a + b) / 2, (a - b) / 2
    y = 1 - abs(x) - abs(z)
    return tm.norm(np.array([x, max(y, 0.0), z]))


EXTENT = 1.16  # frame width in tree heights, centred on y = 0.5


def camera():
    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.ortho_scale = EXTENT
    cam.clip_end = 40
    ob = bpy.data.objects.new("cam", cam)
    scene.collection.objects.link(ob)
    scene.camera = ob
    return ob


def aim(cam, d):
    from mathutils import Matrix
    up = np.array([0, 1.0, 0]) if d[1] < 0.9999 else np.array([0, 0, -1.0])
    r = tm.norm(np.cross(up, d))
    u = np.cross(d, r)
    c = np.array([0, 0.5, 0]) + d * 10
    M = np.stack([toB(r), toB(u), toB(d)], 1)
    p = toB(c)
    cam.matrix_world = Matrix([[*M[0], p[0]], [*M[1], p[1]], [*M[2], p[2]], [0, 0, 0, 1]])


def clear():
    for o in list(scene.objects):
        bpy.data.objects.remove(o)
    for m in list(bpy.data.meshes):
        if m.users == 0 and m.name[0] not in "nw":
            bpy.data.meshes.remove(m)


if MODE == "impostors":
    scene.render.resolution_x = scene.render.resolution_y = CELL
    preview = "--preview" in argv
    for k in ONLY:
        sp = tm.SPECIES[k]
        clear()
        make(sp)
        cam = camera()
        frames = [(i, j) for j in range(GRID) for i in range(GRID)]
        if preview:
            frames = [(0, GRID // 2), (GRID // 4, GRID // 4), (GRID - 1, GRID // 2), (GRID // 2, GRID // 2)]
        for kind in ("sun", "sky"):
            lighting(kind)
            for i, j in frames:
                aim(cam, oct_dir((i + 0.5) / GRID, (j + 0.5) / GRID))
                scene.render.filepath = str(OUT / f"{sp['name']}_{kind}_{i:02d}_{j:02d}.png")
                bpy.ops.render.render(write_still=True)
        print("DONE", sp["name"], flush=True)


if MODE == "look":
    # Close pictures of a tree under the sun and the sky together, to judge a model: --views "x,y,z,tx,ty,tz,fov;..." in heights.
    from mathutils import Vector
    cy.film_exposure = 1.0
    cy.use_denoising = True
    scene.view_settings.view_transform = "AgX"
    scene.render.image_settings.color_depth = "8"
    scene.render.resolution_x, scene.render.resolution_y = opt("size", 1000), opt("size", 1000)
    for k in ONLY:
        sp = tm.SPECIES[k]
        clear()
        make(sp)
        lighting("sky")
        keep = [o for o in scene.objects if o.name.startswith("ground")]
        L = bpy.data.lights.new("sun", "SUN")
        L.energy, L.color, L.angle = 3.35, (1.0, 0.855, 0.716), math.radians(0.53)
        so = bpy.data.objects.new("sun", L)
        so.rotation_mode = "QUATERNION"
        so.rotation_quaternion = Vector(toB(SUN)).to_track_quat("Z", "Y")
        scene.collection.objects.link(so)
        for o in keep:
            o.visible_camera = True
        cam = bpy.data.cameras.new("cam")
        ob = bpy.data.objects.new("cam", cam)
        scene.collection.objects.link(ob)
        scene.camera = ob
        scene.render.film_transparent = False
        for n, view in enumerate(opt("views", "0.2,0.30,1.9,0,0.47,0,38").split(";")):
            v = [float(x) for x in view.split(",")]
            a, b = Vector(toB(np.array(v[:3]))), Vector(toB(np.array(v[3:6])))
            cam.angle = math.radians(v[6])
            cam.clip_start = 0.001
            ob.location = a
            ob.rotation_mode = "QUATERNION"
            ob.rotation_quaternion = (b - a).to_track_quat("-Z", "Y")
            scene.render.filepath = str(OUT / f"look_{sp['name']}_{n}.png")
            bpy.ops.render.render(write_still=True)


if MODE == "cards":
    # Flat albedo and tangent-space normals of the foliage cards used by the close, real-time trees.
    SIZE = opt("size", 2048)

    def flat(kind):
        """Swap every material for an emission of its own colour, or of the surface normal."""
        for name, m in MATS.items():
            nt = m.node_tree
            out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
            em = nt.nodes.get("flat") or nt.nodes.new("ShaderNodeEmission")
            em.name = "flat"
            em.inputs[1].default_value = 2.0
            if kind == "shade":
                # White matter under a white sky: how deep each leaf sits in its cluster.
                df = nt.nodes.new("ShaderNodeBsdfDiffuse")
                df.inputs[0].default_value = (0.7, 0.7, 0.7, 1)
                nt.links.new(df.outputs[0], out.inputs[0])
                continue
            if kind == "albedo":
                pr = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"]
                nt.links.new(pr.links[0].from_socket, em.inputs[0])
            else:
                ge = nt.nodes.new("ShaderNodeNewGeometry")
                ma = nt.nodes.new("ShaderNodeVectorMath")
                ma.operation = "MULTIPLY_ADD"
                ma.inputs[1].default_value = (0.5, 0.5, 0.5)
                ma.inputs[2].default_value = (0.5, 0.5, 0.5)
                nt.links.new(ge.outputs["Normal"], ma.inputs[0])
                nt.links.new(ma.outputs[0], em.inputs[0])
            nt.links.new(em.outputs[0], out.inputs[0])

    scene.world = bpy.data.worlds.new("w")
    cy.samples = 64
    cy.max_bounces = 0

    def shot(name, w, h, cx, cz, sx):
        cam = camera()
        cam.data.ortho_scale = sx if w >= h else sx * h / w
        from mathutils import Matrix
        p = toB(np.array([cx, 5.0, cz]))
        cam.matrix_world = Matrix([[1, 0, 0, p[0]], [0, 1, 0, p[1]], [0, 0, 1, p[2]], [0, 0, 0, 1]])
        scene.render.resolution_x, scene.render.resolution_y = w, h
        for kind in ("albedo", "normal", "shade"):
            flat(kind)
            scene.world.use_nodes = True
            sky = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
            sky.inputs[0].default_value = (1, 1, 1, 1)
            sky.inputs[1].default_value = 1 if kind == "shade" else 0
            cy.max_bounces = 3 if kind == "shade" else 0
            scene.render.filepath = str(OUT / f"{name}_{kind}.png")
            bpy.ops.render.render(write_still=True)

    for cell in range(4):
        clear()
        rng = np.random.default_rng(300 + cell)
        R = tm.CARD_R
        n, twigs = 300, 26
        # Fine twigs in every direction, leaves scattered over the whole disc and thinning out at its rim:
        # a star-shaped cluster would read as one giant leaf.
        a, q = rng.uniform(0, 2 * np.pi, twigs), np.sqrt(rng.uniform(0, 1, twigs)) * R * 0.72
        o = np.stack([np.cos(a) * q, rng.uniform(-0.2, 0.2, twigs) * R, np.sin(a) * q], 1)
        b = rng.uniform(0, 2 * np.pi, twigs)
        tips = o + np.stack([np.cos(b), rng.uniform(-0.3, 0.5, twigs), np.sin(b)], 1) * R * rng.uniform(0.25, 0.5, (twigs, 1))
        V, _, F = tm.tubes(o, tips, np.full(twigs, 0.00028), np.full(twigs, 0.0001), 4)
        mesh_object("tw", V, F, "bark")
        k = rng.integers(twigs, size=n)
        a, q = rng.uniform(0, 2 * np.pi, n), rng.uniform(0, 1, n) ** 0.62 * R
        # An uneven outline: deep bays between a few lobes.
        ph = rng.uniform(0, 2 * np.pi, 3)
        q *= 0.70 + 0.16 * np.sin(2 * a + ph[0]) + 0.14 * np.sin(3 * a + ph[1]) + 0.10 * np.sin(5 * a + ph[2])
        spread = np.stack([np.cos(a) * q, rng.uniform(-0.25, 0.25, n) * R, np.sin(a) * q], 1)
        twig = o[k] + (tips[k] - o[k]) * rng.uniform(0.0, 1.05, (n, 1)) + rng.normal(size=(n, 3)) * R * 0.05
        c = np.where(rng.random((n, 1)) < 0.6, spread, twig)
        s = 0.0052 * rng.uniform(0.65, 1.3, n)
        r_ = np.hypot(c[:, 0], c[:, 2])
        c[:, [0, 2]] *= np.minimum(1, (R - s * 1.2) / np.maximum(r_, 1e-6))[:, None]
        nn = tm.norm(np.array([0, 1.0, 0]) + rng.normal(size=(n, 3)) * 0.62)
        V, F = leaf_shapes(c, c - o[k] + rng.normal(size=c.shape) * 0.004, nn, s * 1.35, s * 0.9, 0.30)
        k = np.clip(rng.normal(1, 0.30, n), 0.35, 1.9)[:, None]
        mesh_object("lv", V, F, "broad", np.repeat(k * (1 + rng.normal(0, 0.10, (n, 1)) * np.array([[1.4, 0.4, 0.0]])), 8, 0))
        w = SIZE // 2
        shot(f"broad_{cell}", w, w * 15 // 16, 0, 0, 2 * R)
    for larch in (False, True) if not opt("broadonly", 0) else ():
        for proto in range(6):
            clear()
            for me in proto_mesh(proto, larch):
                scene.collection.objects.link(bpy.data.objects.new("b", me))
            x0, x1, hw = tm.FROND
            w = SIZE // 2
            shot(f"{'larch' if larch else 'conifer'}_{proto}", w, SIZE * 5 // 16, (x0 + x1) / 2, 0, x1 - x0)
    print("DONE cards", flush=True)
