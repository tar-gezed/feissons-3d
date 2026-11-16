"""Rectilinear views cut from the local equirectangular Street View panoramas."""
from functools import lru_cache
import math
import cv2, numpy as np
from PIL import Image
from common import STREET, ground, load_index

cv2.setNumThreads(4)
_index = None


def index():
    global _index
    if _index is None:
        _index = load_index()
        _index["by_id"] = {p["id"]: p for p in _index["panoramas"]}
        _index["by_number"] = {b["number"]: b for b in _index["buildings"]}
    return _index


@lru_cache(maxsize=4)
def panorama(pano_id, reduce=2):
    flag = {1: cv2.IMREAD_COLOR, 2: cv2.IMREAD_REDUCED_COLOR_2, 4: cv2.IMREAD_REDUCED_COLOR_4}[reduce]
    return cv2.imread(str(STREET / "web" / f"{pano_id}.jpg"), flag)


def basis(yaw, pitch, roll=0.0):
    s, c = np.sin(yaw), np.cos(yaw)
    forward = np.array([s * np.cos(pitch), np.sin(pitch), -c * np.cos(pitch)])
    right = np.array([c, 0, s])
    upward = np.cross(right, forward)
    return np.stack([right * np.cos(roll) - upward * np.sin(roll), right * np.sin(roll) + upward * np.cos(roll), forward])


def eye_of(pano):
    """Camera position in the scene frame.

    Google altitudes (EXIF GPSAltitude / manifest elevation) are 0.5-1 m off the IGN terrain, so the eye
    is placed 2.5 m above the model ground (Street View mast height); the Google value is the fallback.
    Horizontal positions are good to about 1 m, with outliers of 2-3 m where the car manoeuvred.
    """
    x, z = pano["xz"]
    try:
        return [x, ground(x, z) + 2.5, z]
    except ValueError:
        return [x, pano["elevation"] - 1200, z]


def view(pano, target, size=(1000, 700), hfov=70, reduce=2):
    """Return (PIL image, eye) looking from the panorama towards target=[x,y,z] (scene frame)."""
    eye = eye_of(pano)
    dx, dy, dz = target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]
    # Scene north (-z) is Lambert-93 grid north; panorama headings are true bearings.
    yaw = math.atan2(dx, -dz) + math.radians(CONVERGENCE)
    pitch = math.atan2(dy, math.hypot(dx, dz))
    width, height = size
    f = width / (2 * np.tan(np.radians(hfov / 2)))
    X, Y = np.meshgrid((np.arange(width) + .5 - width / 2) / f, (height / 2 - .5 - np.arange(height)) / f)
    rays = np.stack([X, Y, np.ones_like(X)], axis=-1) @ basis(yaw, pitch)
    cam = basis(np.radians(pano["heading_deg"]), -np.radians(pano["pitch_deg"]), np.radians(pano["roll_deg"]))
    local = rays @ cam.T
    theta = np.arctan2(local[..., 0], local[..., 2])
    phi = np.arctan2(local[..., 1], np.hypot(local[..., 0], local[..., 2]))
    im = panorama(pano["id"], reduce)
    h, w = im.shape[:2]
    px = ((theta / (2 * np.pi) + .5) % 1) * w
    py = np.clip((.5 - phi / np.pi) * h, 0, h - 1)
    out = cv2.remap(im, px.astype("float32"), py.astype("float32"), cv2.INTER_AREA if reduce == 1 else cv2.INTER_LINEAR,
                    borderMode=cv2.BORDER_WRAP)
    return Image.fromarray(out[:, :, ::-1]), eye


# Grid convergence at the village (6.56 E, Lambert-93 central meridian 3 E, n = 0.7256):
# true bearing = grid azimuth + CONVERGENCE.
CONVERGENCE = (6.56 - 3.0) * 0.7256


def vfov(hfov, size):
    return math.degrees(2 * math.atan(math.tan(math.radians(hfov / 2)) * size[1] / size[0]))
