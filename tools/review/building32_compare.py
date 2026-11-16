"""Inspect Villard building 32 from its uphill gable and both downhill sides."""
from shoot import shoot

poses = [
    {"name": "gable-road", "eye": [4.2, 49.0, 39.8], "target": [2.4, 48.4, 48.0], "fov": 60},
    {"name": "west-stair", "eye": [-8.5, 47.8, 46.5], "target": [-1.8, 47.9, 50.5], "fov": 62},
    {"name": "downhill-balcony", "eye": [1.8, 49.2, 66.2], "target": [3.0, 47.7, 53.6], "fov": 60},
]
shoot(poses, r"C:\Users\Quentin\AppData\Local\Temp\feissons-review-32\angles", (1000, 700))
