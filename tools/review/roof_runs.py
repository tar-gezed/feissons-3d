"""Re-split the material runs of a reconstructed roof by a line: roof_runs.py FID a b c MAT1 COL1 MAT2 COL2

Triangles whose centroid satisfies a*x + b*z + c < 0 get (MAT1, COL1), the others (MAT2, COL2); the mesh
is reordered so that each side is one contiguous run (addReconstructedRoof applies runs[k] to the
triangles between runs[k-1][0] and runs[k][0]). Colours are hex strings.
"""
import sys, json, base64, gzip
from common import HTML, html_block, write_html
fid, a, b, c, m1, c1, m2, c2 = sys.argv[1], *map(float, sys.argv[2:5]), sys.argv[5], int(sys.argv[6], 16), sys.argv[7], int(sys.argv[8], 16)
text = HTML.read_bytes().decode("utf8")
data = json.loads(gzip.decompress(base64.b64decode(json.loads(html_block(text.encode(), "reconstructed-roofs")))))
r = data["roofs"][fid]; m = r["mesh"]
tris = [m[i:i + 9] for i in range(0, len(m), 9)]
side = lambda t: a * (t[0] + t[3] + t[6]) / 3 + b * (t[1] + t[4] + t[7]) / 3 + c < 0
one = [t for t in tris if side(t)]; two = [t for t in tris if not side(t)]
r["mesh"] = [v for t in one + two for v in t]
r["materialRuns"] = [[len(one), m1, c1], [len(one) + len(two), m2, c2]]
packed = json.dumps(base64.b64encode(gzip.compress(json.dumps(data, separators=(",", ":")).encode(), 9)).decode())
s = text.find('id="reconstructed-roofs"'); s = text.find(">", s) + 1; e = text.find("</script>", s)
write_html((text[:s] + packed + text[e:]).encode("utf8"))
print(fid, len(one), "+", len(two), "triangles")
