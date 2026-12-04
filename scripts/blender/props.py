# The five souvenirs, one per project, modelled from code so they can be rebuilt, rendered and exported.
# Bochi: boba cup. Tiffany's: ring with a stone. Trophy SA: trophy. Masjid Notify: bell. FAIDA: rubber stamp.
import bpy, bmesh, math
import studio as S

# detail: high for Cycles stills, low for the phone (set by the export script)
STEPS = 64
PEARL = (16, 8)
TORUS = (96, 16)
RINGS = ((0.0, 0.016, 1), (0.024, 0.016, 7), (0.04, 0.02, 11), (0.016, 0.034, 6), (0.034, 0.036, 9))
CLAPPER = (32, 16)


def lathe(name, profile, steps=None, smooth=True):
    """Spin a (radius, height) profile around the vertical axis."""
    steps = steps or STEPS
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    verts = [bm.verts.new((r, 0, z)) for r, z in profile]
    edges = [bm.edges.new((verts[i], verts[i + 1])) for i in range(len(verts) - 1)]
    bmesh.ops.spin(bm, geom=verts + edges, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=steps, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons:
        p.use_smooth = smooth
    return ob


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = name
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    return o


def gold():
    return S.principled("gold", (1.0, 0.72, 0.30), 1.0, 0.16)


def trophy():
    m = gold()
    cup = lathe("trophy_cup", [(0.0, 0.0), (0.075, 0.0), (0.075, 0.018), (0.05, 0.03), (0.018, 0.045), (0.014, 0.09),
                               (0.03, 0.105), (0.02, 0.12), (0.035, 0.14), (0.085, 0.2), (0.115, 0.27), (0.122, 0.305),
                               (0.112, 0.31), (0.104, 0.27), (0.075, 0.21), (0.03, 0.165), (0.0, 0.16)])
    cup.data.materials.append(m)
    handles = []
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.05, minor_radius=0.009, major_segments=max(16, TORUS[0] // 2), minor_segments=max(6, TORUS[1] - 4),
                                         location=(sx * 0.118, 0, 0.235), rotation=(math.radians(90), 0, 0))
        h = bpy.context.active_object; h.data.materials.append(m)
        for p in h.data.polygons:
            p.use_smooth = True
        handles.append(h)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -0.03))
    base = bpy.context.active_object; base.scale = (0.17, 0.17, 0.06)
    base.data.materials.append(S.principled("plinth", (0.012, 0.012, 0.014), 0.0, 0.2, coat=1.0))
    bev = base.modifiers.new("b", "BEVEL"); bev.width = 0.006; bev.segments = 3
    bpy.context.view_layer.objects.active = base; bpy.ops.object.modifier_apply(modifier="b")
    return join([cup] + handles + [base], "trophy")


def ring():
    band_m = S.principled("platinum", (0.9, 0.9, 0.92), 1.0, 0.1)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.085, minor_radius=0.012, major_segments=TORUS[0], minor_segments=TORUS[1],
                                     location=(0, 0, 0.097), rotation=(math.radians(90), 0, 0))
    band = bpy.context.active_object; band.data.materials.append(band_m)
    for p in band.data.polygons:
        p.use_smooth = True
    # a round brilliant: flat facets, real refraction and colour fire
    stone = lathe("stone", [(0.0, -0.034), (0.046, 0.0), (0.046, 0.004), (0.03, 0.022), (0.0, 0.022)], steps=16, smooth=False)
    stone.location = (0, 0, 0.215)
    stone.data.materials.append(S.principled("diamond", (1, 1, 1), 0.0, 0.0, transmission=1.0, ior=2.42))
    try:
        stone.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Dispersion"].default_value = 0.6
    except KeyError:
        pass
    setting = lathe("setting", [(0.0, 0.17), (0.02, 0.17), (0.034, 0.192), (0.03, 0.2), (0.0, 0.2)], steps=max(12, STEPS // 2))
    setting.data.materials.append(band_m)
    return join([band, setting, stone], "ring")


def boba():
    cup = lathe("cup", [(0.0, 0.002), (0.05, 0.002), (0.05, 0.0), (0.066, 0.2), (0.069, 0.205), (0.064, 0.2),
                        (0.047, 0.006), (0.0, 0.006)])
    cup.data.materials.append(S.principled("plastic", (0.95, 0.97, 1.0), 0.0, 0.04, transmission=1.0, ior=1.45))
    tea = lathe("tea", [(0.0, 0.007), (0.046, 0.007), (0.061, 0.17), (0.0, 0.17)])
    tea.data.materials.append(S.principled("milk_tea", (0.62, 0.38, 0.22), 0.0, 0.35, subsurface=0.4))
    lid = lathe("lid", [(0.0, 0.26), (0.03, 0.255), (0.055, 0.235), (0.068, 0.208), (0.071, 0.205), (0.066, 0.205),
                        (0.052, 0.232), (0.028, 0.251), (0.0, 0.256)])
    lid.data.materials.append(cup.data.materials[0])
    pearls = []
    pm = S.principled("pearl", (0.02, 0.012, 0.01), 0.0, 0.08, coat=1.0)
    k = 0
    for ring_r, z, n in RINGS:
        for i in range(n):
            a = i / n * math.tau + z * 40
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0105, segments=PEARL[0], ring_count=PEARL[1],
                                                 location=(ring_r * math.cos(a), ring_r * math.sin(a), z))
            p = bpy.context.active_object; p.data.materials.append(pm)
            for f in p.data.polygons:
                f.use_smooth = True
            pearls.append(p); k += 1
    bpy.ops.mesh.primitive_cylinder_add(radius=0.0085, depth=0.3, vertices=max(10, STEPS // 3), location=(0.012, 0.0, 0.2),
                                        rotation=(0, math.radians(8), 0))
    straw = bpy.context.active_object
    straw.data.materials.append(S.principled("straw", (0.75, 0.04, 0.05), 0.0, 0.25, coat=0.6))
    for f in straw.data.polygons:
        f.use_smooth = True
    return join([cup, tea, lid, straw] + pearls, "boba")


def bell():
    m = S.principled("brass", (0.95, 0.66, 0.32), 1.0, 0.2)
    body = lathe("bell", [(0.0, 0.215), (0.012, 0.215), (0.016, 0.205), (0.045, 0.19), (0.058, 0.165), (0.064, 0.12),
                          (0.075, 0.06), (0.098, 0.02), (0.108, 0.006), (0.104, 0.0), (0.092, 0.008), (0.066, 0.05),
                          (0.054, 0.12), (0.048, 0.16), (0.034, 0.178), (0.0, 0.182)])
    body.data.materials.append(m)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.02, minor_radius=0.006, location=(0, 0, 0.232),
                                     rotation=(math.radians(90), 0, 0))
    loop = bpy.context.active_object; loop.data.materials.append(m)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.02, segments=CLAPPER[0], ring_count=CLAPPER[1], location=(0, 0, 0.018))
    clapper = bpy.context.active_object; clapper.data.materials.append(m)
    for o in (loop, clapper):
        for f in o.data.polygons:
            f.use_smooth = True
    return join([body, loop, clapper], "bell")


def stamp():
    wood = S.principled("wood", (0.34, 0.16, 0.07), 0.0, 0.35, coat=0.8)
    handle = lathe("handle", [(0.0, 0.205), (0.024, 0.2), (0.034, 0.185), (0.033, 0.165), (0.016, 0.14),
                              (0.013, 0.09), (0.03, 0.07), (0.034, 0.06), (0.0, 0.06)])
    handle.data.materials.append(wood)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.042))
    block = bpy.context.active_object; block.scale = (0.15, 0.1, 0.036)
    block.data.materials.append(wood)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.012))
    pad = bpy.context.active_object; pad.scale = (0.142, 0.092, 0.024)
    pad.data.materials.append(S.principled("rubber", (0.55, 0.03, 0.04), 0.0, 0.6))
    for o in (block, pad):
        bev = o.modifiers.new("b", "BEVEL"); bev.width = 0.004; bev.segments = 3
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="b")
    return join([handle, block, pad], "stamp")


def all_five():
    return [boba(), ring(), trophy(), bell(), stamp()]
