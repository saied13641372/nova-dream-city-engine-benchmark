#!/usr/bin/env python3
"""
RUN-28 PHASE 2 — Shared asset library generator.
Builds ONE procedural asset package (all original geometry + textures, CC0/self-generated)
used by every engine implementation so all engines render exactly the same scene.

Outputs:
  shared-assets/models/dream-city.glb
  shared-assets/textures/*.png (standalone copies for documentation)
  shared-assets/scene.json     (single source of truth for lighting/camera/profiles)
  shared-assets/ASSET_LICENSES.md (written separately)
"""
import json, os, math
import numpy as np
import trimesh
from PIL import Image, ImageFilter, ImageDraw
from trimesh.visual.material import PBRMaterial
from trimesh.visual.texture import TextureVisuals

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "shared-assets")
TEXDIR = os.path.join(ASSETS, "textures")
MODELDIR = os.path.join(ASSETS, "models")
os.makedirs(TEXDIR, exist_ok=True)
os.makedirs(MODELDIR, exist_ok=True)

rng = np.random.default_rng(28)

# ---------------------------------------------------------------- textures ---
def _noise_img(size, base, spread):
    n = rng.normal(0, spread, (size, size, 1)).repeat(3, axis=2)
    img = np.clip(np.array(base, dtype=float) + n, 0, 255).astype(np.uint8)
    return Image.fromarray(img)

def tex_grass(size=512):
    img = _noise_img(size, (78, 122, 52), 14).filter(ImageFilter.GaussianBlur(1.2))
    d = ImageDraw.Draw(img)
    for _ in range(260):  # darker grass patches
        x, y = rng.integers(0, size, 2); r = int(rng.integers(4, 22))
        d.ellipse([x-r, y-r, x+r, y+r], fill=(60, 98, 44))
    for _ in range(200):  # light dry blades
        x, y = rng.integers(0, size, 2)
        d.point((x, y), fill=(112, 138, 64))
    return img

def tex_road(size=512):
    img = _noise_img(size, (52, 52, 55), 10).filter(ImageFilter.GaussianBlur(1.0))
    d = ImageDraw.Draw(img)
    for _ in range(700):  # asphalt grain
        x, y = rng.integers(0, size, 2)
        d.point((x, y), fill=(38, 38, 40) if rng.random() < .5 else (66, 66, 70))
    # centre dashed line (v axis is road length in UV: use horizontal line at mid-height)
    for seg in range(8):
        x0 = seg * size // 8 + 12; x1 = x0 + size // 16
        d.rectangle([x0, size//2 - 4, x1, size//2 + 4], fill=(216, 210, 190))
    # solid edge lines
    d.rectangle([0, size//10, size, size//10 + 6], fill=(200, 198, 192))
    d.rectangle([0, size - size//10 - 6, size, size - size//10], fill=(200, 198, 192))
    return img

def tex_dirt(size=256):
    img = _noise_img(size, (128, 108, 82), 12).filter(ImageFilter.GaussianBlur(1.0))
    d = ImageDraw.Draw(img)
    for _ in range(160):
        x, y = rng.integers(0, size, 2); r = int(rng.integers(2, 9))
        d.ellipse([x-r, y-r, x+r, y+r], fill=(112, 94, 70))
    return img

def tex_facade(size=512, floors=4, cols=6):
    img = Image.new("RGB", (size, size), (176, 172, 164))
    d = ImageDraw.Draw(img)
    n = rng.normal(0, 6, (size, size, 1)).repeat(3, 2)
    img = Image.blend(img, Image.fromarray(np.clip(np.array(img, float)+n, 0, 255).astype(np.uint8)), .5)
    d = ImageDraw.Draw(img)
    mh, mw = size // floors, size // cols
    for f in range(floors):
        for c in range(cols):
            x0 = c*mw + mw//6; y0 = f*mh + mh//5
            x1 = c*mw + mw - mw//6; y1 = f*mh + mh - mh//6
            shade = 96 + int(rng.integers(-14, 14))
            d.rectangle([x0, y0, x1, y1], fill=(shade, shade+10, shade+16))
            d.rectangle([x0, y0, x1, y0+3], fill=(210, 210, 208))          # frame
            d.rectangle([(x0+x1)//2-1, y0, (x0+x1)//2+1, y1], fill=(200, 200, 198))
    d.rectangle([0, size-8, size, size], fill=(150, 148, 142))             # plinth line
    return img

def tex_roof(size=256):
    img = Image.new("RGB", (size, size), (96, 82, 74))
    d = ImageDraw.Draw(img)
    th = size // 10
    for row in range(10):
        off = (th // 2) if row % 2 else 0
        for col in range(-1, 11):
            x0 = col*th + off
            c = 96 + int(rng.integers(-10, 12))
            d.rectangle([x0+1, row*th+1, x0+th-1, (row+1)*th-1], fill=(c, c-12, c-18))
    return img

def tex_bark(size=128):
    img = _noise_img(size, (94, 72, 52), 10)
    d = ImageDraw.Draw(img)
    for _ in range(60):  # vertical streaks
        x = int(rng.integers(0, size)); y0 = int(rng.integers(0, size))
        ln = int(rng.integers(8, 40))
        d.line([x, y0, x, y0+ln], fill=(70, 52, 36), width=1)
    return img

def tex_foliage(size=256):
    img = _noise_img(size, (58, 96, 42), 16).filter(ImageFilter.GaussianBlur(1.0))
    d = ImageDraw.Draw(img)
    for _ in range(400):
        x, y = rng.integers(0, size, 2); r = int(rng.integers(1, 5))
        g = int(rng.integers(60, 120))
        d.ellipse([x-r, y-r, x+r, y+r], fill=(34, g, 28))
    return img

TEXTURES = {
    "grass.png":   tex_grass(),
    "road.png":    tex_road(),
    "dirt.png":    tex_dirt(),
    "facade.png":  tex_facade(),
    "roof.png":    tex_roof(),
    "bark.png":    tex_bark(),
    "foliage.png": tex_foliage(),
    "paint.png":   _noise_img(64, (250, 248, 246), 3),
}
for name, img in TEXTURES.items():
    img.save(os.path.join(TEXDIR, name))
    img.save(os.path.join(TEXDIR, name))  # keep master copy
print("textures written:", ", ".join(f"{n} ({im.size[0]}x{im.size[1]})" for n, im in TEXTURES.items()))

# ----------------------------------------------------------------- geometry ---
def merge_meshes(parts):
    """parts: list of (verts n,3 float, faces m,3 int, uvs n,2 float) -> merged arrays."""
    verts, faces, uvs, off = [], [], [], 0
    for v, f, uv in parts:
        verts.append(v); faces.append(f + off); uvs.append(uv); off += len(v)
    return np.concatenate(verts), np.concatenate(faces), np.concatenate(uvs)

def _box(sx, sy, sz, cx=0.0, cy=0.0, cz=0.0, uv_scale=0.5):
    hx, hy, hz = sx/2, sy/2, sz/2
    quads = [
        ([ hx, -hy, -hz], [ hx, -hy,  hz], [ hx,  hy,  hz], [ hx,  hy, -hz], sz, sy),  # +x
        ([-hx, -hy,  hz], [-hx, -hy, -hz], [-hx,  hy, -hz], [-hx,  hy,  hz], sz, sy),  # -x
        ([-hx,  hy, -hz], [-hx,  hy,  hz], [ hx,  hy,  hz], [ hx,  hy, -hz], sx, sz),  # +y (top)
        ([-hx, -hy,  hz], [-hx, -hy, -hz], [ hx, -hy, -hz], [ hx, -hy,  hz], sx, sz),  # -y (bottom)
        ([-hx, -hy,  hz], [ hx, -hy,  hz], [ hx,  hy,  hz], [-hx,  hy,  hz], sx, sy),  # +z
        ([ hx, -hy, -hz], [-hx, -hy, -hz], [-hx,  hy, -hz], [ hx,  hy, -hz], sx, sy),  # -z
    ]
    verts, uvs, faces = [], [], []
    for q in quads:
        corners, du, dv = q[:4], q[4], q[5]
        base = len(verts)
        for (x, y, z) in corners:
            verts.append((x + cx, y + cy, z + cz))
        u2, v2 = du*uv_scale, dv*uv_scale
        uvs += [(0, 0), (u2, 0), (u2, v2), (0, v2)]
        faces += [(base, base+1, base+2), (base, base+2, base+3)]
    return (np.array(verts, dtype=np.float32),
            np.array(faces, dtype=np.int64),
            np.array(uvs, dtype=np.float32))

def _cylinder(r, h, seg=16, cx=0.0, cy=0.0, cz=0.0, uv_scale=1.0):
    verts, uvs, faces = [], [], []
    for i in range(seg):
        a = 2*math.pi*i/seg
        verts.append((cx + r*math.cos(a), cy - h/2, cz + r*math.sin(a)))
        verts.append((cx + r*math.cos(a), cy + h/2, cz + r*math.sin(a)))
        u, v = seg*uv_scale*r*0.3, h*uv_scale
        uvs.append((u*i/seg, 0)); uvs.append((u*i/seg, v))
    for i in range(seg):
        j = (i+1) % seg
        a, b, c, d = 2*i, 2*i+1, 2*j+1, 2*j
        faces += [(a, b, c), (a, c, d)]
    # caps
    tb, bb = len(verts), len(verts)+1
    verts += [(cx, cy+h/2, cz), (cx, cy-h/2, cz)]
    uvs += [(0.5, 0.5), (0.5, 0.5)]
    for i in range(seg):
        j = (i+1) % seg
        faces += [(tb, 2*j+1, 2*i+1)]
        faces += [(bb, 2*i, 2*j)]
    return (np.array(verts, dtype=np.float32),
            np.array(faces, dtype=np.int64),
            np.array(uvs, dtype=np.float32))

def _sphere_uv(r, seg_u=16, seg_v=10, cx=0.0, cy=0.0, cz=0.0, squash=1.0, uv_scale=1.0):
    verts, uvs = [], []
    for i in range(seg_v+1):
        phi = math.pi*i/seg_v
        for j in range(seg_u+1):
            th = 2*math.pi*j/seg_u
            x = math.sin(phi)*math.cos(th); z = math.sin(phi)*math.sin(th); y = math.cos(phi)
            verts.append((cx + r*x, cy + r*y*squash, cz + r*z))
            uvs.append((seg_u*uv_scale*j/seg_u, seg_v*uv_scale*i/seg_v))
    faces = []
    for i in range(seg_v):
        for j in range(seg_u):
            a = i*(seg_u+1)+j; b = a+1; c = a+seg_u+1; d = c+1
            faces += [(a, c, b), (b, c, d)]
    return (np.array(verts, dtype=np.float32),
            np.array(faces, dtype=np.int64),
            np.array(uvs, dtype=np.float32))

def _terrain(size=140, res=88):
    xs = np.linspace(-size/2, size/2, res+1)
    zs = np.linspace(-size/2, size/2, res+1)
    X, Z = np.meshgrid(xs, zs)
    H = np.zeros_like(X)
    # gentle rolling hills away from the built area (|z|<=36 kept flat, road corridor flat)
    hill_mask = np.clip((np.abs(Z) - 36) / 14.0, 0, 1)
    ridge = (3.2*np.exp(-((X-38)**2 + (Z-55)**2)/900) +
             4.0*np.exp(-((X+42)**2 + (Z+52)**2)/1100) +
             2.6*np.exp(-((X+30)**2 + (Z-60)**2)/700) +
             3.4*np.exp(-((X-45)**2 + (Z+40)**2)/800) +
             1.4*np.sin(X/9.0)*np.cos(Z/11.0))
    micro = 0.18*np.sin(X*1.7)*np.sin(Z*1.3) + 0.10*np.sin(X*4.1 + 1.2)*np.sin(Z*3.7)
    H = hill_mask*(ridge) + hill_mask*1.5*micro
    verts = np.stack([X.ravel(), H.ravel(), Z.ravel()], axis=1)
    uvs = np.stack([(X.ravel()+size/2)/size*12, (Z.ravel()+size/2)/size*12], axis=1)
    faces = []
    for i in range(res):
        for j in range(res):
            a = i*(res+1)+j; b = a+1; c = a+res+1; d = c+1
            faces += [(a, c, b), (b, c, d)]
    return (verts.astype(np.float32), np.array(faces, np.int64), uvs.astype(np.float32))

# ------------------------------------------------------------------ meshes ---
mesh_defs = {}   # name -> (verts, faces, uvs)

mesh_defs["terrain"] = _terrain()
mesh_defs["road"] = _box(130, 0.06, 8, cy=0.03, uv_scale=1/16)
mesh_defs["path_1"] = _box(2.2, 0.05, 7, cx=-25, cy=0.02, cz=8.5, uv_scale=1/3)
mesh_defs["path_2"] = _box(2.2, 0.05, 7, cx=0,   cy=0.02, cz=8.5, uv_scale=1/3)
mesh_defs["path_3"] = _box(2.2, 0.05, 7, cx=22,  cy=0.02, cz=8.5, uv_scale=1/3)

# Buildings: walls (facade), roof slab (roof), front door slab on facade
BLD = [(1, -25, 10, 9, 12), (2, 0, 8, 7, 10), (3, 22, 12, 8, 14)]  # id,x,w,h,d
for bid, bx, bw, bh, bd in BLD:
    mesh_defs[f"building_{bid}_walls"] = _box(bw, bh, bd, cx=bx, cy=bh/2, cz=16, uv_scale=1/max(bw, bh))
    mesh_defs[f"building_{bid}_roof"] = _box(bw+0.8, 0.4, bd+0.8, cx=bx, cy=bh+0.2, cz=16, uv_scale=1/6)
    mesh_defs[f"building_{bid}_door"] = _box(1.6, 2.4, 0.2, cx=bx, cy=1.2, cz=16-bd/2-0.02, uv_scale=0.5)

# Vehicle: body + cabin merged (car paint); wheels shared mesh x4
car_v, car_f, car_uv = merge_meshes([
    _box(4.2, 1.0, 1.8, cy=0.75),                                  # body
    _box(2.3, 0.75, 1.6, cx=-0.25, cy=1.62),                       # cabin
    _box(0.15, 0.5, 1.7, cx=2.12, cy=0.85),                        # front bumper hint
])
mesh_defs["vehicle_body"] = (car_v, car_f, car_uv)
mesh_defs["vehicle_wheel"] = _cylinder(0.36, 0.26, seg=18)
# rotate wheels so axle is along z: swap x<->y handled by node transform in scene

# Shared tree trunk + foliage
mesh_defs["tree_trunk"] = _cylinder(0.22, 2.6, seg=10, cy=1.3)
mesh_defs["tree_foliage"] = merge_meshes([
    _sphere_uv(1.5, 14, 9, cy=3.4, squash=0.85),
    _sphere_uv(1.0, 12, 8, cx=0.8, cy=2.8, squash=0.8),
    _sphere_uv(0.9, 12, 8, cx=-0.7, cy=3.0, squash=0.8),
])
mesh_defs["bush"] = _sphere_uv(0.7, 12, 8, cy=0.45, squash=0.6)

# ------------------------------------------------------------ scene layout ---
TREES = [(-14, 30, 1.1), (-6, 34, 0.9), (8, 32, 1.0), (18, 36, 1.15), (30, 30, 0.85),
         (-34, 30, 1.0), (36, 28, 1.1), (-44, 24, 0.95), (44, 22, 1.05), (-18, -28, 1.0),
         (12, -30, 1.1), (38, -32, 0.9), (-38, -34, 1.0), (26, -26, 0.85)]
BUSHES = [(-19, 9.6, 1.0), (-21, 9.8, 0.8), (-5, 9.6, 0.9), (5, 9.7, 1.0),
          (17, 9.6, 0.85), (27, 9.8, 1.0), (-30, 9.7, 0.9), (34, 9.6, 0.95)]
WHEELS = [(1.45, 0.36, 0.86), (1.45, 0.36, -0.86), (-1.45, 0.36, 0.86), (-1.45, 0.36, -0.86)]

# --------------------------------------------------------------- materials ---
def mat(name, tex_img, rough, metal, tint=(1.0, 1.0, 1.0, 1.0)):
    return PBRMaterial(name=name, baseColorTexture=tex_img, baseColorFactor=tint,
                       roughnessFactor=rough, metallicFactor=metal)

MATS = {
    "terrain":  mat("terrain_grass", TEXTURES["grass.png"], 0.95, 0.0),
    "road":     mat("asphalt", TEXTURES["road.png"], 0.88, 0.0),
    "path":     mat("dirt_path", TEXTURES["dirt.png"], 0.95, 0.0),
    "facade":   mat("building_facade", TEXTURES["facade.png"], 0.72, 0.04),
    "roof":     mat("roof_tiles", TEXTURES["roof.png"], 0.85, 0.02),
    "door":     mat("door_wood", TEXTURES["bark.png"], 0.7, 0.0),
    "carpaint": mat("car_paint", TEXTURES["paint.png"], 0.32, 0.65, tint=(0.72, 0.20, 0.13, 1)),
    "wheel":    mat("wheel_rubber", TEXTURES["bark.png"], 0.95, 0.0, tint=(0.10, 0.10, 0.11, 1)),
    "trunk":    mat("tree_bark", TEXTURES["bark.png"], 0.95, 0.0),
    "foliage":  mat("tree_foliage", TEXTURES["foliage.png"], 0.9, 0.0),
    "bush":     mat("bush_foliage", TEXTURES["foliage.png"], 0.92, 0.0),
}

def add_visual(mesh_arrays, material):
    v, f, uv = mesh_arrays
    # process=False is critical: merging vertices would destroy the per-face UVs
    m = trimesh.Trimesh(vertices=v, faces=f, process=False)
    m.visual = TextureVisuals(uv=uv, image=material.baseColorTexture, material=material)
    return m

scene = trimesh.Scene()

def place(name, mesh_arrays, material, transform=None):
    m = add_visual(mesh_arrays, material)
    scene.add_geometry(m, node_name=name, geom_name=name + "_geom", transform=transform)

place("terrain", mesh_defs["terrain"], MATS["terrain"])
place("road", mesh_defs["road"], MATS["road"])
place("path_1", mesh_defs["path_1"], MATS["path"])
place("path_2", mesh_defs["path_2"], MATS["path"])
place("path_3", mesh_defs["path_3"], MATS["path"])

def rot_x90():  # wheels: cylinder axis is +y; rotate 90 deg about X so axle lies along Z (car width)
    return trimesh.transformations.rotation_matrix(math.pi/2, [1, 0, 0])

for bid, bx, bw, bh, bd in BLD:
    place(f"building_{bid}_walls", mesh_defs[f"building_{bid}_walls"], MATS["facade"])
    place(f"building_{bid}_roof", mesh_defs[f"building_{bid}_roof"], MATS["roof"])
    place(f"building_{bid}_door", mesh_defs[f"building_{bid}_door"], MATS["door"])

car_tf = trimesh.transformations.translation_matrix([10, 0, 2])
place("vehicle_body", mesh_defs["vehicle_body"], MATS["carpaint"], transform=car_tf)
for i, (wx, wy, wz) in enumerate(WHEELS):
    tf = car_tf @ trimesh.transformations.translation_matrix([wx, wy, wz]) @ rot_x90()
    place(f"vehicle_wheel_{i}", mesh_defs["vehicle_wheel"], MATS["wheel"], transform=tf)

for i, (tx, tz, s) in enumerate(TREES):
    tf = trimesh.transformations.translation_matrix([tx, 0.0, tz]) @ \
         trimesh.transformations.scale_matrix(s)
    # terrain height at (tx,tz) so trees sit on the ground
    _, hf, _ = mesh_defs["terrain"]
    H = hf[:, 0]
    h = 0.0 if abs(tz) < 36 else (2.0 * (1 if tz > 0 else -1)) * min(1.0, (abs(tz)-36)/14) * 1.6
    tf[1, 3] = h
    place(f"tree_trunk_{i}", mesh_defs["tree_trunk"], MATS["trunk"], transform=tf)
    place(f"tree_foliage_{i}", mesh_defs["tree_foliage"], MATS["foliage"], transform=tf)

for i, (bx, bz, s) in enumerate(BUSHES):
    tf = trimesh.transformations.translation_matrix([bx, 0.0, bz]) @ \
         trimesh.transformations.scale_matrix(s)
    place(f"bush_{i}", mesh_defs["bush"], MATS["bush"], transform=tf)

glb_path = os.path.join(MODELDIR, "dream-city.glb")
scene.export(glb_path)
size = os.path.getsize(glb_path)
tris = sum(g.faces.shape[0] for g in scene.geometry.values())
print(f"GLB written: {glb_path}  size={size} bytes  unique_geoms={len(scene.geometry)}  tris(unique)={tris}")

# ------------------------------------------------------------- scene.json ---
def norm(v):
    a = np.array(v, dtype=float)
    return (a / np.linalg.norm(a)).round(4).tolist()

sun_dir = norm([-0.55, -0.80, -0.35])           # direction light travels (towards ground)
scene_json = {
    "meta": {
        "name": "NOVA DREAM CITY — shared benchmark scene",
        "version": "1.0.0",
        "generator": "scripts/build_assets.py",
        "glb": "../shared-assets/models/dream-city.glb",
        "requirement": "ALL engines must use this file for lighting, cameras, profiles and vehicle behaviour.",
    },
    "sun": {
        "direction": sun_dir,
        "sun_position": norm([-x for x in sun_dir]),  # towards sky, for sky shading
        "intensity": 2.6,
        "color": [1.0, 0.95, 0.86],
    },
    "ambient": {"hemisphere": {"sky": [0.55, 0.65, 0.80], "ground": [0.42, 0.40, 0.33], "intensity": 0.75}},
    "sky": {"top": [0.30, 0.52, 0.85], "horizon": [0.86, 0.90, 0.94], "ground": [0.35, 0.34, 0.31], "model": "gradient_dome"},
    "cameras": {
        "orbit_initial": {"position": [38, 18, 46], "target": [0, 3, 2], "fov_deg": 55, "min_radius": 4, "max_radius": 90},
        "walk_initial": {"position": [28, 1.7, 12], "yaw_deg": -135, "pitch_deg": 0, "eye_height": 1.7, "speed": 5.0},
    },
    "vehicle": {"start_position": [10, 0, 2], "axis": "x", "speed_ms": 6.0, "bounds_x": [-45, 45], "wheel_spin_axis": "z"},
    "interactables": {
        "buildings": ["building_1_walls", "building_2_walls", "building_3_walls"],
        "vehicle": ["vehicle_body", "vehicle_wheel_0", "vehicle_wheel_1", "vehicle_wheel_2", "vehicle_wheel_3"],
        "select_hint": "Any node whose name contains 'building_' or 'vehicle_' is selectable.",
    },
    "profiles": {
        "realistic": {"shadow_map_size": 2048, "pixel_ratio": "device", "antialias": True,
                       "tone_mapping": "ACES", "bloom": True, "environment": "hemisphere+sun", "texture_filter": "trilinear"},
        "mobile": {"shadow_map_size": 1024, "pixel_ratio": "min(devicePixelRatio, 1.5)", "antialias": True,
                    "tone_mapping": "neutral", "bloom": False, "environment": "hemisphere+sun", "texture_filter": "trilinear",
                    "notes": "single directional shadow, no post-processing, capped pixel ratio, static camera background not rendered when idle"},
    },
}
scene_json_path = os.path.join(ASSETS, "scene.json")
with open(scene_json_path, "w") as fh:
    json.dump(scene_json, fh, indent=2)
print("scene.json written:", scene_json_path)

# ------------------------------------------------------------ asset manifest -
manifest = {
    "glb_bytes": size, "unique_geometries": len(scene.geometry),
    "unique_triangles": int(tris),
    "textures": {n: list(im.size) for n, im in TEXTURES.items()},
    "scene_nodes": len(scene.graph.nodes_geometry),
}
with open(os.path.join(ASSETS, "asset_manifest.json"), "w") as fh:
    json.dump(manifest, fh, indent=2)
print("asset_manifest.json:", json.dumps(manifest))
