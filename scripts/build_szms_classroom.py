import bpy
import bmesh
import math
import os
from mathutils import Vector, Euler

OUT_DIR = "/home/xingmangzxy/.gemini/antigravity/scratch/BobbyAI-digital-pet-repo/assets/models"
PREVIEW_PATH = "/home/xingmangzxy/.gemini/antigravity/brain/2d9ea47b-88da-4e88-805b-544645d71b41/scratch/preview_classroom_blender.png"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(PREVIEW_PATH), exist_ok=True)

# Clean scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Helper: create PBR material
def make_mat(name, color, roughness=0.6, metallic=0.0, emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
    return mat

def make_brick_mat(name="NigangRedBrick"):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    # Rotate mapping so brick rows run horizontally along Y-Z wall faces!
    mapping.inputs["Rotation"].default_value = (math.pi / 2, 0.0, math.pi / 2)
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.inputs["Color1"].default_value = (0.44, 0.13, 0.08, 1.0)
    brick.inputs["Color2"].default_value = (0.33, 0.09, 0.055, 1.0)
    brick.inputs["Mortar"].default_value = (0.58, 0.52, 0.45, 1.0)
    brick.inputs["Scale"].default_value = 3.2
    brick.inputs["Mortar Size"].default_value = 0.022
    brick.inputs["Brick Width"].default_value = 0.55
    brick.inputs["Row Height"].default_value = 0.22
    nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], brick.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.86
    return mat

def make_terrazzo_mat(name="TerrazzoFloor"):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.offset = 0.0
    brick.inputs["Color1"].default_value = (0.64, 0.62, 0.58, 1.0)
    brick.inputs["Color2"].default_value = (0.68, 0.66, 0.62, 1.0)
    brick.inputs["Mortar"].default_value = (0.46, 0.44, 0.41, 1.0)
    brick.inputs["Scale"].default_value = 1.65
    brick.inputs["Mortar Size"].default_value = 0.012
    brick.inputs["Brick Width"].default_value = 1.0
    brick.inputs["Row Height"].default_value = 1.0
    nt.links.new(tex_coord.outputs["Object"], brick.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.52
    return mat

# Materials palette (tuned to real Shenzhen Middle School Nigang classroom photo)
m_wall = make_mat("WallCream", (0.84, 0.82, 0.78), roughness=0.88)
m_wall_trim = make_mat("WallSkirt", (0.58, 0.56, 0.52), roughness=0.75)
m_walnut_dark = make_mat("WalnutDark", (0.20, 0.12, 0.07), roughness=0.68)
m_walnut_slat = make_mat("WalnutSlat", (0.28, 0.17, 0.10), roughness=0.64)
m_oak = make_mat("LightOak", (0.56, 0.42, 0.27), roughness=0.58)
m_bronze = make_mat("BronzeFrame", (0.26, 0.21, 0.14), roughness=0.38, metallic=0.55)
m_metal_dark = make_mat("MetalDark", (0.18, 0.20, 0.23), roughness=0.42, metallic=0.65)
m_metal_light = make_mat("MetalSilver", (0.65, 0.68, 0.72), roughness=0.32, metallic=0.72)
m_desk_top = make_mat("DeskTopGrey", (0.72, 0.74, 0.76), roughness=0.48)
m_chair_dark = make_mat("ChairCharcoal", (0.12, 0.13, 0.16), roughness=0.62)
m_green_board = make_mat("DynamicChalkboardMat", (0.06, 0.16, 0.11), roughness=0.85)
m_proj_board = make_mat("DynamicProjBoardMat", (0.86, 0.88, 0.87), roughness=0.35)
m_flag_mat = make_mat("NationalFlagMat", (0.78, 0.07, 0.05), roughness=0.78)
m_clock_face_mat = make_mat("ClockFaceMat", (0.94, 0.94, 0.94), roughness=0.3)
m_classboard_mat = make_mat("ClassboardScreenMat", (0.05, 0.12, 0.24), roughness=0.25)
m_led_housing = make_mat("LedHousing", (0.86, 0.87, 0.89), roughness=0.38)
m_led_glow = make_mat("LedDiffuser", (1.0, 0.98, 0.93), roughness=0.18, emission=(1.0, 0.96, 0.88), emission_strength=1.8)
m_glass = make_mat("WindowGlass", (0.78, 0.88, 0.96), roughness=0.06, metallic=0.05, alpha=0.22)
m_red_brick = make_brick_mat()
m_floor = make_terrazzo_mat()
m_roof_tile = make_mat("LingnanRoofTile", (0.19, 0.21, 0.24), roughness=0.82)
m_tree_trunk = make_mat("TreeTrunk", (0.24, 0.16, 0.10), roughness=0.9)
m_tree_leaf = make_mat("TreeLeaf", (0.15, 0.34, 0.14), roughness=0.8)
m_ac_white = make_mat("ProjectorWhite", (0.82, 0.84, 0.86), roughness=0.36)
m_poster_red = make_mat("PosterRed", (0.74, 0.14, 0.12), roughness=0.7)
m_chalk_white = make_mat("ChalkWhite", (0.95, 0.95, 0.92), roughness=0.9)

book_mats = [
    make_mat("BookRed", (0.68, 0.10, 0.10), roughness=0.65),
    make_mat("BookBlue", (0.10, 0.28, 0.62), roughness=0.65),
    make_mat("BookGreen", (0.10, 0.45, 0.22), roughness=0.65),
    make_mat("BookAmber", (0.74, 0.42, 0.08), roughness=0.65),
    make_mat("BookPages", (0.92, 0.90, 0.85), roughness=0.85),
]
bottle_mats = [
    make_mat("BottlePink", (0.92, 0.52, 0.58), roughness=0.15, alpha=0.72),
    make_mat("BottleBlue", (0.45, 0.72, 0.95), roughness=0.15, alpha=0.72),
    make_mat("BottleGreen", (0.42, 0.82, 0.55), roughness=0.15, alpha=0.72),
]

# Coordinate convention:
# We build directly in Blender Z-up where:
#   X = classroom left(-5.2) to right(+5.2), corridor (+5.2..+8.6)
#   Y = classroom back(-5.8) to front(+5.2)  --> glTF export converts Blender (X, Y, Z) to Three.js (X, Z, -Y)!
#   WAIT: Verify glTF Y-up axis mapping!
#   In Blender glTF exporter (+Y Up enabled, default):
#     Blender (x, y, z) -> Three.js (x, z, -y)
#   So to match our Three.js classroom coordinates where:
#     Three.js X in [-5.2, +5.2] (left windows = -5.2, right door = +5.2, corridor = +5.2..+8.6)
#     Three.js Y = height (0..5.2)
#     Three.js Z in [-5.2, +5.8] (front blackboard = -5.2, back wall = +5.8)
#   We simply set:
#     Blender X = Three.js X
#     Blender Y = -Three.js Z   (so Front Blackboard is at Blender Y = +5.2, Back Wall at Blender Y = -5.8!)
#     Blender Z = Three.js Y    (height!)

def add_box(name, size, loc_three, mat, rot_three=(0, 0, 0), bevel=0.0):
    """Add a box specified in Three.js (x, y_up, z) coordinates & dimensions."""
    sx, sy_h, sz = size
    tx, ty_h, tz = loc_three
    bx, by, bz = tx, -tz, ty_h
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(bx, by, bz))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (sx, sz, sy_h)
    bpy.ops.object.transform_apply(scale=True)
    # Apply rotation (Three.js Euler XYZ -> Blender Euler)
    rx, ry, rz = rot_three
    obj.rotation_euler = Euler((rx, -rz, ry), 'XYZ')
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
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
    """Create a clean UV-mapped quad facing a Three.js direction."""
    tx, ty_h, tz = loc_three
    bx, by, bz = tx, -tz, ty_h
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    hw, hh = w / 2.0, h / 2.0
    if facing == "+Z":
        # Facing into classroom from front wall (Blender -Y normal)
        verts = [(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)]
    elif facing == "+X":
        # Facing +X (corridor electronic classboard)
        verts = [(0, hw, -hh), (0, -hw, -hh), (0, -hw, hh), (0, hw, hh)]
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

# =========================================================
# 1. FLOOR & FRONT PODIUM STEP
# =========================================================
add_box("ClassroomFloor", (14.4, 0.16, 12.2), (1.7, -0.08, 0.3), m_floor)
add_box("FrontPlatform", (10.3, 0.06, 1.9), (0.0, 0.03, -4.25), m_wall_trim, bevel=0.01)

# Baseboard trim along front and back walls
add_box("FrontBaseboard", (10.4, 0.12, 0.04), (0.0, 0.12, -5.18), m_wall_trim)
add_box("BackBaseboard", (10.4, 0.12, 0.04), (0.0, 0.06, 5.78), m_wall_trim)

# =========================================================
# 2. WALLS & SIGNATURE SHENZHEN MIDDLE SCHOOL PITCHED GABLE ROOF
# =========================================================
# Front wall base + triangular gable
add_box("FrontWall", (10.6, 3.65, 0.24), (0.0, 1.825, -5.32), m_wall)
add_box("BackWall", (10.6, 3.65, 0.24), (0.0, 1.825, 5.92), m_wall)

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
    return obj

add_gable("FrontGable", -5.32)
add_gable("BackGable", 5.92)

# Back cultural bulletin board
add_box("BackBulletinFrame", (5.8, 1.48, 0.06), (0.0, 1.92, 5.76), m_bronze, bevel=0.01)
add_box("BackBulletinBoard", (5.62, 1.32, 0.04), (0.0, 1.92, 5.74), m_green_board)

# Pitched Walnut Wood-Slat Ceiling — built directly in world vertices so it fits the gable 100% flush!
def add_sloped_plank(name, x0, z0, x1, z1, thick, y_start, y_end, mat):
    """Build an exact sloped rectangular prism from (x0,z0) to (x1,z1) spanning Three.js z=[y_start, y_end]."""
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    dx, dz = x1 - x0, z1 - z0
    L = math.hypot(dx, dz)
    # Outward normal pointing UP (+Z)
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
    return obj

# Flush left & right roof backing panels (from eaves x=+-5.35, z=3.58 straight up to ridge x=0, z=5.35!)
add_sloped_plank("RoofBackLeft", -5.35, 3.58, 0.0, 5.35, 0.14, -5.45, 6.05, m_walnut_dark)
add_sloped_plank("RoofBackRight", 0.0, 5.35, 5.35, 3.58, 0.14, -5.45, 6.05, m_walnut_dark)

# Individual 3D walnut wood slats hugging the underside of BOTH roof slopes!
num_slats = 20
for side in (-1, 1):
    for i in range(num_slats):
        t0 = i / num_slats
        t1 = (i + 0.78) / num_slats
        x0 = side * (0.28 + t0 * 4.95)
        z0 = 5.26 - t0 * 1.65
        x1 = side * (0.28 + t1 * 4.95)
        z1 = 5.26 - t1 * 1.65
        if side == -1:
            add_sloped_plank(f"CeilingSlatL_{i}", x1, z1 - 0.05, x0, z0 - 0.05, 0.05, -5.22, 5.82, m_walnut_slat)
        else:
            add_sloped_plank(f"CeilingSlatR_{i}", x0, z0 - 0.05, x1, z1 - 0.05, 0.05, -5.22, 5.82, m_walnut_slat)

# Central walnut ridge beam & angled cross-rafters (flush against roof!)
add_box("CentralRidgeBeam", (0.52, 0.34, 11.4), (0.0, 5.18, 0.3), m_walnut_dark, bevel=0.015)
for rz in (-4.7, -1.6, 1.5, 4.7):
    add_sloped_plank(f"RafterL_{rz}", -5.25, 3.44, -0.22, 5.10, 0.18, rz - 0.10, rz + 0.10, m_walnut_dark)
    add_sloped_plank(f"RafterR_{rz}", 0.22, 5.10, 5.25, 3.44, 0.18, rz - 0.10, rz + 0.10, m_walnut_dark)

# Recessed white soffit boxes on left/right eaves (just like real photo!)
add_box("LeftSoffit", (0.55, 0.28, 11.4), (-5.0, 3.65, 0.3), m_wall)
add_box("RightSoffit", (0.55, 0.28, 11.4), (5.0, 3.65, 0.3), m_wall)

# Hanging Linear LED Bar Lights (detailed housing + glowing diffuser + dual suspension rods)
led_positions = [
    (-2.45, 3.98, -3.2), (2.45, 3.98, -3.2),
    (-2.45, 3.98, 0.2), (2.45, 3.98, 0.2),
    (-2.45, 3.98, 3.4), (2.45, 3.98, 3.4),
    (-0.92, 4.35, -1.6), (0.92, 4.35, -1.6),
    (-0.92, 4.35, 1.8), (0.92, 4.35, 1.8),
]
for idx, (lx, ly, lz) in enumerate(led_positions):
    add_box(f"LedHousing_{idx}", (0.14, 0.06, 1.68), (lx, ly + 0.025, lz), m_led_housing, bevel=0.008)
    add_box(f"LedGlow_{idx}", (0.11, 0.025, 1.62), (lx, ly - 0.01, lz), m_led_glow)
    for dz in (-0.62, 0.62):
        add_cyl(f"LedRod_{idx}_{dz}", 0.01, 0.85, (lx, ly + 0.44, lz + dz), m_metal_dark, verts=8)

# =========================================================
# 3. FRONT BLACKBOARD WALL (Matching real photo + video!)
# =========================================================
# Bronze extruded double-track outer frame
add_box("BoardFrameTop", (7.96, 0.09, 0.14), (-0.15, 2.81, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameBot", (7.96, 0.09, 0.14), (-0.15, 1.03, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameLeft", (0.09, 1.86, 0.14), (-4.09, 1.92, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameRight", (0.09, 1.86, 0.14), (3.79, 1.92, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameMid", (0.07, 1.74, 0.12), (-0.18, 1.92, -5.13), m_bronze, bevel=0.008)
# Protruding chalk trough + chalk sticks
add_box("ChalkTray", (7.96, 0.035, 0.18), (-0.15, 0.99, -5.06), m_bronze, bevel=0.006)
for cx in (0.4, 0.56, 1.9, 2.1):
    add_cyl(f"TrayChalk_{cx}", 0.012, 0.08, (cx, 1.02, -5.02), m_chalk_white, rot_three=(0, 0, math.pi / 2), verts=8)

# Left half: Interactive White Projection Board (named for Three.js dynamic CanvasTexture!)
add_box("ProjBoardBack", (3.80, 1.70, 0.06), (-2.12, 1.92, -5.15), m_metal_light)
add_plane_uv("DynamicProjBoard", 3.52, 1.58, (-2.12, 1.92, -5.11), m_proj_board, facing="+Z")
# Side speaker grilles on interactive whiteboard
add_box("ProjSpeakerL", (0.11, 1.56, 0.03), (-3.96, 1.92, -5.11), m_metal_dark)
add_box("ProjSpeakerR", (0.11, 1.56, 0.03), (-0.29, 1.92, -5.11), m_metal_dark)

# Ultra-short-throw projector mounted above left board (matching real photo!)
add_box("ProjWallPlate", (0.28, 0.28, 0.04), (-2.12, 3.16, -5.18), m_ac_white, bevel=0.008)
add_box("ProjArm", (0.12, 0.10, 0.56), (-2.12, 3.14, -4.90), m_ac_white, bevel=0.01)
add_box("ProjBody", (0.58, 0.15, 0.42), (-2.12, 3.04, -4.64), m_ac_white, bevel=0.025)
add_box("ProjLensRecess", (0.24, 0.06, 0.10), (-2.12, 2.98, -4.82), m_metal_dark)
add_cyl("ProjConduit", 0.018, 0.42, (-3.15, 3.04, -5.17), m_ac_white, verts=10)

# Right half: Dynamic Matte Green Chalkboard (named for Three.js dynamic CanvasTexture!)
add_box("GreenBoardBack", (3.88, 1.70, 0.05), (1.80, 1.92, -5.15), m_green_board)
add_plane_uv("DynamicChalkboard", 3.82, 1.64, (1.80, 1.92, -5.11), m_green_board, facing="+Z")

# Chinese National Flag above blackboard (named for Three.js crisp flag texture)
add_plane_uv("NationalFlag", 1.18, 0.78, (-0.52, 3.30, -5.17), m_flag_mat, facing="+Z")

# 3D Silver-Rimmed Analog Wall Clock (with live animated 3D hand pivots!)
clock_loc = (0.72, 3.30, -5.16)
add_cyl("ClockCase", 0.32, 0.07, clock_loc, m_metal_light, rot_three=(math.pi / 2, 0, 0), verts=36)
add_plane_uv("ClockFace", 0.57, 0.57, (0.72, 3.30, -5.118), m_clock_face_mat, facing="+Z")

# Pivot empties for animated clock hands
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

# Wall AC / Distribution Box + Red/White Campus Poster (just like real photo!)
add_box("WallACBox", (0.70, 0.32, 0.11), (4.42, 2.24, -5.14), m_ac_white, bevel=0.012)
add_box("WallACStripe", (0.62, 0.07, 0.02), (4.42, 2.28, -5.08), m_metal_dark)
add_box("WallPoster", (0.68, 0.96, 0.015), (4.42, 1.48, -5.19), m_poster_red)

# =========================================================
# 4. LEFT FLOOR-TO-CEILING WINDOWS & NIGANG RED-BRICK CAMPUS OUTSIDE
# =========================================================
add_box("LeftWallLow", (0.24, 0.90, 11.4), (-5.32, 0.45, 0.3), m_wall)
add_box("LeftWindowSill", (0.34, 0.06, 11.3), (-5.26, 0.91, 0.3), m_wall_trim, bevel=0.01)
add_box("LeftWallTop", (0.24, 0.46, 11.4), (-5.32, 3.42, 0.3), m_wall)
add_box("LeftWindowGlass", (0.03, 2.30, 11.0), (-5.24, 2.08, 0.3), m_glass)

for wz in (-4.6, -2.65, -0.7, 1.25, 3.2, 5.15):
    add_box(f"WinMullion_{wz}", (0.14, 2.34, 0.09), (-5.24, 2.08, wz), m_metal_dark, bevel=0.008)
add_box("WinTransomTop", (0.12, 0.08, 11.1), (-5.24, 2.68, 0.3), m_metal_dark)
add_box("WinTransomMid", (0.10, 0.06, 11.1), (-5.24, 1.62, 0.3), m_metal_dark)

# Outside Nigang Courtyard & Opposite Red-Brick Teaching Building
add_box("NigangCourtyard", (34.0, 0.2, 42.0), (-19.0, -3.3, 0.3), m_wall_trim)
add_box("NigangOppBuilding", (7.6, 14.2, 28.0), (-22.5, 3.6, 0.3), m_red_brick)
# Lingnan pitched grey-tile roof on opposite building
add_box("NigangOppRoofL", (5.8, 0.35, 29.0), (-20.4, 11.6, 0.3), m_roof_tile, rot_three=(0, 0, -0.38))
add_box("NigangOppRoofR", (5.8, 0.35, 29.0), (-24.6, 11.6, 0.3), m_roof_tile, rot_three=(0, 0, 0.38))
# Recessed horizontal corridor slabs & windows on opposite building
for fl in range(3):
    fy = -0.4 + fl * 4.1
    add_box(f"OppCorridorSlab_{fl}", (0.9, 0.26, 27.6), (-18.4, fy - 1.1, 0.3), m_wall)
    for wi in range(-3, 4):
        add_box(f"OppWin_{fl}_{wi}", (0.25, 1.75, 2.4), (-18.65, fy + 0.1, wi * 3.6), m_classboard_mat)

# Multi-layered campus trees outside window
for idx, (tx, tz) in enumerate([(-11.8, -5.2), (-13.2, 1.0), (-11.4, 6.8)]):
    add_cyl(f"TreeTrunk_{idx}", 0.26, 4.2, (tx, -1.1, tz), m_tree_trunk, verts=10)
    for j, (ox, oy, oz, rad) in enumerate([(0, 1.7, 0, 1.85), (-0.9, 1.2, 0.7, 1.35), (0.8, 1.4, -0.6, 1.45), (0.2, 2.6, 0.2, 1.25)]):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rad, location=(tx + ox, -(tz + oz), oy))
        crown = bpy.context.active_object
        crown.name = f"TreeCrown_{idx}_{j}"
        crown.data.materials.append(m_tree_leaf)

# =========================================================
# 5. RIGHT WALL WITH OPEN WOOD-FRAMED DOORWAYS + RED-BRICK CORRIDOR
# =========================================================
add_box("RightWallFront", (0.24, 3.65, 0.90), (5.32, 1.825, -4.85), m_wall)
add_box("RightWallMid", (0.24, 3.65, 6.30), (5.32, 1.825, 0.35), m_wall)
add_box("RightWallBack", (0.24, 3.65, 0.95), (5.32, 1.825, 5.45), m_wall)

for dz, tag in [(-3.6, "FrontDoor"), (4.25, "BackDoor")]:
    # Wall above door + glass transom
    add_box(f"{tag}Header", (0.24, 0.72, 1.62), (5.32, 3.29, dz), m_wall)
    add_box(f"{tag}TransomGlass", (0.04, 0.50, 1.50), (5.32, 2.68, dz), m_glass)
    # Recessed oak door frame (matching real photo!)
    add_box(f"{tag}TopJamb", (0.30, 0.10, 1.68), (5.32, 2.94, dz), m_oak, bevel=0.008)
    add_box(f"{tag}MidJamb", (0.30, 0.08, 1.64), (5.32, 2.40, dz), m_oak, bevel=0.008)
    add_box(f"{tag}SideL", (0.30, 2.94, 0.10), (5.32, 1.47, dz - 0.80), m_oak, bevel=0.008)
    add_box(f"{tag}SideR", (0.30, 2.94, 0.10), (5.32, 1.47, dz + 0.80), m_oak, bevel=0.008)

# Electronic Classboard outside front door
add_box("ClassboardFrame", (0.07, 0.74, 0.50), (5.48, 1.58, -2.25), m_metal_dark, bevel=0.012)
add_plane_uv("ClassboardScreen", 0.42, 0.64, (5.52, 1.58, -2.25), m_classboard_mat, facing="+X")

# Walkable Nigang Red-Brick Corridor (x: 5.4..8.6)
add_box("CorridorParapet", (0.32, 1.15, 12.2), (8.65, 0.575, 0.3), m_red_brick)
add_box("CorridorCoping", (0.38, 0.07, 12.2), (8.65, 1.18, 0.3), m_wall_trim, bevel=0.01)
add_box("CorridorRail", (0.08, 0.06, 12.2), (8.65, 1.38, 0.3), m_metal_light)
for pz in (-4.8, -1.4, 2.0, 5.4):
    add_box(f"CorridorPillar_{pz}", (0.56, 3.85, 0.56), (8.62, 1.925, pz), m_red_brick, bevel=0.015)
add_box("CorridorCeiling", (3.8, 0.20, 12.4), (7.10, 3.72, 0.3), m_walnut_slat)
add_box("CorridorEndFront", (3.6, 3.75, 0.24), (7.0, 1.875, -5.42), m_red_brick)
add_box("CorridorEndBack", (3.6, 3.75, 0.24), (7.0, 1.875, 6.02), m_red_brick)

# =========================================================
# 6. TEACHER'S MULTIMEDIA PODIUM (x = 1.9, z = -3.65)
# =========================================================
px, pz = 1.9, -3.65
add_box("PodiumBody", (1.12, 0.94, 0.62), (px, 0.53, pz), m_oak, bevel=0.012)
add_box("PodiumFrontPanel", (0.96, 0.72, 0.04), (px, 0.53, pz + 0.31), m_walnut_dark, bevel=0.008)
add_box("PodiumTop", (1.24, 0.06, 0.74), (px, 1.03, pz), m_walnut_dark, bevel=0.012)
# Slanted multimedia monitor bezel on left of podium (flush on podium top)
add_box("PodiumMonitor", (0.36, 0.04, 0.24), (px - 0.30, 1.07, pz - 0.05), m_metal_dark, rot_three=(0, 0, 0), bevel=0.006)
# Red 《伟伟道来》 textbook & eraser on podium
add_box("PodiumBookCover", (0.24, 0.04, 0.31), (px + 0.24, 1.08, pz + 0.04), book_mats[0], rot_three=(0, 0.16, 0), bevel=0.004)
add_box("PodiumEraser", (0.16, 0.045, 0.06), (px + 0.28, 1.08, pz - 0.20), m_chair_dark, bevel=0.005)

# =========================================================
# 7. DETAILED STUDENT DESKS & ERGONOMIC CHAIRS (4 cols x 3 rows)
# =========================================================
col_xs = [-3.4, -1.2, 1.2, 3.4]
row_zs = [-1.45, 0.75, 2.95]

seed = 0
for rz in row_zs:
    for cx in col_xs:
        seed += 1
        # Beveled light-grey tabletop
        add_box(f"DeskTop_{seed}", (1.22, 0.045, 0.58), (cx, 0.74, rz), m_desk_top, bevel=0.008)
        # Under-desk book cubby
        add_box(f"DeskCubbyBot_{seed}", (1.08, 0.025, 0.44), (cx, 0.55, rz), m_metal_light)
        add_box(f"DeskCubbyBack_{seed}", (1.08, 0.18, 0.025), (cx, 0.64, rz - 0.22), m_metal_light)
        # Twin C-frame steel legs + bottom runners
        for side in (-0.54, 0.54):
            add_box(f"DeskLeg_{seed}_{side}", (0.042, 0.72, 0.045), (cx + side, 0.36, rz - 0.04), m_metal_dark, bevel=0.005)
            add_box(f"DeskFoot_{seed}_{side}", (0.048, 0.036, 0.52), (cx + side, 0.018, rz), m_metal_dark, bevel=0.005)

        # Stacked books with white pages + colored covers
        stack_n = 2 + (seed % 3)
        side_off = -0.36 if (seed % 2 == 0) else 0.36
        for b in range(stack_n):
            by_h = 0.775 + b * 0.038
            rot_y = (b - 1) * 0.09
            add_box(f"Book_{seed}_{b}", (0.21, 0.032, 0.28), (cx + side_off, by_h, rz - 0.04), book_mats[(seed + b) % 4], rot_three=(0, rot_y, 0), bevel=0.003)
            add_box(f"BookPg_{seed}_{b}", (0.195, 0.024, 0.268), (cx + side_off, by_h, rz - 0.036), book_mats[4], rot_three=(0, rot_y, 0))

        # Water / Genki Forest bottle on desk
        if seed % 2 == 1:
            bx_off = -side_off
            add_cyl(f"Bottle_{seed}", 0.034, 0.18, (cx + bx_off, 0.85, rz + 0.14), bottle_mats[seed % 3], verts=12)
            add_cyl(f"BottleCap_{seed}", 0.018, 0.025, (cx + bx_off, 0.955, rz + 0.14), m_chalk_white, verts=10)

        # Ergonomic student chair
        add_box(f"ChairSeat_{seed}", (0.44, 0.035, 0.41), (cx, 0.44, rz + 0.52), m_chair_dark, bevel=0.01)
        add_box(f"ChairBack_{seed}", (0.44, 0.32, 0.035), (cx, 0.70, rz + 0.72), m_chair_dark, rot_three=(-0.08, 0, 0), bevel=0.01)
        for lx in (-0.19, 0.19):
            add_box(f"ChairPost_{seed}_{lx}", (0.028, 0.56, 0.028), (cx + lx, 0.42, rz + 0.70), m_metal_dark)
            add_box(f"ChairLegF_{seed}_{lx}", (0.028, 0.44, 0.028), (cx + lx, 0.22, rz + 0.34), m_metal_dark)
            add_box(f"ChairLegB_{seed}_{lx}", (0.028, 0.44, 0.028), (cx + lx, 0.22, rz + 0.70), m_metal_dark)

# =========================================================
# 8. EXPORT GLB FOR THREE.JS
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
print(f"Exported classroom GLB: {glb_path}")

# =========================================================
# 9. RENDER QUICK BLENDER PREVIEW FOR VISUAL INSPECTION
# =========================================================
cam_data = bpy.data.cameras.new("PreviewCam")
cam_data.lens = 24
cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
scene.collection.objects.link(cam_obj)
# Place camera in back-left of classroom looking toward blackboard & right doorway
cam_obj.location = (-2.6, -4.2, 2.75)
direction = Vector((0.4, 5.2, 1.85)) - cam_obj.location
cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam_obj

# Soft preview lighting
sun_data = bpy.data.lights.new("Sun", type='SUN')
sun_data.energy = 2.6
sun_obj = bpy.data.objects.new("Sun", sun_data)
sun_obj.rotation_euler = Euler((0.7, 0.6, -0.8), 'XYZ')
scene.collection.objects.link(sun_obj)

area_data = bpy.data.lights.new("Fill", type='AREA')
area_data.energy = 260
area_data.size = 4.5
area_obj = bpy.data.objects.new("Fill", area_data)
area_obj.location = (0.0, 0.0, 3.7)
scene.collection.objects.link(area_obj)

world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (0.65, 0.80, 0.95, 1.0)
bg.inputs["Strength"].default_value = 0.85

scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 960
scene.render.resolution_y = 540
scene.render.filepath = PREVIEW_PATH
bpy.ops.render.render(write_still=True)
print(f"Rendered classroom preview: {PREVIEW_PATH}")
