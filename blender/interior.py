import bpy, math, os, random
random.seed(11)
NAME = "SunInfotech_Interior"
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
mat("tile", (0.72,0.73,0.75), 0.08); mat("grout", (0.3,0.3,0.32), 0.6)
mat("wall", (0.35,0.34,0.33), 0.7); mat("ceil", (0.5,0.5,0.5), 0.8)
mat("wood", (0.22,0.09,0.03), 0.45); mat("dark", (0.015,0.015,0.018), 0.4, 0.3)
mat("metal", (0.3,0.32,0.35), 0.3, 1); mat("glass", (0.5,0.7,0.8), 0.03, alpha=0.18)
mat("led", (0.02,0.2,1), glow=5); mat("lamp", (1,0.85,0.65), glow=4)
mat("blue", (0.05,0.3,0.9), glow=1.5); mat("teal", (0.03,0.6,0.55), glow=1.2)
mat("violet", (0.4,0.12,0.8), glow=1.3); mat("orange", (0.9,0.3,0.03), glow=1.2)
mat("sofa", (0.04,0.07,0.12), 0.9); mat("leaf", (0.02,0.18,0.04), 0.8)
mat("pot", (0.55,0.55,0.55), 0.4); mat("hit", (1,0,1), alpha=0.0)
COL = ["blue", "teal", "violet", "orange"]

cache = {}
def add(name, mesh, loc, rot=(0,0,0), parent=None):
    o = bpy.data.objects.new(name, mesh); sc.collection.objects.link(o)
    o.location, o.rotation_euler, o.parent = loc, rot, parent
    return o
def made(key, verts, faces, m):
    if key not in cache:
        me = bpy.data.meshes.new("sin"); me.from_pydata(verts, [], faces)
        me.materials.append(C[m]); cache[key] = me
    return cache[key]
def box(n, size, loc, m, rot=(0,0,0), parent=None):
    v = [(x*size[0]/2, y*size[1]/2, z*size[2]/2) for x in (-1,1) for y in (-1,1) for z in (-1,1)]
    f = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    return add(n, made(("b", size, m), v, f, m), loc, rot, parent)
def cyl(n, r1, r2, h, loc, m, rot=(0,0,0), seg=12):
    ring = [(math.cos(math.tau*i/seg), math.sin(math.tau*i/seg)) for i in range(seg)]
    v = [(x*r, y*r, z) for r, z in ((r1,-h/2), (r2,h/2)) for x, y in ring]
    f = [(i,(i+1)%seg,(i+1)%seg+seg,i+seg) for i in range(seg)]
    f += [tuple(reversed(range(seg))), tuple(range(seg, 2*seg))]
    return add(n, made(("c", r1, r2, h, m, seg), v, f, m), loc, rot)

# Shell: x -5..5, y 0..12 (repair room, y 12..16, comes from repair.py)
box("FloorBase", (10,12,0.1), (0,6,-0.056), "grout")
for i in range(10):
    for j in range(12):
        box("Tile", (0.992,0.992,0.008), (-4.5+i, 0.5+j, -0.004), "tile")
for s in (-1,1):
    box("SideWall", (0.1,12,3.2), (s*5.0,6,1.6), "wall")
box("Ceiling", (10,12,0.1), (0,6,3.25), "ceil")
for s in (-1,1):
    box("Cove", (1.1,11.6,0.08), (s*4.4,6,3.0), "wood")
    box("CoveLED", (0.05,11.6,0.03), (s*3.83,6,2.98), "led")
for x in (-2.4,0,2.4):
    for y in (1.5,3.5,5.5,7.5,9.5,11.2):
        cyl("CeilLamp", 0.11,0.11,0.015, (x,y,3.19), "lamp")

# Left: phone and tablet counters
def counter(y):
    x = -2.9
    box("CounterBase", (0.8,1.9,0.72), (x,y,0.36), "dark")
    box("CounterLED", (0.02,1.8,0.03), (x+0.41,y,0.68), "led")
    box("CounterDeck", (0.78,1.88,0.03), (x,y,0.735), "pot")
    box("CounterGlass", (0.8,1.9,0.24), (x,y,0.99), "glass")
    for dx in (-0.4,0.4):
        for dy in (-0.95,0.95):
            box("CounterPost", (0.025,0.025,0.25), (x+dx,y+dy,0.99), "metal")
def device(x,y,z,w,d,i):
    box("Device", (d,w,0.012), (x,y,z), "dark")
    box("Screen", (d-0.02,w-0.015,0.003), (x,y,z+0.0075), COL[i%4])
for y in (2.0,4.2): counter(y)
for i in range(12): device(-2.9 + (i%2)*0.3-0.15, 1.3+(i//2)*0.27, 0.757, 0.09, 0.18, i)
for i in range(8): device(-2.9 + (i%2)*0.34-0.17, 3.5+(i//2)*0.45, 0.757, 0.3, 0.22, i)

# Backlit posters: abstract shapes only
def poster(x, y, z, w, h, side, i):
    box("PosterFrame", (0.04,w+0.08,h+0.08), (x,y,z), "dark")
    box("PosterBack", (0.01,w,h), (x+side*0.025,y,z), COL[i%4])
    cyl("PosterDot", w*0.22,w*0.22,0.006, (x+side*0.034,y,z+h*0.15), "lamp", (0,math.pi/2,0), 20)
    box("PosterBar", (0.006,w*0.6,0.07), (x+side*0.034,y,z-h*0.28), "dark")
for i, y in enumerate((1.7,3.1,4.5,5.9)): poster(-4.93, y, 1.95, 1.0, 1.3, 1, i)

# Dark shelves: headphones, speakers, keyboards
for y0 in (7.8,10.2):
    box("ShelfBack", (0.06,2.2,2.2), (-4.92,y0,1.25), "dark")
    for z in (0.5,1.15,1.8):
        box("Shelf", (0.45,2.2,0.04), (-4.68,y0,z), "dark")
        box("ShelfLED", (0.015,2.15,0.015), (-4.45,y0,z-0.025), "led")
def headphones(y,z,i):
    for dy in (-0.09,0.09):
        cyl("Cup", 0.065,0.065,0.05, (-4.62,y+dy,z+0.07), "dark", (math.pi/2,0,0))
        box("Arm", (0.025,0.02,0.16), (-4.62,y+dy,z+0.19), "metal")
    box("Band", (0.035,0.21,0.025), (-4.62,y,z+0.28), COL[i%4])
def speaker(y,z):
    box("Speaker", (0.2,0.2,0.34), (-4.66,y,z+0.17), "dark")
    for dz, r in ((0.11,0.07),(0.25,0.035)):
        cyl("Cone", r,r,0.012, (-4.555,y,z+dz), "metal", (0,math.pi/2,0))
for i in range(5):
    headphones(7.0+i*0.4, 1.17, i); speaker(7.0+i*0.4, 0.52)
    headphones(7.0+i*0.4, 1.82, i+2)
for z in (0.52,1.17,1.82):
    for i in range(3):
        y = 9.5+i*0.7
        tilt = (0,math.radians(20),0)
        base = box("Kbd", (0.2,0.55,0.025), (-4.64,y,z+0.06), "dark", tilt)
        for r in range(4):
            for k in range(10):
                box("Key", (0.032,0.042,0.012), (-0.066+r*0.043,-0.225+k*0.05,0.017), "metal" if (r+k)%7 else "led", parent=base)

# Right: laptop tables
def laptop(x,y,i):
    box("LapBase", (0.3,0.42,0.02), (x,y,0.8), "metal")
    box("LapKeys", (0.17,0.36,0.003), (x-0.02,y,0.812), "dark")
    hinge = add("LapHinge", None, (x+0.15,y,0.81), (0,math.radians(14),0))
    box("Lid", (0.015,0.42,0.28), (0,0,0.14), "dark", parent=hinge)
    box("LapScreen", (0.003,0.39,0.25), (-0.0095,0,0.14), COL[i%4], parent=hinge)
def table(x,y,w,d):
    box("TableTop", (w,d,0.07), (x,y,0.755), "wood")
    for dx in (-w/2+0.06, w/2-0.06):
        for dy in (-d/2+0.06, d/2-0.06):
            box("TableLeg", (0.05,0.05,0.72), (x+dx,y+dy,0.36), "dark")
for n, y in enumerate((2.0,3.9)):
    table(2.8,y,1.0,1.5)
    for i, dy in enumerate((-0.45,0.1)): laptop(2.65, y+dy+0.15, n*2+i)

# Gaming PC with blue fans, facing the aisle (-X)
table(3.6,5.7,0.9,1.4)
box("PCCase", (0.5,0.24,0.55), (3.65,6.05,1.065), "dark")
box("PCGlass", (0.006,0.22,0.52), (3.39,6.05,1.065), "glass")
for z in (0.9,1.07,1.24):
    cyl("FanRing", 0.075,0.075,0.012, (3.397,6.05,z), "led", (0,math.pi/2,0), 16)
    cyl("FanHub", 0.05,0.05,0.016, (3.395,6.05,z), "dark", (0,math.pi/2,0), 16)
box("MonStand", (0.12,0.2,0.16), (3.7,5.45,0.87), "metal")
box("Monitor", (0.035,0.68,0.4), (3.7,5.45,1.14), "dark")
box("MonScreen", (0.004,0.64,0.36), (3.68,5.45,1.14), "violet")
box("DeskKbd", (0.15,0.45,0.025), (3.35,5.45,0.803), "dark")

# Dark billing counter and glowing wall poster
box("BillCounter", (0.7,2.0,1.05), (3.2,7.7,0.525), "dark")
box("BillTop", (0.82,2.12,0.05), (3.2,7.7,1.075), "wood")
box("BillLED", (0.02,1.9,0.04), (2.84,7.7,0.12), "led")
box("PosMonitor", (0.04,0.45,0.3), (3.3,7.3,1.32), "dark")
poster(4.93, 7.7, 2.05, 1.7, 1.2, -1, 0)

# Waiting area
def sofa(x,y,length):
    box("SofaSeat", (0.8,length,0.25), (x,y,0.3), "sofa")
    box("SofaBack", (0.22,length,0.55), (x+0.4,y,0.65), "sofa")
    for dy in (-length/2-0.08, length/2+0.08):
        box("SofaArm", (0.95,0.16,0.5), (x+0.04,y+dy,0.42), "sofa")
    for dy in (-length/4, length/4):
        box("Cushion", (0.65,length/2-0.05,0.14), (x-0.06,y+dy,0.49), "sofa")
sofa(4.3,10.2,1.8)
box("CoffeeTop", (0.6,1.0,0.05), (2.9,10.2,0.42), "wood")
for dy in (-0.4,0.4): box("CoffeeLeg", (0.5,0.05,0.4), (2.9,10.2+dy,0.2), "dark")
for x, y in ((4.5,8.95),(4.5,11.55),(-4.4,6.6),(-4.4,11.6)):
    cyl("Pot", 0.17,0.24,0.45, (x,y,0.225), "pot")
    for k in range(14):
        a, t = k*2.4, random.uniform(0.3,0.9)
        cyl("Leaf", 0.09,0.0,0.55, (x+math.cos(a)*t*0.2, y+math.sin(a)*t*0.2, 0.68+random.random()*0.25),
            "leaf", (-math.sin(a)*t, math.cos(a)*t, 0), 4)

# Invisible click targets
for n, size, loc in (("HS_phones",(0.9,2.0,0.5),(-2.9,2.0,1.0)),
                     ("HS_tablets",(0.9,2.0,0.5),(-2.9,4.2,1.0)),
                     ("HS_audio",(0.6,2.2,2.0),(-4.6,7.8,1.3)),
                     ("HS_keyboards",(0.6,2.2,2.0),(-4.6,10.2,1.3)),
                     ("HS_laptops",(1.1,3.5,0.6),(2.8,2.95,1.05)),
                     ("HS_desktops",(1.0,1.5,0.8),(3.55,5.7,1.15))):
    box(n, size, loc, "hit").display_type = "WIRE"
for n, loc in (("CAM_hall",(0,2.2,1.65)), ("CAM_phones",(-0.9,3.2,1.6)),
               ("CAM_laptops",(0.6,4.0,1.6)), ("CAM_lounge",(0.4,8.6,1.6))):
    add(n, None, loc)
for y in (2.5,6.0,9.5):
    l = bpy.data.lights.new("RoomLight", "POINT"); l.color = (1,0.9,0.78); l.energy = 110
    add("RoomLight", l, (0,y,2.8))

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
    add("Shop_" + m.name[4:], me, (0,0,0))

tris = sum(len(p.vertices)-2 for o in sc.collection.objects if o.type == "MESH" for p in o.data.polygons)

path = globals().get("__file__", "")
root = os.path.dirname(os.path.dirname(os.path.abspath(path))) if os.path.isfile(path) else \
       os.path.join(os.path.expanduser("~"), "Downloads", "Sun-infotech")
out = os.path.join(root, "web", "public", "models", "interior.glb")
os.makedirs(os.path.dirname(out), exist_ok=True)
known = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
opts = dict(filepath=out, export_format="GLB", export_lights=True, use_active_scene=True,
            export_lighting_mode="COMPAT", export_import_convert_lighting_mode="COMPAT")
bpy.ops.export_scene.gltf(**{k: v for k, v in opts.items() if k in known})
result = {"triangles": tris, "objects": len(sc.collection.objects), "out": out,
          "names": sorted(o.name for o in sc.collection.objects if o.name.startswith(("HS_","CAM_")))}
print(result)
