"""Sun-infotech: exterior scene. Run: blender --background --python blender/exterior.py
WARNING: clears every object in the open Blender file.
Z up, storefront faces -Y, floor z=0, door centre at origin, 1 unit = 1 m."""
import math
import os
import random

import bpy

random.seed(7)


def clear_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for store in (bpy.data.meshes, bpy.data.curves, bpy.data.materials,
                  bpy.data.lights, bpy.data.cameras):
        for block in list(store):
            if block.users == 0:
                store.remove(block)


def material(name, color, rough=0.5, metal=0.0, emit=None, strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")

    def put(key, value):
        if key in bsdf.inputs:
            bsdf.inputs[key].default_value = value

    put("Base Color", (*color, 1.0))
    put("Roughness", rough)
    put("Metallic", metal)
    if emit:
        put("Emission Color", (*emit, 1.0))
        put("Emission", (*emit, 1.0))  # Blender 3.x name
        put("Emission Strength", strength)
    if alpha < 1.0:
        put("Alpha", alpha)
        if hasattr(mat, "surface_render_method"):
            mat.surface_render_method = "BLENDED"
        else:
            mat.blend_method = "BLEND"
    return mat


clear_scene()
scene = bpy.context.scene

M = {
    "road": material("WetRoad", (0.012, 0.014, 0.018), 0.08, 0.3),
    "puddle": material("Puddle", (0.008, 0.01, 0.016), 0.02, 0.6),
    "paving": material("WetPaving", (0.05, 0.052, 0.058), 0.18, 0.2),
    "kerb": material("Kerb", (0.18, 0.18, 0.19), 0.35),
    "wall": material("DarkWall", (0.025, 0.027, 0.032), 0.6),
    "frame": material("BlackMetal", (0.008, 0.008, 0.01), 0.3, 0.8),
    "steel": material("Steel", (0.45, 0.47, 0.5), 0.25, 1.0),
    "glass": material("Glass", (0.35, 0.55, 0.65), 0.03, 0.0, alpha=0.14),
    "plinth": material("Plinth", (0.6, 0.6, 0.62), 0.25),
    "white": material("SignWhite", (0.9, 0.9, 0.9), 0.4, emit=(1, 1, 1), strength=3.0),
    "blue": material("SignBlue", (0.01, 0.08, 0.5), 0.4, emit=(0.02, 0.25, 1.0), strength=5.0),
    "warm": material("WarmLamp", (1.0, 0.7, 0.4), 0.5, emit=(1.0, 0.62, 0.28), strength=6.0),
    "screen_a": material("ScreenBlue", (0.01, 0.03, 0.1), 0.15, emit=(0.05, 0.3, 0.9), strength=1.6),
    "screen_b": material("ScreenTeal", (0.01, 0.06, 0.06), 0.15, emit=(0.03, 0.7, 0.6), strength=1.3),
    "screen_c": material("ScreenViolet", (0.04, 0.01, 0.08), 0.15, emit=(0.45, 0.15, 0.9), strength=1.4),
}
SCREENS = [M["screen_a"], M["screen_b"], M["screen_c"]]


def link(obj, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    if parent:
        obj.parent = parent
    return obj


_cache = {}


def box_mesh(size, mat, offset=(0, 0, 0)):
    """Cuboid mesh, cached so identical items share one mesh."""
    key = (tuple(size), mat.name, tuple(offset))
    if key not in _cache:
        sx, sy, sz = (s / 2 for s in size)
        ox, oy, oz = offset
        verts = [(ox + x * sx, oy + y * sy, oz + z * sz)
                 for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1),
                 (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        mesh = bpy.data.meshes.new("box")
        mesh.from_pydata(verts, [], faces)
        mesh.materials.append(mat)
        _cache[key] = mesh
    return _cache[key]


def box(name, size, loc, mat, rot=(0, 0, 0), parent=None):
    return link(bpy.data.objects.new(name, box_mesh(size, mat)), loc, rot, parent)


def disc_mesh(radius, height, mat, segments=12):
    key = ("disc", radius, height, mat.name)
    if key not in _cache:
        ring = [(radius * math.cos(math.tau * i / segments),
                 radius * math.sin(math.tau * i / segments)) for i in range(segments)]
        verts = [(x, y, z) for z in (-height / 2, height / 2) for x, y in ring]
        n = segments
        faces = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
        faces += [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
        mesh = bpy.data.meshes.new("disc")
        mesh.from_pydata(verts, [], faces)
        mesh.materials.append(mat)
        _cache[key] = mesh
    return _cache[key]


def empty(name, loc):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_size = 0.3
    return link(obj, loc)


def point_light(name, loc, color, watts):
    light = bpy.data.lights.new(name, "POINT")
    light.color = color
    light.energy = watts
    light.shadow_soft_size = 0.15
    return link(bpy.data.objects.new(name, light), loc)


# ---------- Street and pavement ----------
box("Road", (18, 8, 0.1), (0, -7, -0.17), M["road"])
box("PavementBase", (14, 3, 0.11), (0, -1.5, -0.067), M["kerb"])
for ix in range(14):
    for iy in range(3):
        box("Paver", (0.985, 0.985, 0.02), (-6.5 + ix, -2.5 + iy, -0.01), M["paving"])
box("Kerb", (14, 0.18, 0.14), (0, -3.09, -0.07), M["kerb"])
for i in range(9):
    puddle = link(bpy.data.objects.new("Puddle", disc_mesh(0.5, 0.004, M["puddle"], 16)),
                  (random.uniform(-6, 6), random.uniform(-8, -3.8), -0.118))
    puddle.scale = (random.uniform(0.6, 1.8), random.uniform(0.4, 0.9), 1)
for x in range(-7, 8, 3):
    box("LaneMark", (1.4, 0.1, 0.004), (x, -6.5, -0.118), M["kerb"])

# ---------- Facade (10 m wide) ----------
for side in (-1, 1):
    box("Pillar", (0.3, 0.45, 3.1), (side * 4.85, 0.1, 1.55), M["wall"])
    box("DoorPost", (0.12, 0.3, 3.1), (side * 1.3, 0.05, 1.55), M["frame"])
box("Fascia", (10.0, 0.4, 1.5), (0, 0.08, 3.85), M["wall"])
box("Cornice", (10.3, 0.6, 0.14), (0, 0.02, 4.67), M["frame"])
box("Canopy", (10.0, 0.75, 0.1), (0, -0.4, 3.05), M["frame"])
box("DoorHeader", (2.48, 0.2, 0.28), (0, 0.05, 2.91), M["frame"])
box("Threshold", (2.48, 0.35, 0.012), (0, 0.06, 0.006), M["steel"])
box("Sensor", (0.22, 0.08, 0.07), (0, -0.09, 2.86), M["steel"])

# ---------- Sign ----------
curve = bpy.data.curves.new("SignCurve", "FONT")
curve.body = "Sun-infotech"
curve.size = 0.95
curve.align_x = "CENTER"
curve.align_y = "CENTER"
curve.extrude = 0.035
curve.offset = 0.012  # fakes a bold weight with the built-in font
curve.resolution_u = 3
text_obj = link(bpy.data.objects.new("SignCurveObj", curve))
depsgraph = bpy.context.evaluated_depsgraph_get()
text_mesh = bpy.data.meshes.new_from_object(text_obj.evaluated_get(depsgraph))
text_mesh.materials.clear()
text_mesh.materials.append(M["white"])
bpy.data.objects.remove(text_obj, do_unlink=True)
bpy.data.curves.remove(curve)
link(bpy.data.objects.new("SignText", text_mesh), (0, -0.17, 3.85), (math.radians(90), 0, 0))
for z in (3.27, 4.43):
    box("SignBar", (8.4, 0.05, 0.07), (0, -0.145, z), M["blue"])

# ---------- Sliding doors (origin = bottom centre of each panel) ----------
for name, side in (("Door_L", -1), ("Door_R", 1)):
    width, height = 1.19, 2.75
    door = link(bpy.data.objects.new(
        name, box_mesh((width - 0.1, 0.012, height - 0.14), M["glass"], (0, 0, height / 2))),
        (side * width / 2, 0.11, 0.015))
    for x in (-width / 2 + 0.025, width / 2 - 0.025):
        box(name + "_stile", (0.05, 0.05, height), (x, 0, height / 2), M["frame"], parent=door)
    for z in (0.035, height - 0.035):
        box(name + "_rail", (width - 0.1, 0.05, 0.07), (0, 0, z), M["frame"], parent=door)
    box(name + "_handle", (0.025, 0.03, 0.8), (-side * (width / 2 - 0.13), -0.04, 1.15),
        M["steel"], parent=door)


# ---------- Display windows ----------
def phone(x, y, z, w, h, screen):
    """Upright phone or tablet on a small stand, leaning back slightly."""
    box("Stand", (w * 0.7, 0.09, 0.05), (x, y, z + 0.025), M["steel"])
    body = box("Device", (w, 0.016, h), (x, y, z + 0.05 + h / 2), M["frame"],
               rot=(math.radians(-8), 0, 0))
    box("DeviceScreen", (w - 0.02, 0.002, h - 0.03), (0, -0.0095, 0), screen, parent=body)


def laptop(x, y, z, screen):
    box("LaptopBase", (0.62, 0.4, 0.025), (x, y, z + 0.0125), M["steel"])
    box("Keyboard", (0.52, 0.2, 0.003), (x, y + 0.04, z + 0.027), M["frame"])
    hinge = empty("LaptopHinge", (x, y + 0.2, z + 0.025))
    hinge.rotation_euler = (math.radians(-12), 0, 0)
    box("Lid", (0.62, 0.018, 0.4), (0, 0, 0.2), M["frame"], parent=hinge)
    box("LaptopScreen", (0.57, 0.002, 0.35), (0, -0.0105, 0.2), screen, parent=hinge)


for side in (-1, 1):
    cx, width = side * 3.03, 3.34
    box("WindowBase", (width, 0.85, 0.55), (cx, 0.3, 0.275), M["wall"])
    box("WindowShelf", (width - 0.06, 0.8, 0.04), (cx, 0.3, 0.57), M["plinth"])
    box("WindowGlow", (width - 0.1, 0.02, 0.025), (cx, -0.135, 0.5), M["blue"])
    box("WindowTop", (width, 0.2, 0.3), (cx, 0.05, 2.9), M["frame"])
    box("WindowGlass", (width, 0.012, 2.16), (cx, -0.08, 1.67), M["glass"])
    for x in (-width / 2, 0, width / 2):
        box("Mullion", (0.045, 0.07, 2.16), (cx + x, -0.08, 1.67), M["frame"])

for i in range(5):  # left: phones at the back, tablets in front
    x = -4.3 + i * 0.63
    box("Riser", (0.3, 0.26, 0.3), (x, 0.5, 0.74), M["plinth"])
    phone(x, 0.5, 0.89, 0.17, 0.34, SCREENS[i % 3])
for i in range(4):
    phone(-4.1 + i * 0.72, 0.12, 0.59, 0.36, 0.27, SCREENS[(i + 1) % 3])

for i in range(3):  # right: open laptops
    x = 1.95 + i * 1.08
    height = 0.3 if i == 1 else 0.14
    box("LaptopRiser", (0.72, 0.5, height), (x, 0.28, 0.59 + height / 2), M["plinth"])
    laptop(x, 0.24, 0.59 + height, SCREENS[i])

# ---------- Warm recessed lights ----------
for x in (-4.0, -2.4, -0.8, 0.8, 2.4, 4.0):
    link(bpy.data.objects.new("Downlight", disc_mesh(0.09, 0.015, M["warm"])), (x, -0.45, 2.995))
for x in (-3.0, 0.0, 3.0):
    point_light("WarmLight", (x, -0.45, 2.85), (1.0, 0.65, 0.35), 45)
point_light("SignGlow", (0, -0.9, 3.85), (0.2, 0.4, 1.0), 20)

# ---------- Camera path markers ----------
empty("CAM_street", (0, -9.0, 1.7))
empty("CAM_door", (0, -2.4, 1.6))


# ---------- Export ----------
def project_root():
    path = globals().get("__file__", "")
    if not os.path.isfile(path):  # run from Blender's Text Editor
        text = getattr(bpy.context.space_data, "text", None)
        path = bpy.path.abspath(text.filepath) if text else ""
    if not os.path.isfile(path):
        raise RuntimeError("Save exterior.py inside /blender first, then run it.")
    return os.path.dirname(os.path.dirname(os.path.abspath(path)))


out = os.path.join(project_root(), "web", "public", "models", "exterior.glb")
os.makedirs(os.path.dirname(out), exist_ok=True)
options = dict(filepath=out, export_format="GLB", export_yup=True, export_lights=True,
               export_cameras=False, export_apply=False, export_lighting_mode="COMPAT",
               export_import_convert_lighting_mode="COMPAT")
known = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
bpy.ops.export_scene.gltf(**{k: v for k, v in options.items() if k in known})
print("Exported", out)
