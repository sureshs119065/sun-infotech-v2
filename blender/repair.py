import bpy, math, os
from mathutils import Vector
NAME = "SunInfotech_Repair"
# Rebuilds only this scene; other scenes are not touched.
sc = bpy.data.scenes.get(NAME) or bpy.data.scenes.new(NAME)
for o in list(sc.collection.all_objects):
    bpy.data.objects.remove(o)
if bpy.context.window: bpy.context.window.scene = sc
elif bpy.context.window_manager.windows: bpy.context.window_manager.windows[0].scene = sc

C = {}
def mat(n, col, rough=0.5, metal=0.0, glow=0.0, alpha=1.0):
    m = bpy.data.materials.get("SIN_" + n) or bpy.data.materials.new("SIN_" + n)
    m.use_nodes = True
    b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    for k, v in (("Base Color", (*col, 1)), ("Roughness", rough), ("Metallic", metal),
                 ("Emission Color", (*col, 1)), ("Emission Strength", glow), ("Alpha", alpha)):
        b.inputs[k].default_value = v
    m.diffuse_color = (*col, alpha)
    if alpha < 1: m.surface_render_method = "BLENDED"
    C[n] = m
mat("tile", (0.72,0.73,0.75), 0.08); mat("wall", (0.35,0.34,0.33), 0.7)
mat("ceil", (0.5,0.5,0.5), 0.8); mat("wood", (0.22,0.09,0.03), 0.45)
mat("dark", (0.015,0.015,0.018), 0.4, 0.3); mat("metal", (0.3,0.32,0.35), 0.3, 1)
mat("silver", (0.65,0.67,0.7), 0.25, 1); mat("glass", (0.5,0.7,0.8), 0.03, alpha=0.18)
mat("white", (0.8,0.8,0.82), 0.35); mat("led", (0.02,0.2,1), glow=5)
mat("lamp", (1,0.85,0.65), glow=4); mat("warm", (1,0.55,0.2), glow=2)
mat("blue", (0.05,0.3,0.9), glow=1.5); mat("mat", (0.01,0.1,0.45), 0.8)
mat("bin", (0.015,0.12,0.6), 0.4); mat("polo", (0.008,0.025,0.11), 0.85)
mat("skin", (0.48,0.23,0.12), 0.6); mat("hair", (0.012,0.007,0.005), 0.6)
mat("pcb", (0.01,0.2,0.07), 0.4); mat("red", (0.6,0.02,0.02), 0.4)
mat("hit", (1,0,1), alpha=0.0)

cache = {}
def add(name, mesh, loc, rot=(0,0,0)):
    o = bpy.data.objects.new(name, mesh); sc.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    return o
def made(key, verts, faces, m):
    if key not in cache:
        me = bpy.data.meshes.new("rep"); me.from_pydata(verts, [], faces)
        me.materials.append(C[m]); cache[key] = me
    return cache[key]
def box(n, size, loc, m, rot=(0,0,0)):
    v = [(x*size[0]/2, y*size[1]/2, z*size[2]/2) for x in (-1,1) for y in (-1,1) for z in (-1,1)]
    f = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    return add(n, made(("b", size, m), v, f, m), loc, rot)
def cyl(n, r1, r2, h, loc, m, rot=(0,0,0), seg=10):
    ring = [(math.cos(math.tau*i/seg), math.sin(math.tau*i/seg)) for i in range(seg)]
    v = [(x*r, y*r, z) for r, z in ((r1,-h/2), (r2,h/2)) for x, y in ring]
    f = [(i,(i+1)%seg,(i+1)%seg+seg,i+seg) for i in range(seg)]
    f += [tuple(reversed(range(seg))), tuple(range(seg, 2*seg))]
    return add(n, made(("c", r1, r2, h, m, seg), v, f, m), loc, rot)
def rod(a, b, r1, r2, m):
    a, b = Vector(a), Vector(b); d = b - a
    cyl("Rod", r1, r2, d.length, (a+b)/2, m, d.to_track_quat("Z", "Y").to_euler(), 8)
def ball(loc, r, m, sz=1.0, seg=12, rings=8):
    v = [(r*math.sin(math.pi*j/rings)*math.cos(math.tau*i/seg),
          r*math.sin(math.pi*j/rings)*math.sin(math.tau*i/seg),
          r*sz*math.cos(math.pi*j/rings)) for j in range(rings+1) for i in range(seg)]
    f = [(j*seg+i, (j+1)*seg+i, (j+1)*seg+(i+1)%seg, j*seg+(i+1)%seg)
         for j in range(rings) for i in range(seg)]
    add("Ball", made(("s", r, m, sz, seg), v, f, m), loc)
def torus(loc, R, r, m, rot=(0,0,0), a=20, b=6):
    v = [((R+r*math.cos(math.tau*j/b))*math.cos(math.tau*i/a),
          (R+r*math.cos(math.tau*j/b))*math.sin(math.tau*i/a),
          r*math.sin(math.tau*j/b)) for i in range(a) for j in range(b)]
    f = [(i*b+j, ((i+1)%a)*b+j, ((i+1)%a)*b+(j+1)%b, i*b+(j+1)%b) for i in range(a) for j in range(b)]
    add("Torus", made(("t", R, r, m), v, f, m), loc, rot)

# Shell: x -5..5, y 12..16
box("Floor", (10,4,0.1), (0,14,-0.05), "tile")
box("BackWall", (10,0.1,3.2), (0,16.0,1.6), "wall")
for s in (-1,1):
    box("SideWall", (0.1,4,3.2), (s*5.0,14,1.6), "wall")
box("Ceiling", (10,4,0.1), (0,14,3.25), "ceil")
for x in (-3,-1,1,3):
    cyl("CeilLamp", 0.11,0.11,0.015, (x,13.6,3.19), "lamp")

# Glass front with a 1.4 m open doorway in the middle
for s in (-1,1):
    box("Pane", (4.3,0.02,2.6), (s*2.85,12.02,1.3), "glass")
    for x in (0.7,2.85,5.0):
        box("Post", (0.05,0.06,2.6), (s*x,12.02,1.3), "metal")
    box("Kick", (4.3,0.06,0.08), (s*2.85,12.02,0.04), "metal")
box("Header", (10,0.08,0.1), (0,12.02,2.65), "dark")
box("Fascia", (10,0.06,0.5), (0,12.02,2.95), "wall")
box("HeaderLED", (9.9,0.02,0.025), (0,11.97,2.65), "led")

# Service sign above the glass front
curve = bpy.data.curves.new("ServiceSign", "FONT")
curve.body = "Mobile & Desktop Service"
curve.size = 0.28; curve.align_x = "CENTER"; curve.align_y = "CENTER"; curve.resolution_u = 3
tmp = add("ServiceSignTmp", curve, (0,0,0))
sc.view_layers[0].update()
sign = bpy.data.meshes.new_from_object(tmp.evaluated_get(sc.view_layers[0].depsgraph))
bpy.data.objects.remove(tmp); bpy.data.curves.remove(curve)
sign.materials.clear(); sign.materials.append(C["blue"])
add("ServiceSign", sign, (0,11.96,2.95), (math.pi/2,0,0))

# White bench
box("BenchTop", (4.0,0.8,0.06), (0,13.9,0.87), "white")
for x in (-1.93,0,1.93):
    box("BenchLeg", (0.08,0.7,0.84), (x,13.9,0.42), "white")
box("BenchLED", (3.9,0.02,0.02), (0,13.51,0.85), "led")

# Seated technicians, facing the customer (-Y)
def technician(x, woman):
    w = 0.9 if woman else 1.0
    box("Seat", (0.46,0.44,0.07), (x,14.62,0.5), "dark")
    box("SeatBack", (0.42,0.06,0.5), (x,14.86,0.85), "dark")
    cyl("SeatPost", 0.035,0.035,0.46, (x,14.62,0.25), "metal")
    cyl("SeatFoot", 0.28,0.28,0.04, (x,14.62,0.02), "dark")
technician(-1.1, False); technician(1.1, True)

# Workstations: mat, open phone, magnifier, tools
def station(x, side):
    box("Mat", (0.95,0.55,0.01), (x,13.85,0.905), "mat")
    box("PhoneBody", (0.085,0.17,0.012), (x-0.07,13.9,0.918), "dark")
    box("Board", (0.035,0.14,0.004), (x-0.087,13.9,0.926), "pcb")
    box("Battery", (0.035,0.1,0.006), (x-0.048,13.89,0.927), "silver")
    for i in range(5):
        box("Chip", (0.012,0.012,0.004), (x-0.087,13.85+i*0.025,0.93), "dark")
    box("BackScreen", (0.085,0.17,0.008), (x+0.08,13.89,0.916), "blue")
    for i, m in enumerate(("red","dark","bin","dark")):
        hx = x + side*(0.26+i*0.045)
        cyl("Handle", 0.012,0.012,0.09, (hx,13.76,0.922), m, (math.pi/2,0,0), 8)
        cyl("Shaft", 0.004,0.004,0.08, (hx,13.68,0.922), "silver", (math.pi/2,0,0), 6)
    for dx in (-0.024,0.024):
        rod((x+dx,13.66,0.916), (x,13.8,0.916), 0.003, 0.004, "silver")
    bx = x - side*0.55
    cyl("LampBase", 0.09,0.09,0.03, (bx,14.05,0.915), "dark")
    rod((bx,14.05,0.92), (bx,14.1,1.35), 0.012, 0.012, "metal")
    rod((bx,14.1,1.35), (x,14.04,1.22), 0.012, 0.012, "metal")
    tilt = (math.radians(20),0,0)
    torus((x,13.92,1.2), 0.12, 0.018, "dark", tilt)
    torus((x,13.92,1.185), 0.12, 0.01, "lamp", tilt)
    cyl("Lens", 0.1,0.1,0.006, (x,13.92,1.195), "glass", tilt, 20)
station(-1.1, -1); station(1.1, 1)

# Soldering station
box("SolderUnit", (0.2,0.16,0.11), (-0.4,14.05,0.955), "dark")
box("SolderDisplay", (0.09,0.004,0.035), (-0.43,13.968,0.975), "blue")
cyl("Knob", 0.022,0.022,0.02, (-0.34,13.962,0.95), "silver", (math.pi/2,0,0))
cyl("Holder", 0.04,0.025,0.08, (-0.4,13.8,0.94), "metal")
rod((-0.4,13.8,0.96), (-0.34,13.73,1.07), 0.012, 0.012, "dark")
rod((-0.4,13.8,0.96), (-0.43,13.835,0.905), 0.004, 0.002, "silver")

# Silver laptop, screen toward the customer
box("LapBase", (0.42,0.3,0.018), (0.25,13.85,0.909), "silver")
box("LapKeys", (0.36,0.16,0.002), (0.25,13.88,0.919), "dark")
box("Lid", (0.42,0.012,0.28), (0.25,13.67,1.045), "silver", (math.radians(14),0,0))
box("Logo", (0.05,0.003,0.05), (0.25,13.661,1.047), "white", (math.radians(14),0,0))

# Wooden shelves on the back wall, with warm strips
for z in (0.45,1.0,1.6,2.2):
    box("Shelf", (9.2,0.4,0.05), (0,15.75,z), "wood")
    box("ShelfGlow", (9.1,0.015,0.02), (0,15.57,z-0.035), "warm")
for x in (-4.6,-2.3,0,2.3,4.6):
    box("Upright", (0.06,0.4,2.4), (x,15.75,1.2), "wood")
def bin_(x, z):
    box("Bin", (0.36,0.3,0.18), (x,15.73,z+0.09), "bin")
    box("BinLabel", (0.14,0.004,0.05), (x,15.578,z+0.1), "white")
def headset(x, z):
    box("Headband", (0.22,0.04,0.03), (x,15.68,z+0.27), "dark")
    for s in (-1,1):
        box("Arm", (0.02,0.03,0.18), (x+s*0.1,15.68,z+0.17), "metal")
        cyl("Cup", 0.065,0.065,0.05, (x+s*0.1,15.68,z+0.065), "dark", (0,math.pi/2,0))
def meter(x, z):
    box("Meter", (0.42,0.26,0.24), (x,15.73,z+0.12), "white")
    box("MeterScreen", (0.22,0.004,0.14), (x-0.07,15.598,z+0.135), "blue")
    for k in range(3):
        cyl("Dial", 0.018,0.018,0.02, (x+0.13,15.59,z+0.06+k*0.06), "dark", (math.pi/2,0,0))
def keyboard(x, z):
    a = math.radians(-25)
    box("Kbd", (0.55,0.025,0.19), (x,15.72,z+0.09), "dark", (a,0,0))
    for r in range(3):
        for k in range(10):
            u = -0.055 + r*0.055
            box("Key", (0.04,0.012,0.035),
                (x-0.225+k*0.05, 15.72-0.017*math.cos(a)-u*math.sin(a),
                 z+0.09-0.017*math.sin(a)+u*math.cos(a)), "metal", (a,0,0))
for i in range(18):
    x = -4.3 + i*0.5
    if min(abs(x-u) for u in (-2.3,0,2.3)) < 0.22: continue
    bin_(x, 1.025) if i % 3 else meter(x, 1.025)
    headset(x, 1.625) if i % 4 == 1 else bin_(x, 1.625)
    if i % 2 == 0: meter(x, 2.225) if i % 4 == 0 else bin_(x, 2.225)
for x in (-3.6,-1.4,1.4,3.6):
    keyboard(x, 0.475)

# Glowing PC on a side table, right
box("SideTable", (0.8,0.7,0.06), (3.6,14.2,0.73), "wood")
for dx in (-0.34,0.34):
    for dy in (-0.29,0.29):
        box("TableLeg", (0.05,0.05,0.7), (3.6+dx,14.2+dy,0.35), "dark")
box("PCCase", (0.26,0.48,0.52), (3.75,14.2,1.02), "dark")
box("PCSide", (0.006,0.44,0.48), (3.615,14.2,1.02), "glass")
for z in (0.9,1.15):
    torus((3.608,14.2,z), 0.075, 0.009, "led", (0,math.pi/2,0))
    torus((3.75,13.953,z), 0.075, 0.009, "led", (math.pi/2,0,0))

# Invisible click target and camera point
box("HS_repair", (4.2,1.4,1.3), (0,14.15,1.25), "hit").display_type = "WIRE"
add("CAM_repair", None, (0,11.4,1.65))
for x in (-2.2,2.2):
    l = bpy.data.lights.new("RepairLight", "POINT"); l.color = (1,0.88,0.72); l.energy = 90
    add("RepairLight", l, (x,13.4,2.8))

# Merge static parts by material to keep draw calls low on phones
sc.view_layers[0].update()
groups, old = {}, []
for o in sc.collection.objects:
    if o.type == "MESH" and not o.name.startswith("HS_"):
        g = groups.setdefault(o.data.materials[0], ([], []))
        n = len(g[0])
        g[0].extend(o.matrix_world @ v.co for v in o.data.vertices)
        g[1].extend([n + i for i in p.vertices] for p in o.data.polygons)
        old.append(o)
for o in old: bpy.data.objects.remove(o)
for m, (v, f) in groups.items():
    me = bpy.data.meshes.new(m.name); me.from_pydata(v, [], f); me.materials.append(m)
    add("Repair_" + m.name[4:], me, (0,0,0))
for me in list(cache.values()):
    if me.users == 0: bpy.data.meshes.remove(me)

tris = sum(len(p.vertices)-2 for o in sc.collection.objects if o.type == "MESH" for p in o.data.polygons)
path = globals().get("__file__", "")
root = os.path.dirname(os.path.dirname(os.path.abspath(path))) if os.path.isfile(path) else \
       os.path.join(os.path.expanduser("~"), "Downloads", "Sun-infotech")
out = os.path.join(root, "web", "public", "models", "repair.glb")
os.makedirs(os.path.dirname(out), exist_ok=True)
known = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
opts = dict(filepath=out, export_format="GLB", export_lights=True, use_active_scene=True,
            export_lighting_mode="COMPAT", export_import_convert_lighting_mode="COMPAT")
bpy.ops.export_scene.gltf(**{k: v for k, v in opts.items() if k in known})
result = {"triangles": tris, "objects": len(sc.collection.objects), "out": out,
          "bytes": os.path.getsize(out),
          "names": sorted(o.name for o in sc.collection.objects if o.name.startswith(("HS_","CAM_")))}
print(result)
