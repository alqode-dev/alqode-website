# The "Yours is next" scene in Cycles, with the page's own camera, for the moments before the 3D
# is ready and for phones without it. Writes PNGs to .qc/raw/blender/yours/; scripts/blender/yours_still.md
# says how they become public/yours/still-*.{avif,webp}.
# Run from the repo:  blender -b --factory-startup --python scripts/blender/yours_still.py -- [samples]
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio as S
import props as P
import yours_export as X
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SAMPLES = int(argv[0]) if argv and argv[0].isdigit() else 256


def scene():
    S.reset()
    S.render_setup(SAMPLES, 100, 100)
    S.world("studio_small_09", 0.8, rot=-40)
    S.floor_pool(1.0, 2.6, rough=0.3, spec=0.16)
    S.softbox("top", (0, -0.3, 2.6), (0, 0, 0), (4, 1.0), 5.0)
    S.softbox("front_l", (-1.5, -2.6, 1.2), (math.radians(-70), 0, math.radians(-25)), (0.35, 2.2), 7.0)
    S.softbox("front_r", (1.6, -2.4, 0.9), (math.radians(-75), 0, math.radians(25)), (0.3, 1.8), 5.0)
    objs = P.all_five()
    by = {o.name: o for o in objs}
    by["stamp"].scale = (1.35, 1.35, 1.35)
    objs.append(X.o_glyph())
    for o in objs:
        X.settle(o)
        x, y, rot = X.REST[o.name]
        o.location = (x, y, 0)
        o.rotation_euler = (0, 0, math.radians(rot))
    pl = bpy.data.lights.new("o_light", "POINT"); pl.energy = 4; pl.color = (0.1, 1.0, 0.55); pl.shadow_soft_size = 0.25
    ol = bpy.data.objects.new("o_light", pl); bpy.context.scene.collection.objects.link(ol)
    ol.location = (X.REST["o"][0], X.REST["o"][1], 0.05)
    ol.visible_camera = False; ol.visible_glossy = False; ol.visible_transmission = False


def shoot(name, w, h, wide):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = w, h
    cam = S.camera(X.CAM["pos"], X.CAM["target"], lens=26 * 1.14)  # the page zooms phones by 1.14
    if wide:
        # same vertical view as the page on a wide screen, and the scene moved right of the words
        cam.data.sensor_fit = "VERTICAL"; cam.data.sensor_height = 24
        cam.data.lens = 12 / (math.tan(math.radians(X.CAM["hfov"] / 2)) / 1.1)
        cam.data.shift_x = -0.17
    S.render(os.path.join(X.RAW, name + ".png"))


scene()
shoot("still-portrait", 1170, 2532, False)
shoot("still-wide", 2400, 1350, True)
