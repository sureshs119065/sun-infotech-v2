# Builds one jointed person and exports web/public/models/people.glb.
# Adds its own scene only; your other scenes are not changed.
import bpy, math, os
NAME = "SunInfotech_People"
sc = bpy.data.scenes.get(NAME) or bpy.data.scenes.new(NAME)
for o in list(sc.collection.objects): bpy.data.objects.remove(o)

def mat(n, rgb, rough=0.7):
    m = bpy.data.materials.get("P_" + n) or bpy.data.materials.new("P_" + n)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = rough
    return m
skin, shirt, pants = mat("Skin", (0.45,0.22,0.13), 0.55), mat("Shirt", (0.02,0.07,0.25)), mat("Pants", (0.025,0.028,0.035))
hair, shoes, white = mat("Hair", (0.012,0.008,0.006), 0.5), mat("Shoes", (0.015,0.012,0.01), 0.35), mat("White", (0.7,0.7,0.7))
lips = mat("Lips", (0.28,0.08,0.07), 0.45)

def joint(name, parent, at):
    o = bpy.data.objects.new(name, None); sc.collection.objects.link(o)
    o.parent = parent; o.location = at
    return o

# A smooth tube through elliptical rings: (z, half width, half depth, y offset)
def loft(name, parent, m, rings, x=0, seg=12):
    v = [(x + rx*math.cos(a*2*math.pi/seg), y + ry*math.sin(a*2*math.pi/seg), z)
         for z, rx, ry, y in rings for a in range(seg)]
    f = [(r*seg+a, r*seg+(a+1)%seg, (r+1)*seg+(a+1)%seg, (r+1)*seg+a) for r in range(len(rings)-1) for a in range(seg)]
    f += [tuple(reversed(range(seg))), tuple(range((len(rings)-1)*seg, len(rings)*seg))]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.parent = parent
    return o

def blob(name, parent, m, c, rx, ry, rz, seg=10):
    rings = [(c[2] + rz*math.sin(t), rx*math.cos(t), ry*math.cos(t), c[1]) for t in (math.radians(d) for d in (-80,-55,-28,0,28,55,80))]
    loft(name, parent, m, rings, c[0], seg)

# The person faces -Y (which becomes +Z in the browser).
root = joint("Person", None, (0,0,0))
hips = joint("Hips", root, (0,0,0.95))
loft("Pelvis", hips, pants, [(-0.09,0.13,0.085,0), (0,0.155,0.1,0), (0.08,0.135,0.09,0)])
spine = joint("Spine", hips, (0,0,0.06))
loft("Torso", spine, shirt, [(0,0.14,0.092,0), (0.12,0.13,0.088,0), (0.28,0.17,0.11,-0.005),
     (0.4,0.19,0.105,0), (0.46,0.17,0.085,0.005), (0.5,0.07,0.06,0.005)], seg=16)
loft("Badge", spine, white, [(0.34,0.028,0.004,-0.111), (0.37,0.028,0.004,-0.111)], -0.08, 8)
loft("Neck", spine, skin, [(0.47,0.052,0.05,0), (0.58,0.047,0.046,0)])
head = joint("Head", spine, (0,0,0.55))
loft("Face", head, skin, [(0.0,0.035,0.035,-0.035), (0.03,0.062,0.07,-0.018), (0.08,0.082,0.09,-0.004),
     (0.13,0.089,0.097,0), (0.19,0.085,0.095,0.004), (0.235,0.055,0.065,0.006), (0.25,0.015,0.02,0.006)], seg=16)
loft("HairCap", head, hair, [(0.155,0.092,0.075,0.032), (0.19,0.095,0.102,0.008), (0.235,0.072,0.082,0.008), (0.262,0.02,0.025,0.008)], seg=16)
loft("HairBack", head, hair, [(0.06,0.06,0.03,0.068), (0.13,0.09,0.05,0.056), (0.18,0.093,0.06,0.045)])
for s in (-1,1):
    blob("EyeW", head, white, (s*0.031,-0.088,0.132), 0.015,0.008,0.009, 8)
    blob("Iris", head, hair, (s*0.031,-0.096,0.132), 0.0065,0.004,0.0065, 8)
    blob("Brow", head, hair, (s*0.033,-0.094,0.156), 0.024,0.006,0.005, 8)
    blob("Ear", head, skin, (s*0.09,0.005,0.115), 0.012,0.018,0.03, 8)
loft("Nose", head, skin, [(0.085,0.018,0.012,-0.096), (0.1,0.012,0.016,-0.099), (0.135,0.006,0.006,-0.094)], seg=8)
blob("Mouth", head, lips, (0,-0.089,0.057), 0.028,0.007,0.007, 8)
pony = joint("Ponytail", head, (0,0.1,0.14))
loft("Pony", pony, hair, [(-0.24,0.012,0.012,0.035), (-0.13,0.04,0.035,0.035), (-0.03,0.05,0.04,0.015), (0.03,0.025,0.025,-0.005)])

for side, s in (("L",1), ("R",-1)):
    arm = joint("Arm"+side, spine, (s*0.215,0,0.42))
    loft("Sleeve", arm, shirt, [(-0.16,0.043,0.043,0), (-0.04,0.054,0.054,0), (0.03,0.05,0.052,0), (0.055,0.02,0.02,0)], seg=10)
    loft("Upper", arm, skin, [(-0.29,0.032,0.032,0), (-0.15,0.039,0.039,0)], seg=10)
    fore = joint("Fore"+side, arm, (0,0,-0.28))
    loft("Lower", fore, skin, [(-0.25,0.022,0.019,0), (-0.09,0.036,0.034,0), (0.015,0.031,0.031,0)], seg=10)
    loft("Hand", fore, skin, [(-0.34,0.018,0.009,0), (-0.3,0.03,0.015,0), (-0.245,0.024,0.018,0)], seg=8)
    loft("Thumb", fore, skin, [(-0.31,0.008,0.008,-0.025), (-0.26,0.011,0.011,-0.012)], seg=6)
    leg = joint("Leg"+side, hips, (s*0.09,0,-0.03))
    loft("Thigh", leg, pants, [(-0.45,0.053,0.055,0), (-0.2,0.07,0.074,0), (0,0.085,0.085,0)])
    shin = joint("Shin"+side, leg, (0,0,-0.44))
    loft("Calf", shin, pants, [(-0.42,0.042,0.045,0), (-0.15,0.058,0.06,0.006), (0.02,0.052,0.054,0)])
    loft("Shoe", shin, shoes, [(-0.48,0.052,0.12,-0.045), (-0.445,0.055,0.12,-0.045), (-0.41,0.045,0.07,-0.015), (-0.39,0.035,0.045,0)])

# One mesh per joint: far fewer draw calls, so movement stays smooth.
sc.view_layers[0].update()
for j in [o for o in sc.collection.objects if o.type == "EMPTY"]:
    parts = [o for o in j.children if o.type == "MESH"]
    if not parts: continue
    v, f, mats, idx = [], [], [], []
    for o in parts:
        m = o.data.materials[0]
        if m not in mats: mats.append(m)
        n = len(v); v += [p.co.copy() for p in o.data.vertices]
        f += [[n+i for i in p.vertices] for p in o.data.polygons]; idx += [mats.index(m)] * len(o.data.polygons)
    me = bpy.data.meshes.new(j.name + "Mesh"); me.from_pydata(v, [], f)
    for m in mats: me.materials.append(m)
    for p, i in zip(me.polygons, idx): p.material_index = i; p.use_smooth = True
    for o in parts: bpy.data.objects.remove(o)
    o = bpy.data.objects.new(j.name + "Mesh", me); sc.collection.objects.link(o); o.parent = j
for s_ in [sc]:
    for vl in s_.view_layers: vl.update()  # applies joint positions before export
path = globals().get("__file__", "")
base = os.path.dirname(os.path.dirname(os.path.abspath(path))) if os.path.isfile(path) else \
       os.path.join(os.path.expanduser("~"), "Downloads", "Sun-infotech")
out = os.path.join(base, "web", "public", "models", "people.glb")
os.makedirs(os.path.dirname(out), exist_ok=True)
before = bpy.context.window.scene if bpy.context.window else None
if before:
    bpy.context.window.scene = sc
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_active_scene=True)
    bpy.context.window.scene = before
else:
    for s in [s for s in bpy.data.scenes if s != sc]: bpy.data.scenes.remove(s)
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB")
tris = sum(len(p.vertices)-2 for o in sc.collection.objects if o.type == "MESH" for p in o.data.polygons)
result = {"triangles": tris, "exported": out}
print(result)
