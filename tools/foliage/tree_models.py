"""Procedural alpine trees (numpy only), shared by the path-traced impostors and the real-time meshes.

Every tree is normalised: trunk base at the origin, y up, height 1, crown diameter close to `width`.
Frame: x east, y up, z south, as in the scene; Blender conversion happens in bake_trees.py.
"""
import numpy as np

SPECIES = [
    # Spruces and larches, wild_models.py.
    dict(name="spruce_a", kind="spruce"),
    dict(name="spruce_b", kind="spruce"),
    dict(name="spruce_c", kind="spruce"),
    # Broadleaves of the lanes, wild_models.py: painted yellow-green, the page tints their leaves.
    dict(name="ash", kind="ash"),
    dict(name="birch", kind="birch"),
    dict(name="walnut", kind="ash"),
    dict(name="maple", kind="maple"),
    dict(name="larch_a", kind="larch"),
    dict(name="larch_b", kind="larch"),
    dict(name="hazel", kind="maple"),  # garden shrubs, leafy down to the grass
    dict(name="ash_late", kind="ash"),  # late October: a few leaves left on fine twigs
    dict(name="willow", kind="willow"),  # wild_models.py
    # Fruit trees grown by orchard_models.py: `width` is the one their meshes are stored with.
    dict(name="cherry_a", kind="cherry"),
    dict(name="cherry_b", kind="cherry"),
    dict(name="apple_a", kind="apple"),
    dict(name="apple_b", kind="apple"),
    # Trees of sprays, wild_models.py.
    dict(name="pine_a", kind="pine"),
    dict(name="pine_b", kind="pine"),
    dict(name="beech_a", kind="beech"),
    dict(name="beech_b", kind="beech"),
    dict(name="cherry_gold", kind="goldcherry"),  # orchard_models.py, all its leaves on
    # Old trees alone in a meadow, wild_models.py: painted and tinted as those of the lanes.
    dict(name="ash_field", kind="ash"),
    dict(name="maple_field", kind="maple"),
]


def norm(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


# ---------------------------------------------------------------- mesh helpers
def tubes(P0, P1, r0, r1, sides):
    """Open tubes along many segments: vertices, normals, quads as triangles."""
    d = norm(P1 - P0)
    ref = np.where(np.abs(d[:, 1:2]) > 0.9, np.array([[1.0, 0, 0]]), np.array([[0.0, 1, 0]]))
    u = norm(np.cross(ref, d))
    v = np.cross(d, u)
    a = np.arange(sides) * 2 * np.pi / sides
    ring = u[:, None] * np.cos(a)[None, :, None] + v[:, None] * np.sin(a)[None, :, None]
    lo = P0[:, None] + ring * r0[:, None, None]
    hi = P1[:, None] + ring * r1[:, None, None]
    n = len(P0)
    V = np.concatenate([lo, hi], 1).reshape(-1, 3)
    N = np.concatenate([ring, ring], 1).reshape(-1, 3)
    i = np.arange(sides)
    j = (i + 1) % sides
    q = np.stack([i, i + sides, j + sides, i, j + sides, j], 1).reshape(-1)
    F = (np.arange(n)[:, None] * 2 * sides + q[None]).reshape(-1, 3)
    return V, N, F


# ---------------------------------------------------------------- real-time meshes


def visibility(points, blockers, extent=0.62, n=30, density=9.0):
    """Share of the sky seen from each point through the foliage (voxel march): the crown's own shade."""
    grid = np.zeros((n, n, n))
    ij = ((blockers + np.array([extent, 0.05, extent])) / np.array([2 * extent, 1.1, 2 * extent]) * n).astype(int)
    ij = np.clip(ij, 0, n - 1)
    np.add.at(grid, tuple(ij.T), 1.0)
    grid *= density / np.percentile(grid[grid > 0], 80)
    k = np.arange(26) + 0.5
    y = 1 - k / 26 * 1.25
    a = k * 2.39996
    dirs = np.stack([np.cos(a) * np.sqrt(np.maximum(0, 1 - y * y)), y, np.sin(a) * np.sqrt(np.maximum(0, 1 - y * y))], 1)
    w = np.maximum(0.12, dirs[:, 1])
    vis = np.zeros(len(points))
    for d, wd in zip(dirs, w):
        t = np.zeros(len(points))
        for s in np.arange(0.035, 0.42, 0.028):
            q = points + d * s
            c = ((q + np.array([extent, 0.05, extent])) / np.array([2 * extent, 1.1, 2 * extent]) * n).astype(int)
            ok = ((c >= 0) & (c < n)).all(1)
            t[ok] += grid[tuple(c[ok].T)] * 0.028
        vis += wd * np.exp(-t * 1.0)
    return vis / w.sum()
