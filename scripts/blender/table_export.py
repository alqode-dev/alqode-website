# Exports the pinball table for phones.
#   public/table/table.bin.gz   everything that never moves, one material number per corner (lamps: 100 + lamp number),
#                               the flipper, and a head with the colliders, targets, lamps and backglass for the page
#   public/table/light.png      one lit sphere per material, in the stills' studio (converted to webp by the page build)
#   public/table/floor.png      the playfield's light and shadows, baked in Cycles (white paint, so it is light only)
# Run from the repo:  blender -b --factory-startup --python scripts/blender/table_export.py -- [mesh|light|floor|all]
import bpy, sys, os, math, json, struct, gzip
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio as S
import props as P
import table as T
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
WHAT = argv[0] if argv else "all"
OUT = os.path.join(S.REPO, "public", "table")
RAW = os.path.join(S.REPO, ".qc", "raw", "blender", "table")
os.makedirs(OUT, exist_ok=True)
os.makedirs(RAW, exist_ok=True)

# material number -> name. The page's shader reads the light sheet by this number. Glass is drawn see-through.
MATS = ["lacquer", "chrome", "steel", "band", "ink", "unlit", "platinum", "gold", "brass", "plinth", "pearl", "milk_tea",
        "straw", "wood", "rubber", "diamond", "plastic"]
GLASS = {"diamond", "plastic"}
TILE, COLS = 128, 4
# the light sheet is lit as seen from the page's usual camera: from the front, about 50 degrees down
VIEW = Vector((0.0, 0.64, -0.77)).normalized()


def low_detail():
    T.DETAIL.update({"curve": 10, "bevel": 2, "lathe": 24})
    P.STEPS, P.PEARL, P.TORUS, P.CLAPPER = 20, (8, 5), (36, 8), (10, 6)
    P.RINGS = ((0.0, 0.016, 1), (0.026, 0.016, 7), (0.043, 0.02, 10))


def corners(ob, mid_of, inv, groups, local=False):
    """add an object's triangles to groups (opaque / glass) in table space, three.js axes (y up, z towards the player)"""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    cn = me.corner_normals
    M = Matrix.Identity(4) if local else inv @ ob.matrix_world
    R = M.to_3x3().normalized()
    names = [(m.name.split(".")[0] if m else "lacquer") for m in me.materials]
    for tri in me.loop_triangles:
        mname = names[tri.material_index] if names else "lacquer"
        mid = mid_of(mname)
        g = groups[mname in GLASS]
        for li in tri.loops:
            vi = me.loops[li].vertex_index
            co = M @ me.vertices[vi].co
            n = (R @ cn[li].vector).normalized()
            key = (round(co.x, 5), round(co.y, 5), round(co.z, 5), round(n.x, 2), round(n.y, 2), round(n.z, 2), mid)
            k = g["key"].get(key)
            if k is None:
                k = len(g["pos"])
                g["key"][key] = k
                g["pos"].append((co.x, co.z, -co.y))
                g["nor"].append((n.x, n.z, -n.y))
                g["mat"].append(mid)
            g["idx"].append(k)
    ev.to_mesh_clear()


def pack(g, add):
    n = len(g["pos"])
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
        didx.append((i - prev) % 4294967296); prev = i
    idx = struct.pack("<%dI" % len(didx), *didx)
    return {"count": n, "tris": len(g["idx"]) // 3, "q": q, "pos": add(pos), "nor": add(nor), "mat": add(mat), "idx": add(idx)}


def export_mesh():
    S.reset()
    low_detail()
    t = T.Table(lit=True)
    bpy.context.view_layer.update()
    inv = t.root.matrix_world.inverted()
    lamps = {o: num for o, (num, _) in t.inserts.items()}
    colours = {num: hexs for o, (num, hexs) in t.inserts.items()}
    blobs, off = [], [0]

    def add(b):
        pad = (-len(b)) % 4
        blobs.append(b + b"\0" * pad)
        start = off[0]; off[0] += len(b) + pad
        return start

    def fresh():
        return {False: {"key": {}, "pos": [], "nor": [], "mat": [], "idx": []}, True: {"key": {}, "pos": [], "nor": [], "mat": [], "idx": []}}

    # convert curves and text so they evaluate as meshes
    static = fresh()
    centres = {}
    for o, role in list(t.roles.items()):
        if role != "static":
            continue
        num = lamps.get(o)
        mid_of = (lambda name, num=num: 100 + num) if num else (lambda name: MATS.index(name) if name in MATS else 0)
        corners(o, mid_of, inv, static)
        if num:
            bb = [inv @ o.matrix_world @ Vector(c) for c in o.bound_box]
            c = sum(bb, Vector()) / 8
            r = max((v - c).length for v in bb)
            centres[num] = [round(c.x, 4), round(c.y, 4), round(r, 4)]
    flipper = fresh()
    fl = next(o for o, r in t.roles.items() if r == "flipperL")
    corners(fl, lambda name: MATS.index(name) if name in MATS else 3, inv, flipper, local=True)

    head = {
        "mats": MATS, "glass": sorted(MATS.index(m) for m in GLASS), "cols": COLS, "view": list(VIEW),
        "table": {"pw": T.PW, "pl": T.PL, "tilt": T.TILT, "ball": T.BALL_R},
        "backglass": {"w": T.GW, "h": T.GH, "z": T.GZ, "y": T.GY,
                      "o": [round(t.o_letter.matrix_world.translation.x, 4), round((inv @ t.o_letter.matrix_world.translation).z, 4)]},
        "flip": T.FLIP, "yours": list(T.YOURS), "targets": t.targets,
        "lamps": {str(k): {"col": colours[k], "at": centres[k]} for k in sorted(colours)},
        "col": t.col,
        "parts": {"static": [pack(static[False], add)] + ([pack(static[True], add)] if static[True]["idx"] else []),
                  "flipper": [pack(flipper[False], add)]},
    }
    head["parts"]["static"][0]["glass"] = False
    if len(head["parts"]["static"]) > 1:
        head["parts"]["static"][1]["glass"] = True
    head["parts"]["flipper"][0]["glass"] = False
    js = json.dumps(head, separators=(",", ":")).encode()
    js += b" " * ((-len(js)) % 4)
    raw = struct.pack("<I", len(js)) + js + b"".join(blobs)
    path = os.path.join(OUT, "table.bin.gz")
    open(path, "wb").write(gzip.compress(raw, 9, mtime=0))
    print("MESH", path, "raw KB", len(raw) // 1024, "gzip KB", len(gzip.compress(raw, 9)) // 1024,
          "static tris", sum(p["tris"] for p in head["parts"]["static"]), "corners", sum(p["count"] for p in head["parts"]["static"]),
          "colliders", len(t.col["segs"]), "segs", len(t.col["circles"]), "circles")


def export_light():
    """one lit sphere per material, seen along the page's usual view, in the table's studio"""
    import props as PP
    paths = []
    for name in MATS:
        S.reset()
        S.render_setup(96, TILE * 2, TILE * 2, transparent=True)
        S.world("studio_small_09", 0.6, 120)
        S.softbox("top", (0, 0.3, 2.6), (0, 0, 0), (4, 1.0), 4.0, color=(1.0, 0.9, 0.78))
        S.softbox("front_l", (-1.5, -2.2, 1.6), (math.radians(-60), 0, math.radians(-25)), (0.35, 2.2), 5.0, color=(1.0, 0.85, 0.7))
        S.softbox("back_r", (1.6, 2.4, 0.9), (math.radians(70), 0, math.radians(25)), (0.3, 1.8), 3.0, color=(0.7, 0.85, 1.0))
        R = 0.1
        bpy.ops.mesh.primitive_uv_sphere_add(radius=R, segments=96, ring_count=48, location=(0, 0, 0))
        sp = bpy.context.active_object
        for f in sp.data.polygons:
            f.use_smooth = True
        mats = {
            "lacquer": lambda: S.principled("lacquer", (0.004, 0.0045, 0.005), 0.0, 0.32, coat=1.0, coat_rough=0.03),
            "chrome": S.chrome,
            "steel": lambda: S.principled("steel", (0.7, 0.71, 0.73), 1.0, 0.22),
            "band": lambda: S.principled("band", (0.9, 0.91, 0.9), 0.0, 0.5),
            "ink": lambda: S.principled("ink", (0.75, 0.77, 0.8), 0.0, 0.6, emit=(0.9, 0.92, 0.95), emit_strength=0.25),
            "unlit": lambda: S.principled("unlit", (0.015, 0.016, 0.018), 0.0, 0.08, coat=1.0),
            "platinum": lambda: S.principled("platinum", (0.9, 0.9, 0.92), 1.0, 0.1),
            "gold": PP.gold,
            "brass": lambda: S.principled("brass", (0.95, 0.66, 0.32), 1.0, 0.2),
            "plinth": lambda: S.principled("plinth", (0.012, 0.012, 0.014), 0.0, 0.2, coat=1.0),
            "pearl": lambda: S.principled("pearl", (0.02, 0.012, 0.01), 0.0, 0.08, coat=1.0),
            "milk_tea": lambda: S.principled("milk_tea", (0.62, 0.38, 0.22), 0.0, 0.35, subsurface=0.4),
            "straw": lambda: S.principled("straw", (0.75, 0.04, 0.05), 0.0, 0.25, coat=0.6),
            "wood": lambda: S.principled("wood", (0.34, 0.16, 0.07), 0.0, 0.35, coat=0.8),
            "rubber": lambda: S.principled("rubber", (0.55, 0.03, 0.04), 0.0, 0.6),
            "diamond": lambda: S.principled("diamond", (1, 1, 1), 0.0, 0.0, transmission=1.0, ior=2.42),
            "plastic": lambda: S.principled("plastic", (0.95, 0.97, 1.0), 0.0, 0.04, transmission=1.0, ior=1.45),
        }
        sp.data.materials.append(mats[name]())
        # a dark floor under the sphere, like the playfield, so the bottom of each sphere reflects it
        S.floor_pool(0.3, 1.2, rough=0.25, spec=0.3).location.z = -R - 0.002
        d = VIEW.copy()
        cd = bpy.data.cameras.new("mc"); cd.type = "ORTHO"; cd.ortho_scale = 2 * R
        cam = bpy.data.objects.new("mc", cd); bpy.context.scene.collection.objects.link(cam); bpy.context.scene.camera = cam
        cam.location = -d * 3
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        p = os.path.join(RAW, "mc-%s.png" % name)
        S.render(p)
        paths.append(p)
    open(os.path.join(RAW, "tiles.json"), "w").write(json.dumps(paths))
    print("LIGHT", len(paths))


def export_floor():
    """the playfield's light and shadow: a white-painted copy of the playfield baked in Cycles, lamps off"""
    S.reset()
    T.DETAIL.update({"curve": 16, "bevel": 2, "lathe": 32})
    sc = S.render_setup(256, 64, 64)
    S.world("studio_small_09", 0.25, 120)
    t = T.Table(lit=False)
    t.lights()
    pf = next(o for o, r in t.roles.items() if r == "playfield")
    pf.hide_render = True
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, T.PL / 2, 0.0))
    pl = bpy.context.active_object; pl.scale = (T.PW, T.PL, 1); pl.parent = t.root
    bpy.ops.object.transform_apply(scale=True)
    m = S.principled("white", (0.8, 0.8, 0.8), 0.0, 0.9)
    pl.data.materials.append(m)
    img = bpy.data.images.new("floor", 512, 1024)
    nt = m.node_tree; tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = img
    nt.nodes.active = tn
    sc.cycles.bake_type = "DIFFUSE"
    sc.render.bake.use_pass_direct = True; sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False
    sc.render.bake.margin = 4
    bpy.ops.object.select_all(action="DESELECT"); pl.select_set(True); bpy.context.view_layer.objects.active = pl
    bpy.ops.object.bake(type="DIFFUSE")
    img.filepath_raw = os.path.join(OUT, "floor.png"); img.file_format = "PNG"; img.save()
    print("FLOOR", img.filepath_raw)


if __name__ == "__main__":
    if WHAT in ("mesh", "all"):
        export_mesh()
    if WHAT in ("light", "all"):
        export_light()
    if WHAT in ("floor", "all"):
        export_floor()
