import bpy
import bmesh
import math
import os
from mathutils import Vector, Euler

REPO_DIR = "/home/xingmangzxy/.gemini/antigravity/scratch/BobbyAI-digital-pet-repo"
OUT_DIR = os.path.join(REPO_DIR, "assets/models")
BOOKS_DIR = os.path.join(REPO_DIR, "assets/books")
LIGHTMAP_PATH = os.path.join(OUT_DIR, "szms_lightmap.png")
PREVIEW_PATH = "/home/xingmangzxy/.gemini/antigravity/brain/2d9ea47b-88da-4e88-805b-544645d71b41/scratch/preview_classroom_cycles.png"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(PREVIEW_PATH), exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# =========================================================
# 1. MATERIALS
# =========================================================
def make_mat(name, color, roughness=0.6, metallic=0.0, emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    return mat

m_wall = make_mat("WallCream", (0.85, 0.83, 0.79), roughness=0.88)
m_wall_trim = make_mat("WallSkirt", (0.62, 0.60, 0.56), roughness=0.72)
m_floor = make_mat("TerrazzoFloor", (0.72, 0.70, 0.66), roughness=0.42)
m_walnut_dark = make_mat("WalnutDark", (0.20, 0.12, 0.07), roughness=0.66)
m_walnut_slat = make_mat("WalnutSlat", (0.29, 0.18, 0.10), roughness=0.62)
m_oak = make_mat("LightOak", (0.56, 0.42, 0.27), roughness=0.56)
m_bronze = make_mat("BronzeFrame", (0.26, 0.21, 0.14), roughness=0.36, metallic=0.58)
m_metal_dark = make_mat("MetalDark", (0.16, 0.18, 0.21), roughness=0.40, metallic=0.68)
m_metal_light = make_mat("MetalSilver", (0.68, 0.71, 0.75), roughness=0.30, metallic=0.75)
m_desk_top = make_mat("DeskTopGrey", (0.74, 0.75, 0.77), roughness=0.45)
m_chair_dark = make_mat("ChairCharcoal", (0.11, 0.12, 0.15), roughness=0.58)
m_green_board = make_mat("DynamicChalkboardMat", (0.06, 0.16, 0.11), roughness=0.85)
m_proj_board = make_mat("DynamicProjBoardMat", (0.88, 0.89, 0.88), roughness=0.32)
m_flag_mat = make_mat("NationalFlagMat", (0.78, 0.07, 0.05), roughness=0.76)
m_clock_face_mat = make_mat("ClockFaceMat", (0.94, 0.94, 0.94), roughness=0.28)
m_classboard_mat = make_mat("ClassboardScreenMat", (0.05, 0.12, 0.24), roughness=0.25)
m_led_housing = make_mat("LedHousing", (0.86, 0.87, 0.89), roughness=0.36)
m_led_glow = make_mat("LedDiffuser", (1.0, 0.98, 0.93), roughness=0.18, emission=(1.0, 0.96, 0.88), emission_strength=2.2)
m_glass = make_mat("WindowGlass", (0.78, 0.88, 0.96), roughness=0.05, metallic=0.05, alpha=0.18)
m_red_brick = make_mat("NigangRedBrick", (0.42, 0.14, 0.09), roughness=0.86)
m_roof_tile = make_mat("LingnanRoofTile", (0.18, 0.20, 0.23), roughness=0.82)
m_tree_trunk = make_mat("TreeTrunk", (0.24, 0.16, 0.10), roughness=0.90)
m_tree_leaf = make_mat("TreeLeaf", (0.15, 0.34, 0.14), roughness=0.80)
m_ac_white = make_mat("ProjectorWhite", (0.84, 0.86, 0.88), roughness=0.34)
m_poster_mat = make_mat("CampusPosterMat", (0.86, 0.84, 0.80), roughness=0.60)
m_chalk_white = make_mat("ChalkWhite", (0.96, 0.96, 0.93), roughness=0.90)
m_blind_beige = make_mat("WindowBlindBeige", (0.78, 0.74, 0.66), roughness=0.78)
m_rubber_black = make_mat("RubberBlack", (0.05, 0.05, 0.06), roughness=0.85)
m_pages = make_mat("BookPages", (0.93, 0.91, 0.86), roughness=0.86)

# Load REAL 《伟伟道来》 book covers (book-01.webp ~ book-06.webp) and pack into GLB!
real_book_mats = []
for bi in range(1, 7):
    bpath = os.path.join(BOOKS_DIR, f"book-{bi:02d}.webp")
    bmat = bpy.data.materials.new(name=f"WeiweiBook_{bi}")
    bmat.use_nodes = True
    nt = bmat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if os.path.exists(bpath):
        try:
            bimg = bpy.data.images.load(bpath)
            bimg.pack()
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = bimg
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        except Exception:
            bsdf.inputs["Base Color"].default_value = (0.65, 0.12, 0.12, 1.0)
    else:
        bsdf.inputs["Base Color"].default_value = (0.65, 0.12, 0.12, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.52
    real_book_mats.append(bmat)

bottle_mats = [
    make_mat("BottlePink", (0.94, 0.50, 0.58), roughness=0.12, alpha=0.72),
    make_mat("BottleBlue", (0.42, 0.72, 0.96), roughness=0.12, alpha=0.72),
    make_mat("BottleGreen", (0.38, 0.82, 0.54), roughness=0.12, alpha=0.72),
]

# =========================================================
# 2. GEOMETRY HELPERS (Three.js Y-up -> Blender Z-up)
#    Blender X = Three X, Blender Y = -Three Z, Blender Z = Three Y
# =========================================================
shell_objects = []  # Static room shell objects to join & Cycles-bake UV2 lightmap!

def add_box(name, size, loc_three, mat, rot_three=(0, 0, 0), bevel=0.0, is_shell=False):
    sx, sy_h, sz = size
    tx, ty_h, tz = loc_three
    bx, by, bz = tx, -tz, ty_h
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(bx, by, bz))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (sx, sz, sy_h)
    bpy.ops.object.transform_apply(scale=True)
    rx, ry, rz = rot_three
    obj.rotation_euler = Euler((rx, -rz, ry), 'XYZ')
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    if is_shell:
        shell_objects.append(obj)
    return obj

def add_cyl(name, r, h, loc_three, mat, rot_three=(0, 0, 0), verts=20):
    tx, ty_h, tz = loc_three
    bx, by, bz = tx, -tz, ty_h
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=(bx, by, bz))
    obj = bpy.context.active_object
    obj.name = name
    rx, ry, rz = rot_three
    obj.rotation_euler = Euler((rx, -rz, ry), 'XYZ')
    obj.data.materials.append(mat)
    return obj

def add_plane_uv(name, w, h, loc_three, mat, facing="+Z"):
    tx, ty_h, tz = loc_three
    bx, by, bz = tx, -tz, ty_h
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    hw, hh = w / 2.0, h / 2.0
    if facing == "+Z":
        verts = [(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)]
    elif facing == "+X":
        verts = [(0, hw, -hh), (0, -hw, -hh), (0, -hw, hh), (0, hw, hh)]
    elif facing == "+Y":
        # Facing UP (+Z in Blender) for book covers on desks!
        verts = [(-hw, -hh, 0), (hw, -hh, 0), (hw, hh, 0), (-hw, hh, 0)]
    else:
        verts = [(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)]
    mesh.from_pydata(verts, [], [(0, 1, 2, 3)])
    uv_layer = mesh.uv_layers.new(name="UVMap")
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for i, loop in enumerate(mesh.loops):
        uv_layer.data[i].uv = uvs[i]
    obj.location = (bx, by, bz)
    obj.data.materials.append(mat)
    return obj

def add_sloped_plank(name, x0, z0, x1, z1, thick, y_start, y_end, mat, is_shell=False):
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    dx, dz = x1 - x0, z1 - z0
    L = math.hypot(dx, dz)
    nx, nz = -dz / L, dx / L
    if nz < 0:
        nx, nz = -nx, -nz
    by0, by1 = -y_start, -y_end
    ht = thick
    verts = [
        (x0, by0, z0), (x1, by0, z1), (x1 + nx * ht, by0, z1 + nz * ht), (x0 + nx * ht, by0, z0 + nz * ht),
        (x0, by1, z0), (x1, by1, z1), (x1 + nx * ht, by1, z1 + nz * ht), (x0 + nx * ht, by1, z0 + nz * ht),
    ]
    faces = [(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
    mesh.from_pydata(verts, [], faces)
    obj.data.materials.append(mat)
    if is_shell:
        shell_objects.append(obj)
    return obj

def add_real_book(name, loc_three, rot_y, cover_mat):
    """Build a realistic 3D book with white page block + real 《伟伟道来》 UV-mapped cover on top!"""
    tx, ty_h, tz = loc_three
    # White paper page block
    add_box(name + "_pg", (0.20, 0.026, 0.27), (tx, ty_h, tz), m_pages, rot_three=(0, rot_y, 0))
    # Colored spine & back cover
    add_box(name + "_sp", (0.21, 0.030, 0.278), (tx - 0.004, ty_h - 0.001, tz), cover_mat, rot_three=(0, rot_y, 0), bevel=0.002)
    # Crisp real cover plane on top
    cov = add_plane_uv(name + "_cov", 0.208, 0.276, (tx, ty_h + 0.016, tz), cover_mat, facing="+Y")
    cov.rotation_euler = Euler((0, 0, rot_y), 'XYZ')

# =========================================================
# 3. STATIC ARCHITECTURAL SHELL (Joined & Cycles GI-Baked!)
# =========================================================
# Floor & Front Podium Platform
add_box("ClassroomFloor", (14.4, 0.16, 12.2), (1.7, -0.08, 0.3), m_floor, is_shell=True)
add_box("FrontPlatform", (10.3, 0.06, 1.9), (0.0, 0.03, -4.25), m_wall_trim, bevel=0.008, is_shell=True)
add_box("FrontBaseboard", (10.4, 0.12, 0.04), (0.0, 0.12, -5.18), m_wall_trim, is_shell=True)
add_box("BackBaseboard", (10.4, 0.12, 0.04), (0.0, 0.06, 5.78), m_wall_trim, is_shell=True)

# Front & Back Walls + Gables (extended slightly into side walls so zero corner gaps!)
add_box("FrontWall", (10.90, 3.68, 0.28), (0.0, 1.84, -5.32), m_wall, is_shell=True)
add_box("BackWall", (10.90, 3.68, 0.28), (0.0, 1.84, 5.92), m_wall, is_shell=True)

def add_gable(name, tz):
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    by = -tz
    verts = [
        (-5.3, by - 0.12, 3.6), (5.3, by - 0.12, 3.6), (0.0, by - 0.12, 5.35),
        (-5.3, by + 0.12, 3.6), (5.3, by + 0.12, 3.6), (0.0, by + 0.12, 5.35),
    ]
    faces = [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]
    mesh.from_pydata(verts, [], faces)
    obj.data.materials.append(m_wall)
    shell_objects.append(obj)
    return obj

add_gable("FrontGable", -5.32)
add_gable("BackGable", 5.92)

# Left Window Wall base & header + Right Wall segments
add_box("LeftWallLow", (0.24, 0.90, 11.4), (-5.32, 0.45, 0.3), m_wall, is_shell=True)
add_box("LeftWindowSill", (0.34, 0.06, 11.3), (-5.26, 0.91, 0.3), m_wall_trim, bevel=0.01, is_shell=True)
add_box("LeftWallTop", (0.24, 0.46, 11.4), (-5.32, 3.42, 0.3), m_wall, is_shell=True)
add_box("RightWallFront", (0.24, 3.65, 0.90), (5.32, 1.825, -4.85), m_wall, is_shell=True)
add_box("RightWallMid", (0.24, 3.65, 6.30), (5.32, 1.825, 0.35), m_wall, is_shell=True)
add_box("RightWallBack", (0.24, 3.65, 0.95), (5.32, 1.825, 5.45), m_wall, is_shell=True)
add_box("FrontDoorHeader", (0.24, 0.72, 1.62), (5.32, 3.29, -3.6), m_wall, is_shell=True)
add_box("BackDoorHeader", (0.24, 0.72, 1.62), (5.32, 3.29, 4.25), m_wall, is_shell=True)
add_box("LeftSoffit", (0.55, 0.28, 11.4), (-5.0, 3.65, 0.3), m_wall, is_shell=True)
add_box("RightSoffit", (0.55, 0.28, 11.4), (5.0, 3.65, 0.3), m_wall, is_shell=True)

# =========================================================
# 4. PITCHED WALNUT WOOD-SLAT CEILING & HANGING LED FIXTURES
# =========================================================
add_sloped_plank("RoofBackLeft", -5.35, 3.58, 0.0, 5.35, 0.14, -5.45, 6.05, m_walnut_dark)
add_sloped_plank("RoofBackRight", 0.0, 5.35, 5.35, 3.58, 0.14, -5.45, 6.05, m_walnut_dark)

num_slats = 22
for side in (-1, 1):
    for i in range(num_slats):
        t0 = i / num_slats
        t1 = (i + 0.76) / num_slats
        x0 = side * (0.28 + t0 * 4.95)
        z0 = 5.26 - t0 * 1.65
        x1 = side * (0.28 + t1 * 4.95)
        z1 = 5.26 - t1 * 1.65
        if side == -1:
            add_sloped_plank(f"CeilingSlatL_{i}", x1, z1 - 0.05, x0, z0 - 0.05, 0.05, -5.22, 5.82, m_walnut_slat)
        else:
            add_sloped_plank(f"CeilingSlatR_{i}", x0, z0 - 0.05, x1, z1 - 0.05, 0.05, -5.22, 5.82, m_walnut_slat)

add_box("CentralRidgeBeam", (0.52, 0.34, 11.4), (0.0, 5.18, 0.3), m_walnut_dark, bevel=0.015)
# Smoke detector on central ridge beam (real classroom detail!)
add_cyl("CeilingSmokeDetector", 0.065, 0.035, (0.0, 4.99, -2.5), m_ac_white, verts=16)

for rz in (-4.7, -1.6, 1.5, 4.7):
    add_sloped_plank(f"RafterL_{rz}", -5.25, 3.44, -0.22, 5.10, 0.18, rz - 0.10, rz + 0.10, m_walnut_dark)
    add_sloped_plank(f"RafterR_{rz}", 0.22, 5.10, 5.25, 3.44, 0.18, rz - 0.10, rz + 0.10, m_walnut_dark)

led_positions = [
    (-2.45, 3.98, -3.2), (2.45, 3.98, -3.2),
    (-2.45, 3.98, 0.2), (2.45, 3.98, 0.2),
    (-2.45, 3.98, 3.4), (2.45, 3.98, 3.4),
    (-0.92, 4.35, -1.6), (0.92, 4.35, -1.6),
    (-0.92, 4.35, 1.8), (0.92, 4.35, 1.8),
]
def roof_underside_y(x):
    return 5.30 - abs(x) * (1.74 / 5.35)

for idx, (lx, ly, lz) in enumerate(led_positions):
    add_box(f"LedHousing_{idx}", (0.14, 0.06, 1.68), (lx, ly + 0.025, lz), m_led_housing, bevel=0.008)
    add_box(f"LedGlow_{idx}", (0.11, 0.025, 1.62), (lx, ly - 0.01, lz), m_led_glow)
    top_y = roof_underside_y(lx)
    rod_h = max(0.18, top_y - (ly + 0.04))
    rod_mid = (ly + 0.04) + rod_h * 0.5
    for dz in (-0.62, 0.62):
        add_cyl(f"LedRod_{idx}_{dz}", 0.009, rod_h, (lx, rod_mid, lz + dz), m_metal_dark, verts=8)
        add_cyl(f"LedCanopy_{idx}_{dz}", 0.036, 0.028, (lx, top_y - 0.01, lz + dz), m_ac_white, verts=10)

# =========================================================
# 5. FRONT BLACKBOARD WALL, PROJECTOR, FLAG, CLOCK, POSTER & OUTLETS
# =========================================================
add_box("BoardFrameTop", (7.96, 0.09, 0.14), (-0.15, 2.81, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameBot", (7.96, 0.09, 0.14), (-0.15, 1.03, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameLeft", (0.09, 1.86, 0.14), (-4.09, 1.92, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameRight", (0.09, 1.86, 0.14), (3.79, 1.92, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameMid", (0.07, 1.74, 0.12), (-0.18, 1.92, -5.13), m_bronze, bevel=0.008)
add_box("ChalkTray", (7.96, 0.035, 0.18), (-0.15, 0.99, -5.06), m_bronze, bevel=0.006)
for cx in (0.4, 0.56, 1.9, 2.1):
    add_cyl(f"TrayChalk_{cx}", 0.012, 0.08, (cx, 1.02, -5.02), m_chalk_white, rot_three=(0, 0, math.pi / 2), verts=8)

# Left Interactive Projection Board + Ultra-Short-Throw Projector
add_box("ProjBoardBack", (3.80, 1.70, 0.06), (-2.12, 1.92, -5.15), m_metal_light)
add_plane_uv("DynamicProjBoard", 3.52, 1.58, (-2.12, 1.92, -5.11), m_proj_board, facing="+Z")
add_box("ProjSpeakerL", (0.11, 1.56, 0.03), (-3.96, 1.92, -5.11), m_metal_dark)
add_box("ProjSpeakerR", (0.11, 1.56, 0.03), (-0.29, 1.92, -5.11), m_metal_dark)

add_box("ProjWallPlate", (0.28, 0.28, 0.04), (-2.12, 3.16, -5.18), m_ac_white, bevel=0.008)
add_box("ProjArm", (0.12, 0.10, 0.56), (-2.12, 3.14, -4.90), m_ac_white, bevel=0.01)
add_box("ProjBody", (0.58, 0.15, 0.42), (-2.12, 3.04, -4.64), m_ac_white, bevel=0.025)
add_box("ProjLensRecess", (0.24, 0.06, 0.10), (-2.12, 2.98, -4.82), m_metal_dark)
add_cyl("ProjConduit", 0.016, 0.42, (-3.15, 3.04, -5.17), m_ac_white, verts=10)
# Realistic wall power outlets above board (just like real photo!)
for ox in (-3.15, 1.85):
    add_box(f"WallOutlet_{ox}", (0.14, 0.09, 0.02), (ox, 3.25, -5.19), m_ac_white, bevel=0.004)

# Right Dynamic Green Chalkboard
add_box("GreenBoardBack", (3.88, 1.70, 0.05), (1.80, 1.92, -5.15), m_green_board)
add_plane_uv("DynamicChalkboard", 3.82, 1.64, (1.80, 1.92, -5.11), m_green_board, facing="+Z")

# National Flag + Circular Analog Wall Clock
add_plane_uv("NationalFlag", 1.18, 0.78, (-0.52, 3.30, -5.17), m_flag_mat, facing="+Z")
add_cyl("ClockCase", 0.32, 0.07, (0.72, 3.30, -5.16), m_metal_light, rot_three=(math.pi / 2, 0, 0), verts=36)
add_plane_uv("ClockFace", 0.57, 0.57, (0.72, 3.30, -5.118), m_clock_face_mat, facing="+Z")

def add_clock_hand(name, width, length, z_off, mat):
    empty = bpy.data.objects.new(name, None)
    empty.location = (0.72, 5.112 - z_off, 3.30)
    scene.collection.objects.link(empty)
    mesh = bpy.data.meshes.new(name + "_mesh")
    hand = bpy.data.objects.new(name + "_bar", mesh)
    scene.collection.objects.link(hand)
    hw = width / 2.0
    verts = [
        (-hw, -0.004, -0.02), (hw, -0.004, -0.02), (hw, -0.004, length), (-hw, -0.004, length),
        (-hw,  0.004, -0.02), (hw,  0.004, -0.02), (hw,  0.004, length), (-hw,  0.004, length),
    ]
    faces = [(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
    mesh.from_pydata(verts, [], faces)
    hand.data.materials.append(mat)
    hand.parent = empty
    return empty

add_clock_hand("ClockHourHand", 0.022, 0.15, 0.004, m_metal_dark)
add_clock_hand("ClockMinHand", 0.015, 0.21, 0.008, m_metal_dark)
add_clock_hand("ClockSecHand", 0.007, 0.23, 0.012, m_flag_mat)

# Wall AC/Breaker Box + PROPER UV-MAPPED Campus Poster (fixes sideways text bug 100%!)
add_box("WallACBox", (0.70, 0.32, 0.11), (4.42, 2.24, -5.14), m_ac_white, bevel=0.012)
add_box("WallACStripe", (0.62, 0.07, 0.02), (4.42, 2.28, -5.08), m_metal_dark)
add_plane_uv("WallPoster", 0.68, 0.96, (4.42, 1.48, -5.185), m_poster_mat, facing="+Z")

# Back Bulletin Board
add_box("BackBulletinFrame", (5.8, 1.48, 0.06), (0.0, 1.92, 5.76), m_bronze, bevel=0.01)
add_box("BackBulletinBoard", (5.62, 1.32, 0.04), (0.0, 1.92, 5.74), m_green_board)

# =========================================================
# 6. LEFT WINDOWS + ROLLER BLINDS + NIGANG RED-BRICK CAMPUS OUTSIDE
# =========================================================
add_box("LeftWindowGlass", (0.03, 2.30, 11.0), (-5.24, 2.08, 0.3), m_glass)
for wz in (-4.6, -2.65, -0.7, 1.25, 3.2, 5.15):
    add_box(f"WinMullion_{wz}", (0.14, 2.34, 0.09), (-5.24, 2.08, wz), m_metal_dark, bevel=0.008)
add_box("WinTransomTop", (0.12, 0.08, 11.1), (-5.24, 2.68, 0.3), m_metal_dark)
add_box("WinTransomMid", (0.10, 0.06, 11.1), (-5.24, 1.62, 0.3), m_metal_dark)
# Rolled-up classroom sunshade roller blinds along top of windows!
for b_idx, bz in enumerate((-3.62, -1.68, 0.28, 2.22, 4.18)):
    add_cyl(f"WindowBlind_{b_idx}", 0.042, 1.82, (-5.12, 3.12, bz), m_blind_beige, rot_three=(math.pi / 2, 0, 0), verts=14)

# Exterior Nigang Courtyard & Red-Brick Teaching Building
add_box("NigangCourtyard", (34.0, 0.2, 42.0), (-19.0, -3.3, 0.3), m_wall_trim)
add_box("NigangOppBuilding", (7.6, 14.2, 28.0), (-22.5, 3.6, 0.3), m_red_brick)
add_box("NigangOppRoofL", (5.8, 0.35, 29.0), (-20.4, 11.6, 0.3), m_roof_tile, rot_three=(0, 0, -0.38))
add_box("NigangOppRoofR", (5.8, 0.35, 29.0), (-24.6, 11.6, 0.3), m_roof_tile, rot_three=(0, 0, 0.38))
for fl in range(3):
    fy = -0.4 + fl * 4.1
    add_box(f"OppCorridorSlab_{fl}", (0.9, 0.26, 27.6), (-18.4, fy - 1.1, 0.3), m_wall)
    for wi in range(-3, 4):
        add_box(f"OppWin_{fl}_{wi}", (0.25, 1.75, 2.4), (-18.65, fy + 0.1, wi * 3.6), m_classboard_mat)

for idx, (tx, tz) in enumerate([(-11.8, -5.2), (-13.2, 1.0), (-11.4, 6.8)]):
    add_cyl(f"TreeTrunk_{idx}", 0.26, 4.2, (tx, -1.1, tz), m_tree_trunk, verts=10)
    for j, (ox, oy, oz, rad) in enumerate([(0, 1.7, 0, 1.85), (-0.9, 1.2, 0.7, 1.35), (0.8, 1.4, -0.6, 1.45), (0.2, 2.6, 0.2, 1.25)]):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rad, location=(tx + ox, -(tz + oz), oy))
        crown = bpy.context.active_object
        crown.name = f"TreeCrown_{idx}_{j}"
        crown.data.materials.append(m_tree_leaf)

# =========================================================
# 7. RIGHT OAK DOORWAYS, OPEN DOOR LEAF & RED-BRICK CORRIDOR
# =========================================================
for dz, tag in [(-3.6, "FrontDoor"), (4.25, "BackDoor")]:
    add_box(f"{tag}TransomGlass", (0.04, 0.50, 1.50), (5.32, 2.68, dz), m_glass)
    add_box(f"{tag}TopJamb", (0.30, 0.10, 1.68), (5.32, 2.94, dz), m_oak, bevel=0.008)
    add_box(f"{tag}MidJamb", (0.30, 0.08, 1.64), (5.32, 2.40, dz), m_oak, bevel=0.008)
    add_box(f"{tag}SideL", (0.30, 2.94, 0.10), (5.32, 1.47, dz - 0.80), m_oak, bevel=0.008)
    add_box(f"{tag}SideR", (0.30, 2.94, 0.10), (5.32, 1.47, dz + 0.80), m_oak, bevel=0.008)

# Open oak door leaf connected via hinges cleanly to right door jamb (z = -2.80)
add_box("FrontDoorLeaf", (0.055, 2.36, 1.04), (5.84, 1.18, -2.68), m_oak, rot_three=(0, 1.38, 0), bevel=0.008)
add_box("FrontDoorHandle", (0.08, 0.03, 0.14), (6.24, 1.04, -2.59), m_metal_light)
for hy in (0.42, 1.95):
    add_cyl(f"FrontDoorHinge_{hy}", 0.016, 0.09, (5.42, hy, -2.79), m_metal_light, verts=10)

# Electronic classboard outside front door
add_box("ClassboardFrame", (0.07, 0.74, 0.50), (5.48, 1.58, -2.25), m_metal_dark, bevel=0.012)
add_plane_uv("ClassboardScreen", 0.42, 0.64, (5.52, 1.58, -2.25), m_classboard_mat, facing="+X")

# Walkable Red-Brick Corridor
add_box("CorridorParapet", (0.32, 1.15, 12.2), (8.65, 0.575, 0.3), m_red_brick)
add_box("CorridorCoping", (0.38, 0.07, 12.2), (8.65, 1.18, 0.3), m_wall_trim, bevel=0.01)
add_box("CorridorRail", (0.08, 0.06, 12.2), (8.65, 1.38, 0.3), m_metal_light)
for pz in (-4.8, -1.4, 2.0, 5.4):
    add_box(f"CorridorPillar_{pz}", (0.56, 3.85, 0.56), (8.62, 1.925, pz), m_red_brick, bevel=0.015)
add_box("CorridorCeiling", (3.8, 0.20, 12.4), (7.10, 3.72, 0.3), m_walnut_slat)
add_box("CorridorEndFront", (3.6, 3.75, 0.24), (7.0, 1.875, -5.42), m_red_brick)
add_box("CorridorEndBack", (3.6, 3.75, 0.24), (7.0, 1.875, 6.02), m_red_brick)

# =========================================================
# 8. TEACHER'S PODIUM & 12 DETAILED STUDENT DESKS WITH REAL 《伟伟道来》 BOOKS
# =========================================================
px, pz = 1.9, -3.65
add_box("PodiumBody", (1.12, 0.94, 0.62), (px, 0.53, pz), m_oak, bevel=0.012)
add_box("PodiumFrontPanel", (0.96, 0.72, 0.04), (px, 0.53, pz + 0.31), m_walnut_dark, bevel=0.008)
add_box("PodiumTop", (1.24, 0.06, 0.74), (px, 1.03, pz), m_walnut_dark, bevel=0.012)
add_box("PodiumMonitor", (0.36, 0.04, 0.24), (px - 0.30, 1.07, pz - 0.05), m_metal_dark, bevel=0.006)
add_real_book("PodiumBook", (px + 0.24, 1.08, pz + 0.04), 0.16, real_book_mats[0])
add_box("PodiumEraser", (0.16, 0.045, 0.06), (px + 0.28, 1.08, pz - 0.20), m_chair_dark, bevel=0.005)

col_xs = [-3.4, -1.2, 1.2, 3.4]
row_zs = [-1.45, 0.75, 2.95]

seed = 0
for rz in row_zs:
    for cx in col_xs:
        seed += 1
        add_box(f"DeskTop_{seed}", (1.22, 0.045, 0.58), (cx, 0.74, rz), m_desk_top, bevel=0.008)
        add_box(f"DeskCubbyBot_{seed}", (1.10, 0.025, 0.44), (cx, 0.55, rz), m_metal_light)
        add_box(f"DeskCubbyBack_{seed}", (1.10, 0.19, 0.025), (cx, 0.645, rz - 0.21), m_metal_light)
        for side in (-0.54, 0.54):
            # Full connected C-frame: vertical leg + bottom foot + top under-desk rail + side cubby panel
            add_box(f"DeskLeg_{seed}_{side}", (0.042, 0.72, 0.045), (cx + side, 0.37, rz - 0.04), m_metal_dark, bevel=0.005)
            add_box(f"DeskTopRail_{seed}_{side}", (0.042, 0.032, 0.50), (cx + side, 0.708, rz), m_metal_dark, bevel=0.004)
            add_box(f"DeskCubbySide_{seed}_{side}", (0.024, 0.19, 0.44), (cx + side, 0.645, rz), m_metal_light)
            add_box(f"DeskFoot_{seed}_{side}", (0.048, 0.036, 0.52), (cx + side, 0.018, rz), m_metal_dark, bevel=0.005)
            add_box(f"DeskCapF_{seed}_{side}", (0.052, 0.024, 0.06), (cx + side, 0.012, rz + 0.24), m_rubber_black)
            add_box(f"DeskCapB_{seed}_{side}", (0.052, 0.024, 0.06), (cx + side, 0.012, rz - 0.24), m_rubber_black)
        # Cross modesty bar connecting left & right legs
        add_box(f"DeskCrossBar_{seed}", (1.08, 0.032, 0.032), (cx, 0.24, rz - 0.04), m_metal_dark)

        # Real 《伟伟道来》 book stacks on every desk!
        stack_n = 2 + (seed % 3)
        side_off = -0.36 if (seed % 2 == 0) else 0.36
        for b in range(stack_n):
            by_h = 0.778 + b * 0.035
            rot_y = (b - 1) * 0.10
            add_real_book(f"Book_{seed}_{b}", (cx + side_off, by_h, rz - 0.04), rot_y, real_book_mats[(seed + b) % len(real_book_mats)])

        # Open white exercise notebook on alternate desks
        if seed % 3 == 0:
            add_box(f"NotebookL_{seed}", (0.16, 0.008, 0.22), (cx - side_off * 0.3, 0.768, rz + 0.05), m_pages, rot_three=(0, 0.06, 0))
            add_box(f"NotebookR_{seed}", (0.16, 0.008, 0.22), (cx - side_off * 0.3 + 0.165, 0.768, rz + 0.06), m_pages, rot_three=(0, 0.06, 0))

        # Water / Genki Forest bottle
        if seed % 2 == 1:
            bx_off = -side_off
            add_cyl(f"Bottle_{seed}", 0.034, 0.18, (cx + bx_off, 0.85, rz + 0.14), bottle_mats[seed % 3], verts=12)
            add_cyl(f"BottleCap_{seed}", 0.018, 0.025, (cx + bx_off, 0.955, rz + 0.14), m_chalk_white, verts=10)

        # Ergonomic student chair (100% structurally connected rails & stretchers!)
        add_box(f"ChairSeat_{seed}", (0.44, 0.035, 0.41), (cx, 0.44, rz + 0.52), m_chair_dark, bevel=0.01)
        add_box(f"ChairBack_{seed}", (0.44, 0.32, 0.035), (cx, 0.70, rz + 0.715), m_chair_dark, rot_three=(-0.05, 0, 0), bevel=0.01)
        for lx in (-0.19, 0.19):
            add_box(f"ChairPost_{seed}_{lx}", (0.028, 0.36, 0.028), (cx + lx, 0.58, rz + 0.70), m_metal_dark)
            add_box(f"ChairLegF_{seed}_{lx}", (0.028, 0.44, 0.028), (cx + lx, 0.22, rz + 0.34), m_metal_dark)
            add_box(f"ChairLegB_{seed}_{lx}", (0.028, 0.44, 0.028), (cx + lx, 0.22, rz + 0.70), m_metal_dark)
            add_box(f"ChairSeatRail_{seed}_{lx}", (0.026, 0.026, 0.38), (cx + lx, 0.42, rz + 0.52), m_metal_dark)
            add_box(f"ChairLowRail_{seed}_{lx}", (0.022, 0.022, 0.36), (cx + lx, 0.16, rz + 0.52), m_metal_dark)
        add_box(f"ChairCrossF_{seed}", (0.38, 0.024, 0.024), (cx, 0.42, rz + 0.34), m_metal_dark)
        add_box(f"ChairCrossB_{seed}", (0.38, 0.024, 0.024), (cx, 0.16, rz + 0.70), m_metal_dark)

# =========================================================
# 9. JOIN STATIC SHELL & BAKE 2K CYCLES GI + AO LIGHTMAP ON UV2!
# =========================================================
bpy.ops.object.select_all(action='DESELECT')
for obj in shell_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = shell_objects[0]
bpy.ops.object.join()
shell = bpy.context.active_object
shell.name = "ClassroomShell"

# Ensure UV1 exists (uniform world-scale cube projection for tiled plaster/terrazzo in Three.js)
while len(shell.data.uv_layers) > 0:
    shell.data.uv_layers.remove(shell.data.uv_layers[0])
shell.data.uv_layers.new(name="UVMap")
shell.data.uv_layers.active_index = 0
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.cube_project(cube_size=2.0)
bpy.ops.object.mode_set(mode='OBJECT')

# Create UV2 for non-overlapping Cycles Lightmap baking!
shell.data.uv_layers.new(name="LightmapUV")
shell.data.uv_layers.active_index = 1
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.015)
bpy.ops.object.mode_set(mode='OBJECT')

# Setup realistic Shenzhen sunlit classroom lighting for Cycles GI bake!
sun_data = bpy.data.lights.new("BakeSun", type='SUN')
sun_data.energy = 3.8
sun_data.angle = math.radians(3.5)
sun_data.color = (1.0, 0.94, 0.84)
sun_obj = bpy.data.objects.new("BakeSun", sun_data)
# Sunlight streaming from left windows (-X) diagonally across desks toward right wall (+X)
sun_obj.rotation_euler = Euler((math.radians(48), math.radians(38), math.radians(-52)), 'XYZ')
scene.collection.objects.link(sun_obj)

# Window sky portal area light along left windows
win_data = bpy.data.lights.new("WindowSkyPortal", type='AREA')
win_data.shape = 'RECTANGLE'
win_data.size = 10.2
win_data.size_y = 2.2
win_data.energy = 320
win_data.color = (0.86, 0.93, 1.0)
win_obj = bpy.data.objects.new("WindowSkyPortal", win_data)
win_obj.location = (-5.05, -0.3, 2.1)
win_obj.rotation_euler = Euler((0, math.radians(-90), 0), 'XYZ')
scene.collection.objects.link(win_obj)

world = bpy.data.worlds.new("BakeWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (0.72, 0.84, 0.96, 1.0)
bg.inputs["Strength"].default_value = 0.65

# Create 2048x2048 Lightmap image target & attach unconnected Image Texture node to every shell material
lm_img = bpy.data.images.new("ClassroomLightmap", width=2048, height=2048, alpha=False)
temp_nodes = []
for slot in shell.material_slots:
    mat = slot.material
    if not mat or not mat.use_nodes:
        continue
    nt = mat.node_tree
    img_node = nt.nodes.new("ShaderNodeTexImage")
    img_node.image = lm_img
    nt.nodes.active = img_node
    temp_nodes.append((nt, img_node))

# Configure Cycles CPU + OpenImageDenoise (fast 16-thread GI bake!)
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 36
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 3
scene.render.bake.use_pass_direct = True
scene.render.bake.use_pass_indirect = True
scene.render.bake.use_pass_color = False  # Pure lighting (GI + soft shadows + AO), multiplied onto crisp PBR albedo in Three.js!
scene.render.bake.margin = 8

bpy.ops.object.select_all(action='DESELECT')
shell.select_set(True)
bpy.context.view_layer.objects.active = shell
shell.data.uv_layers.active_index = 1
shell.data.uv_layers[1].active = True
shell.data.uv_layers[1].active_render = True
bpy.context.view_layer.update()

print("Starting 2K Cycles GI + AO Lightmap bake (16 threads, OIDN)... UV layers:", [u.name for u in shell.data.uv_layers])
bpy.ops.object.bake(type='DIFFUSE')

lm_img.filepath_raw = LIGHTMAP_PATH
lm_img.file_format = 'PNG'
lm_img.save()
print(f"Saved Cycles 2K Lightmap: {LIGHTMAP_PATH}")

# Clean up temporary bake nodes & restore UV1 active before glTF export
for nt, node in temp_nodes:
    nt.nodes.remove(node)
shell.data.uv_layers.active_index = 0
shell.data.uv_layers[0].active = True
shell.data.uv_layers[0].active_render = True

# =========================================================
# 10. EXPORT GLB WITH BOTH UV1 (PBR) + UV2 (CYCLES LIGHTMAP)
# =========================================================
glb_path = os.path.join(OUT_DIR, "szms_classroom.glb")
bpy.ops.export_scene.gltf(
    filepath=glb_path,
    export_format='GLB',
    export_yup=True,
    export_apply=True,
    export_materials='EXPORT',
    export_lights=False,
    export_cameras=False,
)
print(f"Exported ArchViz classroom GLB: {glb_path}")
