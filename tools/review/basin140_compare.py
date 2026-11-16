"""Three road and village viewpoints for the restored Villard wash shelter."""
from shoot import shoot

poses = [
    {"name": "road_south", "eye": [-1.2, 38.4, 80.0], "target": [1.0, 36.8, 74.3], "fov": 60},
    {"name": "road_east", "eye": [8.0, 39.0, 77.0], "target": [1.0, 37.0, 74.4], "fov": 60},
    {"name": "village_west", "eye": [-6.4, 40.0, 75.8], "target": [1.0, 37.0, 74.4], "fov": 55},
]
shoot(poses, r"C:\Users\Quentin\AppData\Local\Temp\building140\terrace", (1000, 700))
