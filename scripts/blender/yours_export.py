# Exports the "Yours is next" scene for phones.
#   public/yours/objects.bin   the five objects and the glass "o": light geometry, one material number per corner
#   public/yours/light.png      one sheet of lit spheres, one per material, in the same studio light as the stills
#   .qc/raw/blender/yours/      full Cycles stills (see scripts/blender/yours_still.py for the page versions)
# Run from the repo:  blender -b --factory-startup --python scripts/blender/yours_export.py -- [mesh|light|still|all]
import bpy, bmesh, sys, os, math, json, struct, gzip
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio as S
import props as P
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
WHAT = argv[0] if argv else "all"
OUT = os.path.join(S.REPO, "public", "yours")
RAW = os.path.join(S.REPO, ".qc", "raw", "blender", "yours")
os.makedirs(OUT, exist_ok=True)
os.makedirs(RAW, exist_ok=True)

# material number -> name in props.py. Order matters: the page's shader reads the light sheet by this number.
MATS = ["platinum", "gold", "brass", "plinth", "diamond", "plastic", "milk_tea", "pearl", "straw", "wood", "rubber", "o_glass"]
GLASS = {"diamond", "plastic", "o_glass"}
TILE, COLS = 128, 4

# where each object rests (Blender floor x, y; turn about the vertical, degrees). The page starts from these.
REST = {"trophy": (-0.36, 0.30, 18), "stamp": (0.34, 0.36, -30), "bell": (0.50, -0.06, 30),
        "boba": (-0.46, -0.16, -20), "ring": (0.26, -0.50, 28), "o": (0.0, -0.10, 0)}
CAM = {"pos": (0.0, -1.02, 0.66), "target": (0.0, -0.02, 0.16), "hfov": 2 * math.degrees(math.atan(18 / 26))}


def o_glyph(res=6, curve_res=24):
    parts = S.wordmark(depth=0.016, bevel=0.009, res=res, curve_res=curve_res)
    o = [p for p in parts if p.name == "o"][0]
    for p in parts:
        if p is not o:
            bpy.data.objects.remove(p)
    bpy.context.view_layer.update()
    k = 0.62 / max(o.dimensions.x, o.dimensions.z)
    o.scale = (k, k, k)
    o.rotation_euler = (0, 0, 0)
    o.location = (0, 0, 0)
    o.data.materials.append(S.principled("o_glass", (0.02, 0.62, 0.32), 0.0, 0.03, transmission=1.0, ior=1.52,
                                         emit=(0.0, 0.5, 0.24), emit_strength=0.6))
    o.name = "o"
    return o


def settle(ob):
    """Apply scale and rotation, put the origin at the middle of the footprint, bottom at z = 0."""
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    me = ob.data
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    c = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, min(zs)))
    for v in me.vertices:
        v.co -= c
    ob.location = (0, 0, 0)
    me.update()


def build_objects():
    S.reset()
    objs = P.all_five()
    by = {o.name: o for o in objs}
    by["stamp"].scale = (1.35, 1.35, 1.35)
    objs.append(o_glyph(res=3, curve_res=7))
    for o in objs:
        settle(o)
    return objs


def mesh_data(ob):
    """Unique corners (position, normal, material) as three.js wants them: y up, z towards the viewer."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    cn = me.corner_normals
    groups = {False: {"key": {}, "pos": [], "nor": [], "mat": [], "idx": []}, True: {"key": {}, "pos": [], "nor": [], "mat": [], "idx": []}}
    names = [(m.name.split(".")[0] if m else "platinum") for m in me.materials]
    for tri in me.loop_triangles:
        mname = names[tri.material_index] if names else "platinum"
        mid = MATS.index(mname) if mname in MATS else 0
        g = groups[mname in GLASS]
        for li in tri.loops:
            vi = me.loops[li].vertex_index
            n = cn[li].vector
            key = (vi, round(n.x, 3), round(n.y, 3), round(n.z, 3), mid)
            k = g["key"].get(key)
            if k is None:
                co = me.vertices[vi].co
                k = len(g["pos"])
                g["key"][key] = k
                g["pos"].append((co.x, co.z, -co.y))
                g["nor"].append((n.x, n.z, -n.y))
                g["mat"].append(mid)
            g["idx"].append(k)
    # footprint and height
    vs = [v.co for v in me.vertices]
    r = max(math.hypot(v.x, v.y) for v in vs)
    h = max(v.z for v in vs)
    info = {"r": round(r, 4), "h": round(h, 4)}
    if ob.name == "o":
        # the opening: the nearest wall along each axis
        info["hole"] = [round(min(abs(v.x) for v in vs if abs(v.y) < 0.012), 4), round(min(abs(v.y) for v in vs if abs(v.x) < 0.012), 4)]
    ev.to_mesh_clear()
    return groups, info


def export_meshes():
    objs = build_objects()
    head = {"mats": MATS, "glass": sorted(MATS.index(m) for m in GLASS), "tile": TILE, "cols": COLS, "cam": CAM, "objects": []}
    blobs = []
    off = 0

    def add(b):
        nonlocal off
        pad = (-len(b)) % 4
        blobs.append(b + b"\0" * pad)
        start = off
        off += len(b) + pad
        return start

    tris = 0
    for ob in objs:
        groups, info = mesh_data(ob)
        x, y, rot = REST[ob.name]
        entry = {"name": ob.name, "rest": [x, -y, rot], **info, "parts": []}
        for glass in (False, True):
            g = groups[glass]
            if not g["idx"]:
                continue
            n = len(g["pos"])
            assert n < 65536, (ob.name, n)
            q = max(max(abs(c) for p in g["pos"] for c in p), 1e-6) / 32767
            planes = []
            for a in range(3):
                prev = 0
                for p in g["pos"]:
                    v = round(p[a] / q)
                    planes.append((v - prev + 32768) % 65536 - 32768)
                    prev = v
            pos = struct.pack("<%dh" % len(planes), *planes)
            nor = bytes((max(-127, min(127, round(nn[a] * 127))) & 255) for a in range(3) for nn in g["nor"])
            mat = bytes(g["mat"])
            prev = 0; didx = []
            for i in g["idx"]:
                didx.append((i - prev) % 65536); prev = i
            idx = struct.pack("<%dH" % len(didx), *didx)
            entry["parts"].append({"glass": glass, "count": n, "tris": len(g["idx"]) // 3, "q": q,
                                   "pos": add(pos), "nor": add(nor), "mat": add(mat), "idx": add(idx)})
            tris += len(g["idx"]) // 3
        head["objects"].append(entry)
    js = json.dumps(head, separators=(",", ":")).encode()
    js += b" " * ((-len(js)) % 4)
    raw = struct.pack("<I", len(js)) + js + b"".join(blobs)
    path = os.path.join(OUT, "objects.bin.gz")
    open(path, "wb").write(gzip.compress(raw, 9, mtime=0))
    print("MESH", path, "raw KB", len(raw) // 1024, "gzip KB", len(gzip.compress(raw, 9)) // 1024, "tris", tris,
          [(o["name"], sum(p["tris"] for p in o["parts"])) for o in head["objects"]])


def export_light():
    """One lit sphere per material, seen from the page's camera direction, in the studio of the stills."""
    tiles = []
    for name in MATS:
        S.reset()
        sc = S.render_setup(96, TILE * 2, TILE * 2, transparent=True)
        S.world("studio_small_09", 0.8, rot=-40)
        S.floor_pool(1.0, 2.6, rough=0.3, spec=0.16)
        S.softbox("top", (0, -0.3, 2.6), (0, 0, 0), (4, 1.0), 5.0)
        S.softbox("front_l", (-1.5, -2.6, 1.2), (math.radians(-70), 0, math.radians(-25)), (0.35, 2.2), 7.0)
        S.softbox("front_r", (1.6, -2.4, 0.9), (math.radians(-75), 0, math.radians(25)), (0.3, 1.8), 5.0)
        R = 0.1
        bpy.ops.mesh.primitive_uv_sphere_add(radius=R, segments=96, ring_count=48, location=(0, 0, R + 0.002))
        sp = bpy.context.active_object
        for f in sp.data.polygons:
            f.use_smooth = True
        P_mats = {
            "platinum": lambda: S.principled("platinum", (0.9, 0.9, 0.92), 1.0, 0.1),
            "gold": P.gold,
            "brass": lambda: S.principled("brass", (0.95, 0.66, 0.32), 1.0, 0.2),
            "plinth": lambda: S.principled("plinth", (0.012, 0.012, 0.014), 0.0, 0.2, coat=1.0),
            "diamond": lambda: S.principled("diamond", (1, 1, 1), 0.0, 0.0, transmission=1.0, ior=2.42),
            "plastic": lambda: S.principled("plastic", (0.95, 0.97, 1.0), 0.0, 0.04, transmission=1.0, ior=1.45),
            "milk_tea": lambda: S.principled("milk_tea", (0.62, 0.38, 0.22), 0.0, 0.35, subsurface=0.4),
            "pearl": lambda: S.principled("pearl", (0.02, 0.012, 0.01), 0.0, 0.08, coat=1.0),
            "straw": lambda: S.principled("straw", (0.75, 0.04, 0.05), 0.0, 0.25, coat=0.6),
            "wood": lambda: S.principled("wood", (0.34, 0.16, 0.07), 0.0, 0.35, coat=0.8),
            "rubber": lambda: S.principled("rubber", (0.55, 0.03, 0.04), 0.0, 0.6),
            "o_glass": lambda: S.principled("o_glass", (0.02, 0.62, 0.32), 0.0, 0.03, transmission=1.0, ior=1.52,
                                            emit=(0.0, 0.5, 0.24), emit_strength=0.6),
        }
        sp.data.materials.append(P_mats[name]())
        # orthographic camera on the page camera's line of sight, the sphere filling the frame
        d = (Vector(CAM["target"]) - Vector(CAM["pos"])).normalized()
        cd = bpy.data.cameras.new("mc"); cd.type = "ORTHO"; cd.ortho_scale = 2 * R
        cam = bpy.data.objects.new("mc", cd); sc.collection.objects.link(cam); sc.camera = cam
        cam.location = Vector((0, 0, R + 0.002)) - d * 3
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        path = os.path.join(RAW, "mc-%s.png" % name)
        S.render(path)
        tiles.append(path)
    print("LIGHT tiles", len(tiles))
    open(os.path.join(RAW, "tiles.json"), "w").write(json.dumps(tiles))


if __name__ == "__main__" and WHAT in ("mesh", "all"):
    P.STEPS, P.PEARL, P.TORUS, P.CLAPPER = 28, (8, 5), (40, 10), (12, 6)
    P.RINGS = ((0.0, 0.016, 1), (0.026, 0.016, 7), (0.043, 0.02, 10))
    export_meshes()
if __name__ == "__main__" and WHAT in ("light", "all"):
    export_light()
