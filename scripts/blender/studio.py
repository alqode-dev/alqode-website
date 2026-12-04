# Shared studio for alqode stills: render setup, dark ground with studio light only in reflections,
# a reflection pool that fades into the void, soft light bars, and the wordmark rebuilt from the SVG.
import bpy, math, os
from mathutils import Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
# studio light maps from Poly Haven (CC0), downloaded locally into .qc/raw/hdri, not kept in the repo
HDRI = os.path.join(REPO, ".qc", "raw", "hdri")
GROUND = (0.0018, 0.0022, 0.0025, 1)      # #060708 in linear
EMERALD = (0.006, 0.42, 0.20)             # #10b981, linear-ish, slightly deeper


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def render_setup(samples=128, w=1170, h=2532, transparent=False):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 10
    sc.cycles.glossy_bounces = 6
    sc.cycles.transmission_bounces = 10
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.film_transparent = transparent
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass
    return sc


def world(hdri="studio_small_09", strength=1.0, rot=0.0, cam_sees=GROUND):
    """Studio light from a real light map, but the camera itself sees the page's ground colour."""
    sc = bpy.context.scene
    w = bpy.data.worlds.new("w"); sc.world = w
    w.use_nodes = True
    nt = w.node_tree; nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value[2] = math.radians(rot)
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(os.path.join(HDRI, hdri + "-2k.hdr"))
    bg_env = nt.nodes.new("ShaderNodeBackground"); bg_env.inputs["Strength"].default_value = strength
    bg_cam = nt.nodes.new("ShaderNodeBackground"); bg_cam.inputs["Color"].default_value = cam_sees
    lp = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixShader")
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], env.inputs["Vector"])
    nt.links.new(env.outputs["Color"], bg_env.inputs["Color"])
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs[0])
    nt.links.new(bg_env.outputs[0], mix.inputs[1])
    nt.links.new(bg_cam.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return w


def principled(name, color, metal=0.0, rough=0.5, **kw):
    mat = bpy.data.materials.new(name); mat.use_nodes = True
    b = mat.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    names = {"transmission": "Transmission Weight", "ior": "IOR", "coat": "Coat Weight", "coat_rough": "Coat Roughness",
             "emit": "Emission Color", "emit_strength": "Emission Strength", "spec": "Specular IOR Level",
             "sheen": "Sheen Weight", "subsurface": "Subsurface Weight", "aniso": "Anisotropic"}
    for k, v in kw.items():
        inp = b.inputs[names[k]]
        inp.default_value = (*v, 1) if isinstance(v, tuple) else v
    return mat


def chrome():
    return principled("chrome", (0.93, 0.94, 0.96), 1.0, 0.06)


def emerald_glass():
    return principled("emerald", EMERALD, 0.0, 0.05, transmission=1.0, ior=1.57,
                      emit=(0.0, 0.35, 0.16), emit_strength=0.15)


def floor_pool(r0=0.9, r1=2.6, rough=0.22, size=40, spec=0.35):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, 0))
    fl = bpy.context.active_object; fl.name = "floor"
    fm = principled("floor", (0.002, 0.0025, 0.003), 0.0, rough, spec=spec)
    nt = fm.node_tree; fb = nt.nodes["Principled BSDF"]
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sx = nt.nodes.new("ShaderNodeSeparateXYZ")
    cx = nt.nodes.new("ShaderNodeCombineXYZ")
    ln = nt.nodes.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"
    fade = nt.nodes.new("ShaderNodeMapRange"); fade.interpolation_type = "SMOOTHSTEP"
    fade.inputs["From Min"].default_value = r0; fade.inputs["From Max"].default_value = r1
    void = nt.nodes.new("ShaderNodeEmission"); void.inputs["Color"].default_value = GROUND
    mix = nt.nodes.new("ShaderNodeMixShader")
    out = nt.nodes["Material Output"]
    nt.links.new(geo.outputs["Position"], sx.inputs[0])
    nt.links.new(sx.outputs["X"], cx.inputs["X"]); nt.links.new(sx.outputs["Y"], cx.inputs["Y"])
    nt.links.new(cx.outputs[0], ln.inputs[0])
    nt.links.new(ln.outputs["Value"], fade.inputs["Value"])
    nt.links.new(fade.outputs["Result"], mix.inputs[0])
    nt.links.new(fb.outputs[0], mix.inputs[1]); nt.links.new(void.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    fl.data.materials.append(fm)
    return fl


def softbox(name, loc, rot, size, strength, color=(1, 1, 1), camera_visible=False):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    ob = bpy.context.active_object; ob.name = name
    ob.scale = (size[0], size[1], 1)
    mat = bpy.data.materials.new(name); mat.use_nodes = True
    nt = mat.node_tree; nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["To Min"].default_value = -1.0
    ab = nt.nodes.new("ShaderNodeMath"); ab.operation = "ABSOLUTE"
    sm = nt.nodes.new("ShaderNodeMapRange"); sm.interpolation_type = "SMOOTHSTEP"
    sm.inputs["From Min"].default_value = 1.0; sm.inputs["From Max"].default_value = 0.35
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = strength
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (*color, 1)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(tc.outputs["UV"], sep.inputs[0])
    nt.links.new(sep.outputs["Y" if size[1] < size[0] else "X"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], ab.inputs[0]); nt.links.new(ab.outputs[0], sm.inputs["Value"])
    nt.links.new(sm.outputs["Result"], mul.inputs[0]); nt.links.new(mul.outputs[0], em.inputs["Strength"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    ob.data.materials.append(mat)
    ob.visible_camera = camera_visible
    ob.visible_shadow = False
    return ob


def wordmark(depth=0.075, bevel=0.016, res=6, curve_res=24):
    """{alqode} from the SVG as real geometry: 8 objects, braces first and last, 2 units wide,
    standing on the floor and facing -Y. Returns the objects left to right."""
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=os.path.join(REPO, "public", "brand", "alqode-wordmark.svg"))
    curves = [o for o in bpy.data.objects if o not in before and o.type == "CURVE"]
    # normalise: total width 2
    xs = []
    for o in curves:
        for c in o.bound_box:
            xs.append((o.matrix_world @ Vector(c)).x)
    k = 2.0 / (max(xs) - min(xs))
    out = []
    for o in curves:
        cu = o.data
        cu.dimensions = "2D"; cu.fill_mode = "BOTH"
        o.scale = (o.scale[0] * k, o.scale[1] * k, 1)
        bpy.context.view_layer.update()
        s = o.scale[0]
        cu.extrude = depth / s
        cu.bevel_depth = bevel / s
        cu.bevel_resolution = res
        cu.offset = -bevel / s * 0.95
        cu.resolution_u = curve_res
        out.append(o)
    bpy.context.view_layer.update()
    # convert to meshes, stand upright
    meshes = []
    for o in out:
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.convert(target="MESH")
        m = bpy.context.active_object
        m.data.materials.clear()          # the SVG's own dark fill would sit under every material we add
        bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
        meshes.append(m)
    meshes.sort(key=lambda m: m.location.x)
    cx = (min(m.location.x for m in meshes) + max(m.location.x for m in meshes)) / 2
    for m in meshes:
        m.location.x -= cx
        # the SVG lies in XY; stand it up so it reads facing -Y
        m.location = (m.location.x, 0.0, m.location.y)
        m.rotation_euler = (math.radians(90), 0, 0)
        for p in m.data.polygons:
            p.use_smooth = True
    bpy.context.view_layer.update()
    zmin = min((m.matrix_world @ Vector(c)).z for m in meshes for c in m.bound_box)
    for m in meshes:
        m.location.z -= zmin
    names = ["brace_l", "a", "l", "q", "o", "d", "e", "brace_r"]
    for m, n in zip(meshes, names):
        m.name = n
    return meshes


def camera(loc, target, lens=50, fstop=None, name="cam"):
    cd = bpy.data.cameras.new(name); cd.lens = lens
    cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36   # lens means the same on a tall phone as on a wide screen
    cam = bpy.data.objects.new(name, cd); bpy.context.scene.collection.objects.link(cam)
    cam.location = loc
    t = Vector(target)
    cam.rotation_euler = (t - cam.location).to_track_quat("-Z", "Y").to_euler()
    if fstop:
        cd.dof.use_dof = True
        cd.dof.focus_distance = (t - cam.location).length
        cd.dof.aperture_fstop = fstop
    bpy.context.scene.camera = cam
    return cam


def render(path):
    sc = bpy.context.scene
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("WROTE", path)


def save(path):
    bpy.ops.wm.save_as_mainfile(filepath=path)
    print("SAVED", path)
