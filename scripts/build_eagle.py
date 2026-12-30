"""Cast stone eagle of the gate of chalet 84: sculpted from the photographs, written as a small indexed model.

    blender --background --python scripts/build_eagle.py [-- PREVIEW.png]

Solids (body, thighs, hooked beak, layered rock, one blade for each feather) are melted together by a voxel remesh, softened
like an old casting, then reduced. x: forward, y: side, z: up in Blender; x forward, y up, z side in the model written.
"""
import base64
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

OUT = Path(__file__).resolve().parents[1] / "src" / "buildings" / "eagleModel.json"
FACES = 7600

bpy.ops.wm.read_factory_settings(use_empty=True)
corners, sides, count_of = [], [], 0


def ball(detail):
    """Unit sphere: points, triangles."""
    rings = max(6, detail // 2)
    points = [(math.sin(math.pi * i / rings) * math.cos(2 * math.pi * k / detail), math.sin(math.pi * i / rings) * math.sin(2 * math.pi * k / detail), math.cos(math.pi * i / rings)) for i in range(rings + 1) for k in range(detail)]
    at = [(i * detail + k, i * detail + (k + 1) % detail, (i + 1) * detail + (k + 1) % detail, (i + 1) * detail + k) for i in range(rings) for k in range(detail)]
    return np.array(points), np.array([t for a, b, c, d in at for t in ((a, c, b), (a, d, c))])


BALLS = {n: ball(n) for n in (10, 12, 16, 18, 20)}


def solid(at, size, axis=(0, 0, 1), side=(0, 1, 0), detail=16):
    """Ellipsoid of half sizes (along `side`, across, along `axis`)."""
    z = Vector(axis).normalized()
    x = Vector(side)
    x = (x - z * x.dot(z)).normalized()
    y = z.cross(x)
    global count_of
    points, faces = BALLS[detail]
    corners.append((points * np.array(size)) @ np.array([x, y, z]) + np.array(at))
    sides.append(faces + count_of)
    count_of += len(points)


def limb(a, b, ra, rb, n=9):
    a, b = Vector(a), Vector(b)
    for i in range(n):
        t = i / (n - 1)
        r = ra + (rb - ra) * t
        solid(a.lerp(b, t), (r, r, r * 1.25), b - a, (0, 1, 0.01), 12)


def feather(root, tip, width, normal, thick=0.0055, bend=0.0, roll=0.0):
    """Long blade from `root` to `tip`, rounded at its end, its quill standing out a little; `roll` lifts one edge over the next blade."""
    root, tip, normal = Vector(root), Vector(tip), Vector(normal).normalized()
    along = tip - root
    side = normal.cross(along).normalized() * math.cos(roll) + normal * math.sin(roll)
    n = 9
    for i in range(n):
        t = (i + 0.5) / n
        w = width * (0.7 + 0.34 * math.sin(math.pi * min(1, t) ** 0.7)) * (1 if t < 0.82 else math.sqrt(max(0.2, 1 - ((t - 0.82) / 0.2) ** 2)))
        c = root + along * t + normal * bend * t * t
        solid(c, (w, thick, along.length / n * 0.85), along, side, 10)
    limb(root + normal * thick, root + along * 0.9 + normal * (thick * 0.8 + bend * 0.8), 0.0035, 0.002, 6)


H = Vector((-0.008, 0, -0.025))  # the head sits close to the shoulders
# Rock in worn layers.
for at, size, yaw in [((0, 0, 0.012), (0.085, 0.112, 0.024), 0), ((0.012, 0.006, 0.045), (0.074, 0.095, 0.022), 0.3), ((-0.006, -0.004, 0.074), (0.066, 0.082, 0.02), -0.2), ((0.02, 0.0, 0.1), (0.055, 0.062, 0.02), 0.1)]:
    solid(at, size, (0.05 * yaw, 0.03, 1), (math.sin(yaw), math.cos(yaw), 0), 20)
luck = np.random.default_rng(84)
for k in range(26):
    a, h = 2 * math.pi * luck.random(), luck.random()
    r = 0.072 - 0.03 * h
    solid((r * math.cos(a) * 1.12, r * math.sin(a), 0.012 + 0.09 * h), (0.03 + 0.014 * luck.random(), 0.02 + 0.01 * luck.random(), 0.011 + 0.007 * luck.random()), (0.5 * luck.random() - 0.25, 0.5 * luck.random() - 0.25, 1), (-math.sin(a), math.cos(a), 0), 12)

# Body leaning forward, breast, neck, head turned a little, brow and hooked beak.
for at, r in [((-0.052, 0, 0.196), 0.05), ((-0.03, 0, 0.222), 0.06), ((-0.004, 0, 0.252), 0.066), ((0.018, 0, 0.283), 0.063), ((0.03, 0, 0.308), 0.056), ((0.043, 0.003, 0.327), 0.049), ((0.058, 0.006, 0.341), 0.043), ((0.073, 0.009, 0.349), 0.038)]:
    solid(at, (r * 0.94, r * 0.9, r), (0.5, 0, 0.86), (0, 1, 0), 18)
solid(Vector((0.094, 0.011, 0.378)) + H, (0.03, 0.024, 0.036), (1, 0.12, -0.12), (0, 1, 0), 16)
for s in (-1, 1):
    limb(Vector((0.092, 0.011 + 0.017 * s, 0.391)) + H, Vector((0.122, 0.014 + 0.012 * s, 0.383)) + H, 0.0075, 0.005, 5)
for a, b, ra, rb in [((0.112, 0.013, 0.376), (0.135, 0.016, 0.374), 0.0165, 0.013), ((0.135, 0.016, 0.374), (0.15, 0.018, 0.362), 0.013, 0.008), ((0.15, 0.018, 0.362), (0.151, 0.018, 0.345), 0.008, 0.003), ((0.114, 0.013, 0.364), (0.14, 0.016, 0.36), 0.009, 0.005)]:
    limb(Vector(a) + H, Vector(b) + H, ra, rb, 6)
# Feathered thighs, toes and talons on the rock.
for s in (-1, 1):
    limb((-0.012, 0.036 * s, 0.215), (0.02, 0.045 * s, 0.146), 0.045, 0.024)
    limb((0.02, 0.045 * s, 0.146), (0.02, 0.043 * s, 0.114), 0.02, 0.015, 5)
    for k in range(7):
        a = 2 * math.pi * k / 7
        o = Vector((math.cos(a), math.sin(a), 0))
        feather(Vector((0.012, 0.043 * s, 0.178)) + o * 0.03, Vector((0.02, 0.045 * s, 0.128)) + o * 0.024, 0.011, o, 0.004)
    for a in (-0.5, 0.05, 0.6):
        toe = Vector((math.cos(a * s), math.sin(a * s), 0))
        p = Vector((0.022, 0.043 * s, 0.116))
        limb(p, p + toe * 0.03 + Vector((0, 0, 0.002)), 0.0095, 0.008, 5)
        limb(p + toe * 0.03 + Vector((0, 0, 0.002)), p + toe * 0.046 + Vector((0, 0, -0.018)), 0.0065, 0.0025, 5)
# Tail fanned down behind the rock.
for k in range(7):
    f = (k - 3) / 3
    feather((-0.052, 0.018 * f, 0.19), (-0.15 + 0.012 * abs(f), 0.062 * f, 0.07 + 0.012 * abs(f)), 0.0165, (-0.72, 0.1 * f, 0.62), 0.0042, 0.006, 0.35)
# Short feathers in rows down the back, the breast and the neck.
for i in range(10):
    t = i / 9 - 0.12
    centre, radius = Vector((-0.045, 0, 0.215)).lerp(Vector((0.06, 0.006, 0.342)), t), 0.064 - 0.024 * t - 0.012 * (1 - t) ** 3
    count = 13 - i // 2
    for k in range(count):
        a = 2 * math.pi * (k + 0.5 * (i % 2)) / count
        out = Vector((-0.8 * math.cos(a), math.sin(a), 0.5 * math.cos(a)))
        p = centre + out * radius
        feather(p + Vector((0.013, 0, 0.018)), p + Vector((-0.013, 0, -0.024)) + out * (0.011 - 0.004 * t), 0.0135 - 0.004 * t, out, 0.0042)

# Wings raised in a V: arm from the shoulder to the wrist, feathers opened like a hand, coverts over their roots.
for s in (-1, 1):
    up, back = Vector((0.06, 0.6 * s, 0.8)).normalized(), Vector((-1, 0.1 * s, 0.05)).normalized()
    face = up.cross(back).normalized()
    if face.y * s < 0:
        face = -face  # outer side of the wing
    shoulder = Vector((0.006, 0.043 * s, 0.288))

    def on(u, b, lift=0.0, shoulder=shoulder, up=up, back=back, face=face):
        return shoulder + up * u + back * b + face * lift

    arm = [(0.0, 0.0), (0.05, 0.012), (0.105, -0.008), (0.15, -0.004), (0.178, 0.008)]

    def along(t, arm=arm):
        k = min(len(arm) - 2, int(t * (len(arm) - 1)))
        f = t * (len(arm) - 1) - k
        return (arm[k][0] + (arm[k + 1][0] - arm[k][0]) * f, arm[k][1] + (arm[k + 1][1] - arm[k][1]) * f)

    for k in range(4):
        limb(on(*arm[k]), on(*arm[k + 1]), 0.019 - 0.0025 * k, 0.0165 - 0.0025 * k, 6)
    rows = [(14, 0.0, 1.0, 0.0175, 0.003), (12, 0.0, 0.62, 0.0165, 0.012), (11, 0.0, 0.36, 0.0155, 0.02)]
    for count, lift, reach, wide, high in rows:
        for k in range(count):
            t = k / (count - 1)
            u, b = along(0.04 + 0.96 * t)
            turn = math.radians(-18 + 108 * t ** 1.25)
            long = (0.115 + 0.075 * math.sin(math.pi * min(1, t * 0.78)) + 0.012 * (k % 2)) * reach
            root, tip = on(u, b + 0.004, lift), on(u + long * math.sin(turn), b + 0.004 + long * math.cos(turn), lift)
            # Both sides of the wing carry their feathers.
            for q in (1, -1):
                feather(root + face * high * q * 0.62, tip + face * high * q * 0.25, wide, face * q, 0.0036, 0.02 * q * reach, 0.42 * q)

data = bpy.data.meshes.new("eagle")
data.from_pydata(np.concatenate(corners).tolist(), [], np.concatenate(sides).tolist())
bird = bpy.data.objects.new("eagle", data)
bpy.context.scene.collection.objects.link(bird)
bpy.context.view_layer.objects.active = bird
bird.select_set(True)
for kind, name, options in [
    ("REMESH", "melt", {"mode": "VOXEL", "voxel_size": 0.0021, "adaptivity": 0}),
    ("SMOOTH", "worn", {"factor": 0.5, "iterations": 2}),
    ("DECIMATE", "light", {"ratio": 1.0}),
]:
    m = bird.modifiers.new(name, kind)
    for key, value in options.items():
        setattr(m, key, value)
    if kind == "DECIMATE":
        m.ratio = FACES / len(bird.data.polygons) / 2
    bpy.ops.object.modifier_apply(modifier=name)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.quads_convert_to_tris()
bpy.ops.object.mode_set(mode="OBJECT")
data = bird.data
points = np.array([(v.co.x, v.co.z, -v.co.y) for v in data.vertices])
faces = np.array([p.vertices[:] for p in data.polygons], np.uint16)
low, high = points.min(0), points.max(0)
packed = np.round((points - low) / (high - low) * 65535).astype("<u2")
OUT.write_text(json.dumps({"low": [round(float(v), 5) for v in low], "size": [round(float(v), 5) for v in high - low], "points": base64.b64encode(packed.tobytes()).decode(), "faces": base64.b64encode(faces.astype("<u2").tobytes()).decode()}) + "\n", encoding="utf8")
print(f"EAGLE {len(points)} points, {len(faces)} faces, box {low.round(3)} {high.round(3)}, {OUT.stat().st_size // 1024} KB")

if "--" in sys.argv:
    for p in data.polygons:
        p.use_smooth = True
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "MATCAP"
    scene.display.shading.show_cavity = True
    scene.render.resolution_x, scene.render.resolution_y = 700, 700
    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    camera.data.lens = 85
    scene.collection.objects.link(camera)
    scene.camera = camera
    name = sys.argv[sys.argv.index("--") + 1]
    for i, (yaw, rise) in enumerate([(20, 0.35), (75, 0.3), (140, 0.4), (200, 0.35), (285, 0.3), (330, 0.7)]):
        a = math.radians(yaw)
        spot = Vector((1.55 * math.cos(a), 1.55 * math.sin(a), 0.25 + rise * 0.6))
        camera.location = spot
        camera.rotation_euler = (Vector((0, 0, 0.27)) - spot).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = f"{name}_{i}.png"
        bpy.ops.render.render(write_still=True)
