# The pinball table: the whole of alqode.com is this one machine.
# Built in table space, in metres: x across, y up the table (0 at the flippers, PL at the top), z up off the playfield.
# The tilt (6.5 degrees) is applied by whoever uses it: the stills tilt a parent, the page tilts a group.
# Every collider the browser's physics needs is recorded here while the shape is built, so picture and physics agree.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix
import studio as S
import props as P

PW, PL, TILT = 0.52, 1.06, 6.5
BALL_R = 0.0135
FONT = os.path.join(S.REPO, "public", "brand", "SpaceGrotesk-Medium.ttf")
FACE = os.path.join(S.REPO, "public", "images", "me2-1408.webp")
PROJECTS = [("bochi", "#7d1b1e", "BOCHI"), ("tiffany", "#f1c3b8", "TIFFANY'S"), ("trophy", "#c9992e", "TROPHY SA"),
            ("masjid", "#0f7a6c", "MASJID NOTIFY"), ("faida", "#c7a8f2", "FAIDA")]
EMER = "#10b981"
# backglass: width, height, centre height above the playfield; it stands just behind the top edge
GW, GH, GZ, GY = PW + 0.02, 0.44, 0.39, PL + 0.006
# the five targets sit on an arc; the YOURS insert above the flippers
ARC = (0.0, 0.43, 0.2)
YOURS = (0.0, 0.335, 0.026)
FLIP = {"x": 0.098, "y": 0.08, "len": 0.079, "r0": 0.012, "r1": 0.0055, "rest": -30.0, "up": 28.0}

DETAIL = {"curve": 24, "bevel": 3, "lathe": 48}   # the export lowers these


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


class Table:
    def __init__(self, lit=True, ball_at=None):
        self.root = bpy.data.objects.new("table", None)
        bpy.context.scene.collection.objects.link(self.root)
        self.roles = {}          # object -> role: static | ball | flipperL | flipperR | portrait | backglass | playfield
        self.inserts = {}        # object -> insert number (1 based) and colour
        self.col = {"segs": [], "circles": [], "flippers": [], "plunger": None}
        self.M = {
            "lacquer": S.principled("lacquer", (0.004, 0.0045, 0.005), 0.0, 0.32, coat=1.0, coat_rough=0.03),
            "chrome": S.chrome(),
            "steel": S.principled("steel", (0.7, 0.71, 0.73), 1.0, 0.22),
            "band": S.principled("band", (0.9, 0.91, 0.9), 0.0, 0.5),
            "ink": S.principled("ink", (0.75, 0.77, 0.8), 0.0, 0.6, emit=(0.9, 0.92, 0.95), emit_strength=0.25),
            "unlit": S.principled("unlit", (0.015, 0.016, 0.018), 0.0, 0.08, coat=1.0),
        }
        self.lit = lit
        self.build(ball_at)

    # ---------------- helpers
    def add(self, o, role="static"):
        o.parent = self.root
        self.roles[o] = role
        return o

    def box(self, name, loc, size, mat, bevel=0.003, role="static"):
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
        o = bpy.context.active_object; o.name = name; o.scale = size
        bpy.ops.object.transform_apply(scale=True)
        if bevel:
            b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = DETAIL["bevel"]
        o.data.materials.append(self.M[mat] if isinstance(mat, str) else mat)
        return self.add(o, role)

    def cyl(self, name, loc, r, h, mat, verts=None, collide=False):
        verts = verts or DETAIL["lathe"]
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=verts, location=(loc[0], loc[1], loc[2] + h / 2))
        o = bpy.context.active_object; o.name = name
        o.data.materials.append(self.M[mat] if isinstance(mat, str) else mat)
        b = o.modifiers.new("b", "BEVEL"); b.width = min(r, h) * 0.2; b.segments = DETAIL["bevel"]
        for f in o.data.polygons:
            f.use_smooth = True
        if collide:
            self.col["circles"].append({"x": loc[0], "y": loc[1], "r": r, "kick": collide if isinstance(collide, (int, float)) and collide is not True else 0})
        return self.add(o)

    def tube(self, name, pts, radius, mat, cyclic=False, collide=False):
        cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"
        sp = cu.splines.new("NURBS"); sp.points.add(len(pts) - 1)
        for p, q in zip(sp.points, pts):
            p.co = (*q, 1)
        sp.use_endpoint_u = not cyclic; sp.use_cyclic_u = cyclic; sp.order_u = 4
        cu.bevel_depth = radius; cu.bevel_resolution = max(2, DETAIL["bevel"] + 1); cu.resolution_u = DETAIL["curve"]
        o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(self.M[mat])
        if collide:
            # the physics gets the same curve's centre line: a thin copy evaluated to an ordered polyline
            thin = cu.copy(); thin.bevel_depth = 0.0; thin.resolution_u = 8
            tmp = bpy.data.objects.new(name + "_path", thin); bpy.context.scene.collection.objects.link(tmp)
            bpy.context.view_layer.update()
            dg = bpy.context.evaluated_depsgraph_get()
            me = tmp.evaluated_get(dg).to_mesh()
            line = [(round(v.co.x, 4), round(v.co.y, 4)) for v in me.vertices]
            tmp.evaluated_get(dg).to_mesh_clear()
            bpy.data.objects.remove(tmp); bpy.data.curves.remove(thin)
            self.col["segs"].append({"pts": line, "r": radius, "kick": collide if collide is not True else 0})
        return self.add(o)

    def shape(self, name, pts2d, h, mat, z=0.0, bevel=True, collide=False, role="static"):
        me = bpy.data.meshes.new(name); bm = bmesh.new()
        vs = [bm.verts.new((x, y, z)) for x, y in pts2d]
        f = bm.faces.new(vs)
        ext = bmesh.ops.extrude_face_region(bm, geom=[f])
        for v in ext["geom"]:
            if isinstance(v, bmesh.types.BMVert):
                v.co.z = z + h
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        if bevel:
            b = o.modifiers.new("b", "BEVEL"); b.width = min(0.002, h * 0.3); b.segments = DETAIL["bevel"]
        o.data.materials.append(self.M[mat] if isinstance(mat, str) else mat)
        if collide:
            self.col["segs"].append({"pts": [(round(x, 4), round(y, 4)) for x, y in pts2d] + [(round(pts2d[0][0], 4), round(pts2d[0][1], 4))], "r": 0.0, "kick": collide if collide is not True else 0})
        return self.add(o, role)

    def insert(self, name, pts2d, hexs, glow, number):
        c = lin(hexs)
        m = S.principled(name, c, 0.0, 0.06, transmission=0.4, ior=1.5, emit=c, emit_strength=glow if self.lit else 0.0, coat=1.0)
        o = self.shape(name, pts2d, 0.0012, m, bevel=False)
        self.inserts[o] = (number, hexs)
        return o

    def label(self, text, x, y, size=0.013, rot=0.0, z=0.0004):
        cu = bpy.data.curves.new(text, "FONT"); cu.body = text; cu.size = size
        cu.font = bpy.data.fonts.load(FONT); cu.align_x = "CENTER"; cu.align_y = "CENTER"
        o = bpy.data.objects.new("lbl_" + text, cu); bpy.context.scene.collection.objects.link(o)
        o.location = (x, y, z); o.rotation_euler = (0, 0, rot)
        o.data.materials.append(self.M["ink"])
        return self.add(o)

    @staticmethod
    def circle(cx, cy, r, n=32):
        return [(cx + r * math.cos(t / n * math.tau), cy + r * math.sin(t / n * math.tau)) for t in range(n)]

    # ---------------- the table
    def build(self, ball_at):
        C = self.col
        # playfield and cabinet
        pf = self.box("playfield", (0, PL / 2, -0.005), (PW, PL, 0.01), "lacquer", 0, role="playfield")
        for sx in (-1, 1):
            self.box(f"side{sx}", (sx * (PW / 2 + 0.035), PL / 2 - 0.06, 0.03), (0.07, PL + 0.22, 0.1), "lacquer", 0.008)
            self.box(f"siderail{sx}", (sx * (PW / 2 + 0.035), PL / 2 - 0.06, 0.082), (0.05, PL + 0.2, 0.006), "steel", 0.002)
            # the side walls are colliders
            C["segs"].append({"pts": [(sx * PW / 2, -0.05), (sx * PW / 2, PL)], "r": 0.0, "kick": 0})
        self.box("lockdown", (0, -0.13, 0.085), (PW + 0.14, 0.05, 0.022), "chrome", 0.008)
        self.box("apron", (0, -0.055, 0.012), (PW, 0.11, 0.024), "lacquer", 0.004)
        self.label("{alqode}", 0, -0.055, 0.016, z=0.0245)
        # the arch round the top, a chrome-capped wall
        a = PW / 2 - 0.035
        arch = [(a, 0.6)] + [(a * math.cos(t), PL - 0.2 + 0.18 * math.sin(t)) for t in [i / 24 * math.pi for i in range(25)]] + [(-a, 0.6)]
        self.tube("archwall", [(x, y, 0.012) for x, y in arch], 0.006, "chrome", collide=True)
        # flippers (moving), their posts
        for sx, role in ((-1, "flipperL"), (1, "flipperR")):
            fl = self.shape(f"flipper{sx}", [(0, FLIP["r0"]), (FLIP["len"] - 0.005, FLIP["r1"]), (FLIP["len"], 0), (FLIP["len"] - 0.005, -FLIP["r1"]),
                                             (0, -FLIP["r0"]), (-0.011, -0.006), (-0.013, 0), (-0.011, 0.006)], 0.022, "band", role=role)
            fl.location = (sx * FLIP["x"], FLIP["y"], 0)
            fl.rotation_euler = (0, 0, math.radians(FLIP["rest"]) if sx < 0 else math.radians(180 - FLIP["rest"]))
            self.cyl(f"pivot{sx}", (sx * FLIP["x"], FLIP["y"], 0.022), 0.006, 0.005, "chrome")
            C["flippers"].append({"x": sx * FLIP["x"], "y": FLIP["y"], "side": sx})
        # slingshots: lacquer triangles in a rubber band that kicks
        for sx in (-1, 1):
            tri = [(sx * 0.178, 0.16), (sx * 0.178, 0.3), (sx * 0.112, 0.155)]
            if sx > 0:
                tri.reverse()
            self.shape(f"sling{sx}", tri, 0.028, "lacquer", collide=True)
            self.tube(f"band{sx}", [(sx * 0.181, 0.305, 0.014), (sx * 0.15, 0.235, 0.014), (sx * 0.108, 0.15, 0.014)], 0.0045, "band", collide=1.2)
        # inlanes and outlanes, lane lights
        n = 7
        for sx in (-1, 1):
            self.tube(f"guide{sx}", [(sx * 0.222, 0.38, 0.012), (sx * 0.218, 0.24, 0.012), (sx * 0.19, 0.15, 0.012), (sx * 0.13, 0.103, 0.012)], 0.003, "chrome", collide=True)
            for k in range(3):
                self.insert(f"lane{sx}{k}", self.circle(sx * 0.205, 0.26 + k * 0.032, 0.006, 16), EMER, 5.0, n)
                n += 1
        # plunger lane
        self.box("lanewall", (PW / 2 - 0.034, 0.42, 0.018), (0.005, 0.86, 0.036), "steel", 0.001)
        C["segs"].append({"pts": [(PW / 2 - 0.034, -0.01), (PW / 2 - 0.034, 0.85)], "r": 0.0025, "kick": 0})
        self.box("plunger", (PW / 2 - 0.016, -0.03, 0.014), (0.012, 0.1, 0.012), "chrome", 0.002)
        C["plunger"] = {"x": PW / 2 - 0.016, "y": 0.04}
        # the ball
        bx, by = ball_at or (PW / 2 - 0.016, 0.04)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=BALL_R, segments=48, ring_count=24, location=(bx, by, BALL_R))
        ball = bpy.context.active_object; ball.name = "ball"
        for f in ball.data.polygons:
            f.use_smooth = True
        ball.data.materials.append(self.M["chrome"])
        self.add(ball, "ball")
        # pop bumpers under the arch
        for i, (x, y) in enumerate([(-0.065, 0.86), (0.065, 0.86), (0.0, 0.77)]):
            self.insert(f"bump{i}_skirt", self.circle(x, y, 0.036, DETAIL["lathe"]), EMER, 4.0, 13 + i)
            self.cyl(f"bump{i}_body", (x, y, 0.0012), 0.024, 0.024, "lacquer", collide=1.6)
            self.cyl(f"bump{i}_cap", (x, y, 0.03), 0.031, 0.007, "chrome")
        # the work: five targets on an arc, a toy behind a lit arrow in the client's colour, the name printed below
        P.STEPS = DETAIL["lathe"]
        toys = [P.boba(), P.ring(), P.trophy(), P.bell(), P.stamp()]
        cx, cy, R = ARC
        self.targets = []
        for k, ((name, col, text), toy) in enumerate(zip(PROJECTS, toys)):
            ang = math.radians(152 - k * 31)
            x, y = cx + R * math.cos(ang), cy + R * math.sin(ang)
            toy.scale = (0.27, 0.27, 0.27)
            toy.location = (x, y + 0.02, 0)
            self.add(toy)
            C["circles"].append({"x": round(x, 4), "y": round(y + 0.02, 4), "r": 0.024, "kick": 0.6, "target": k})
            d = Vector((math.cos(ang), math.sin(ang)))
            rot = Matrix.Rotation(ang - math.pi / 2, 2)
            arrow = [(-0.013, 0), (0.013, 0), (0.013, 0.026), (0.022, 0.026), (0, 0.05), (-0.022, 0.026), (-0.013, 0.026)]
            base = Vector((x, y)) - d * 0.11
            self.insert(f"{name}_arrow", [tuple(base + rot @ Vector(p)) for p in arrow], col, 7.0, k + 1)
            lp = base - d * 0.035
            self.label(text, lp.x, lp.y, 0.0085, ang - math.pi / 2)
            self.targets.append({"name": name, "x": round(x, 4), "y": round(y + 0.02, 4), "ins": [round(base.x, 4), round(base.y, 4)], "col": col})
        # yours: one big round insert above the flippers, ringed in chrome
        yx, yy, yr = YOURS
        self.insert("yours_ins", self.circle(yx, yy, yr, DETAIL["lathe"]), EMER, 6.0, 6)
        self.tube("yours_ring", [(yx + (yr + 0.005) * math.cos(t / 32 * math.tau), yy + (yr + 0.005) * math.sin(t / 32 * math.tau), 0.001) for t in range(32)], 0.0018, "chrome", cyclic=True)
        self.label("YOURS", yx, yy - 0.045, 0.011)
        # a chrome wire ramp round the top (above the play, no collider: the ball runs under it)
        pts = [(0.19, 0.5, 0.02), (0.2, 0.68, 0.05)] + [(0.19 * math.cos(t), 0.86 + 0.1 * math.sin(t), 0.065) for t in [i / 8 * math.pi for i in range(9)]] + [(-0.2, 0.68, 0.05), (-0.19, 0.5, 0.02)]
        for off in (-0.011, 0.011):
            self.tube(f"ramp{off}", [(p[0] + off * (1 if p[0] > 0 else -1), p[1], p[2]) for p in pts], 0.0022, "chrome")
        # backbox: lacquer head, {alqode} in chrome on the glass (portrait and glass are drawn by the user of the table)
        self.box("head", (0, PL + 0.11, 0.37), (PW + 0.16, 0.15, 0.58), "lacquer", 0.012)
        letters = S.wordmark(depth=0.01, bevel=0.0025, res=max(2, DETAIL["bevel"]), curve_res=max(6, DETAIL["curve"] // 2))
        K = 0.23
        for m in letters:
            m.data.materials.append(self.M["chrome"])
            m.scale = (K, K, K)
            m.location = (m.location.x * K, PL - 0.002, GZ - GH / 2 + 0.035 + m.location.z * K)
            self.add(m)
        self.o_letter = next(m for m in letters if m.name == "o")

    def portrait(self):
        """his photo behind the backglass, for the stills (the page draws its own)"""
        mat = bpy.data.materials.new("portrait"); mat.use_nodes = True
        nt = mat.node_tree; nt.nodes.clear()
        tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping")
        img = nt.nodes.new("ShaderNodeTexImage"); img.image = bpy.data.images.load(FACE); img.extension = "CLIP"
        em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Strength"].default_value = 1.3 if self.lit else 0.0
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        sy = (GH / GW) * (1408 / 1549)
        mp.inputs["Scale"].default_value = (1, sy, 1); mp.inputs["Location"].default_value = (0, (1 - sy) * 0.62, 0)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"]); nt.links.new(mp.outputs[0], img.inputs["Vector"])
        nt.links.new(img.outputs["Color"], em.inputs["Color"]); nt.links.new(em.outputs[0], out.inputs["Surface"])
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, PL + 0.016, GZ), rotation=(math.radians(90), 0, 0))
        ph = bpy.context.active_object; ph.scale = (GW, GH, 1); ph.data.materials.append(mat)
        self.add(ph, "portrait")
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, GY, GZ), rotation=(math.radians(90), 0, 0))
        gl = bpy.context.active_object; gl.scale = (GW, GH, 1)
        gl.data.materials.append(S.principled("backglass", (1, 1, 1), 0.0, 0.0, transmission=1.0, ior=1.5))
        self.add(gl, "backglass")

    def lights(self):
        """the studio of the stills and of the light sheet: warm lamps along the sides, a soft key from above"""
        for sx in (-1, 1):
            for y in (0.25, 0.6, 0.9):
                l = bpy.data.lights.new("gi", "POINT"); l.energy = 0.5; l.color = (1.0, 0.78, 0.55); l.shadow_soft_size = 0.01
                lo = bpy.data.objects.new("gi", l); bpy.context.scene.collection.objects.link(lo)
                lo.location = (sx * (PW / 2 - 0.01), y, 0.04); lo.parent = self.root; lo.visible_camera = False
        key = bpy.data.lights.new("key", "AREA"); key.energy = 9; key.size = 0.9; key.color = (1.0, 0.86, 0.7)
        ko = bpy.data.objects.new("key", key); bpy.context.scene.collection.objects.link(ko)
        ko.location = (0.15, 0.7, 0.9); ko.parent = self.root
        ko.visible_camera = False; ko.visible_glossy = False; ko.visible_transmission = False
        for k, t in enumerate(self.targets):
            ld = bpy.data.lights.new(t["name"] + "_l", "POINT"); ld.energy = 0.35 if self.lit else 0.0; ld.color = lin(t["col"]); ld.shadow_soft_size = 0.02
            lo = bpy.data.objects.new(t["name"] + "_l", ld); bpy.context.scene.collection.objects.link(lo)
            lo.location = (t["x"], t["y"] - 0.05, 0.05); lo.parent = self.root; lo.visible_camera = False

    def tilt(self):
        self.root.rotation_euler = (math.radians(TILT), 0, 0)
        bpy.context.view_layer.update()
        return self.root.matrix_world.copy()
