import bpy
import bmesh
import math
import os
from mathutils import Vector, Euler

REPO_DIR = "/home/xingmangzxy/.gemini/antigravity/scratch/BobbyAI-digital-pet-repo"
OUT_DIR = os.path.join(REPO_DIR, "assets/models")
BOOKS_DIR = os.path.join(REPO_DIR, "assets/books")
LIGHTMAP_PATH = os.path.join(OUT_DIR, "szms_lightmap.png")
COURTYARD_LM_PATH = os.path.join(OUT_DIR, "szms_courtyard_lm.png")
os.makedirs(OUT_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# =========================================================
# 1. MATERIALS PALETTE (Shenzhen Middle School "Little Stanford")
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
m_desk_top = make_mat("DeskTopWood", (0.72, 0.57, 0.39), roughness=0.44)
m_chair_dark = make_mat("ChairCharcoal", (0.14, 0.17, 0.22), roughness=0.52)
m_bag_navy = make_mat("BagNavy", (0.12, 0.20, 0.38), roughness=0.82)
m_bag_crimson = make_mat("BagCrimson", (0.56, 0.14, 0.16), roughness=0.82)
m_bag_olive = make_mat("BagOlive", (0.20, 0.34, 0.22), roughness=0.82)
m_bag_mustard = make_mat("BagMustard", (0.68, 0.48, 0.14), roughness=0.82)
bag_mats = [m_bag_navy, m_bag_crimson, m_bag_olive, m_bag_mustard]
m_screen_glow = make_mat("PodiumScreenGlow", (0.18, 0.42, 0.72), roughness=0.18, emission=(0.25, 0.55, 0.90), emission_strength=0.9)
m_green_board = make_mat("DynamicChalkboardMat", (0.06, 0.16, 0.11), roughness=0.85)
m_proj_board = make_mat("DynamicProjBoardMat", (0.88, 0.89, 0.88), roughness=0.32)
m_flag_mat = make_mat("NationalFlagMat", (0.78, 0.07, 0.05), roughness=0.76)
m_clock_face_mat = make_mat("ClockFaceMat", (0.94, 0.94, 0.94), roughness=0.28)
m_classboard_mat = make_mat("ClassboardScreenMat", (0.05, 0.12, 0.24), roughness=0.25)
m_led_housing = make_mat("LedHousing", (0.86, 0.87, 0.89), roughness=0.36)
m_led_glow = make_mat("LedDiffuser", (1.0, 0.98, 0.93), roughness=0.18, emission=(1.0, 0.96, 0.88), emission_strength=2.2)
m_glass = make_mat("WindowGlass", (0.76, 0.87, 0.96), roughness=0.05, metallic=0.08, alpha=0.20)
m_red_brick = make_mat("NigangRedBrick", (0.58, 0.30, 0.19), roughness=0.84)
m_limestone = make_mat("SZMSLimestone", (0.84, 0.81, 0.75), roughness=0.72)
m_banner_red = make_mat("SZMSBannerRed", (0.68, 0.09, 0.08), roughness=0.68)
m_gate_clock = make_mat("GateClockMat", (0.78, 0.90, 1.0), roughness=0.18, emission=(0.65, 0.85, 1.0), emission_strength=1.2)
m_gate_motto = make_mat("GateMottoMat", (0.88, 0.86, 0.80), roughness=0.55)
m_stone_light = make_mat("CampusStone", (0.70, 0.68, 0.64), roughness=0.74)
m_paving = make_mat("CourtyardPaving", (0.48, 0.46, 0.43), roughness=0.72)
m_lawn = make_mat("CampusLawn", (0.10, 0.28, 0.08), roughness=0.90)
m_water = make_mat("CampusWater", (0.08, 0.28, 0.36), roughness=0.06, metallic=0.18, alpha=0.86)
m_roof_tile = make_mat("LingnanRoofTile", (0.14, 0.16, 0.19), roughness=0.80)
m_tree_trunk = make_mat("TreeTrunk", (0.18, 0.12, 0.07), roughness=0.92)
m_tree_leaf = make_mat("TreeLeaf", (0.08, 0.24, 0.08), roughness=0.82)
m_tree_leaf_hi = make_mat("TreeLeafHi", (0.14, 0.34, 0.11), roughness=0.78)
m_phoenix_leaf = make_mat("PhoenixBlossom", (0.62, 0.11, 0.05), roughness=0.74)  # 深圳深红凤凰花!
m_phoenix_hi = make_mat("PhoenixBlossomHi", (0.82, 0.22, 0.07), roughness=0.72)
m_curtain_glass = make_mat("ArchCurtainGlass", (0.06, 0.11, 0.17), roughness=0.12, metallic=0.35)
m_ac_white = make_mat("ProjectorWhite", (0.84, 0.86, 0.88), roughness=0.34)
m_poster_mat = make_mat("CampusPosterMat", (0.86, 0.84, 0.80), roughness=0.60)
m_sign_lib = make_mat("SignLibraryMat", (0.12, 0.16, 0.22), roughness=0.35)
m_sign_monument = make_mat("SignMonumentMat", (0.55, 0.11, 0.08), roughness=0.45)
m_sign_canteen = make_mat("SignCanteenMat", (0.14, 0.28, 0.22), roughness=0.40)
m_back_culture = make_mat("BackCultureBoardMat", (0.14, 0.24, 0.18), roughness=0.72)
m_escape_sign = make_mat("EscapeCorridorSignMat", (0.10, 0.32, 0.22), roughness=0.35, emission=(0.15, 0.55, 0.35), emission_strength=0.6)
m_lantern_red = make_mat("FestivalLanternRed", (0.86, 0.14, 0.10), roughness=0.35, emission=(0.95, 0.28, 0.12), emission_strength=1.4)
m_gold_trim = make_mat("GoldBrass", (0.82, 0.64, 0.22), roughness=0.28, metallic=0.82)
m_terracotta = make_mat("TerracottaPot", (0.64, 0.30, 0.18), roughness=0.82)
m_bamboo = make_mat("BambooGreen", (0.24, 0.48, 0.18), roughness=0.58)
m_lotus_pink = make_mat("LotusPink", (0.96, 0.52, 0.66), roughness=0.55)
m_lamp_glow = make_mat("CampusLampGlow", (1.0, 0.92, 0.74), roughness=0.2, emission=(1.0, 0.88, 0.65), emission_strength=1.5)
m_chalk_white = make_mat("ChalkWhite", (0.96, 0.96, 0.93), roughness=0.90)
m_blind_beige = make_mat("WindowBlindBeige", (0.78, 0.74, 0.66), roughness=0.78)
m_rubber_black = make_mat("RubberBlack", (0.05, 0.05, 0.06), roughness=0.85)
m_pages = make_mat("BookPages", (0.93, 0.91, 0.86), roughness=0.86)
m_bench_wood = make_mat("BenchTeak", (0.44, 0.26, 0.13), roughness=0.62)

# Load REAL 《伟伟道来》 book covers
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
    bsdf.inputs["Roughness"].default_value = 0.52
    real_book_mats.append(bmat)

bottle_mats = [
    make_mat("BottlePink", (0.94, 0.50, 0.58), roughness=0.12, alpha=0.72),
    make_mat("BottleBlue", (0.42, 0.72, 0.96), roughness=0.12, alpha=0.72),
    make_mat("BottleGreen", (0.38, 0.82, 0.54), roughness=0.12, alpha=0.72),
]

# =========================================================
# 2. GEOMETRY HELPERS (Three.js Y-up -> Blender Z-up)
# =========================================================
shell_objects = []
courtyard_shell_objects = []

def add_box(name, size, loc_three, mat, rot_three=(0, 0, 0), bevel=0.0, is_shell=False, is_courtyard_shell=False):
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
    if is_courtyard_shell:
        courtyard_shell_objects.append(obj)
    return obj

def add_cyl(name, r, h, loc_three, mat, rot_three=(0, 0, 0), verts=16):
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
    elif facing == "-Z":
        verts = [(hw, 0, -hh), (-hw, 0, -hh), (-hw, 0, hh), (hw, 0, hh)]
    elif facing == "+X":
        verts = [(0, hw, -hh), (0, -hw, -hh), (0, -hw, hh), (0, hw, hh)]
    elif facing == "-X":
        verts = [(0, -hw, -hh), (0, hw, -hh), (0, hw, hh), (0, -hw, hh)]
    elif facing == "+Y":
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

def add_sloped_plank(name, x0, z0, x1, z1, thick, y_start, y_end, mat):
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
    return obj

def add_real_book(name, loc_three, rot_y, cover_mat):
    tx, ty_h, tz = loc_three
    add_box(name + "_pg", (0.20, 0.026, 0.27), (tx, ty_h, tz), m_pages, rot_three=(0, rot_y, 0))
    add_box(name + "_sp", (0.21, 0.030, 0.278), (tx - 0.004, ty_h - 0.001, tz), cover_mat, rot_three=(0, rot_y, 0), bevel=0.002)
    cov = add_plane_uv(name + "_cov", 0.208, 0.276, (tx, ty_h + 0.016, tz), cover_mat, facing="+Y")
    cov.rotation_euler = Euler((0, 0, rot_y), 'XYZ')

def add_campus_tree(tag, tx, tz, base_y=0.0, scale=1.0, blossom=False):
    """Build an airy, graceful Shenzhen Middle School Phoenix/Delonix umbrella tree (faithful to real photos!)."""
    add_cyl(f"TreeTrunk_{tag}", 0.15 * scale, 2.8 * scale, (tx, base_y + 1.4 * scale, tz), m_tree_trunk, verts=12)
    for bi, (dx, dz, ang_x, ang_z) in enumerate([(-0.55, 0.40, 0.50, 0.45), (0.58, -0.35, -0.45, -0.48), (0.08, 0.55, 0.52, -0.18), (-0.35, -0.52, -0.48, 0.35)]):
        add_cyl(
            f"TreeBranch_{tag}_{bi}",
            0.072 * scale,
            1.65 * scale,
            (tx + dx * scale, base_y + 2.65 * scale, tz + dz * scale),
            m_tree_trunk,
            rot_three=(ang_x, 0, ang_z),
            verts=8,
        )
    leaf_dark = m_phoenix_leaf if blossom else m_tree_leaf
    leaf_hi = m_phoenix_hi if blossom else m_tree_leaf_hi
    # Natural wide umbrella canopy made of soft, rounded, non-spiky foliage puffs!
    clusters = [
        ( 0.00, 3.65,  0.00, 1.38, leaf_dark),
        (-1.25, 3.30,  0.55, 1.08, leaf_hi),
        ( 1.25, 3.35, -0.55, 1.12, leaf_dark),
        (-0.65, 3.40, -1.10, 1.02, leaf_hi),
        ( 0.72, 3.40,  1.05, 1.05, leaf_hi),
        ( 0.00, 4.25,  0.10, 1.10, leaf_hi),
        (-0.95, 3.85, -0.30, 0.96, leaf_dark),
        ( 0.98, 3.85,  0.35, 0.94, leaf_hi),
        ( 0.15, 3.15,  0.10, 1.02, leaf_dark),
    ]
    for j, (ox, oy, oz, rad, mat) in enumerate(clusters):
        bpy.ops.mesh.primitive_ico_sphere_add(
            subdivisions=3,
            radius=rad * scale,
            location=(tx + ox * scale, -(tz + oz * scale), base_y + oy * scale),
        )
        crown = bpy.context.active_object
        crown.name = f"TreeCrown_{tag}_{j}"
        # Gentle organic umbrella dome (NO harsh spiky vertex stretching!)
        crown.scale = (1.18, 1.14, 0.56)
        bpy.ops.object.transform_apply(scale=True)
        for v in crown.data.vertices:
            n = math.sin(v.co.x * 3.1 + j) * math.cos(v.co.y * 3.3 - j)
            v.co *= (1.0 + 0.05 * n)
        for p in crown.data.polygons:
            p.use_smooth = True
        crown.data.materials.append(mat)

def add_campus_bench(tag, tx, tz, rot_y=0.0, base_y=0.0):
    add_box(f"BenchSeat_{tag}", (1.55, 0.06, 0.44), (tx, base_y + 0.45, tz), m_bench_wood, rot_three=(0, rot_y, 0), bevel=0.008)
    for off in (-0.58, 0.58):
        ox = off * math.cos(rot_y)
        oz = -off * math.sin(rot_y)
        add_box(f"BenchLeg_{tag}_{off}", (0.08, 0.44, 0.40), (tx + ox, base_y + 0.22, tz + oz), m_metal_dark, rot_three=(0, rot_y, 0))

def add_campus_lamp(tag, tx, tz, base_y=0.0):
    add_cyl(f"LampPole_{tag}", 0.055, 3.6, (tx, base_y + 1.8, tz), m_metal_dark, verts=10)
    add_box(f"LampBase_{tag}", (0.28, 0.14, 0.28), (tx, base_y + 0.07, tz), m_stone_light)
    add_box(f"LampHead_{tag}", (0.32, 0.10, 0.32), (tx, base_y + 3.65, tz), m_metal_dark, bevel=0.01)
    add_box(f"CampusLampGlow_{tag}", (0.24, 0.18, 0.24), (tx, base_y + 3.52, tz), m_lamp_glow)

# =========================================================
# 3. ZONE 1: CORE CLASSROOM SHELL (Joined & 2K Cycles GI-Baked!)
# =========================================================
add_box("ClassroomFloor", (10.6, 0.16, 11.4), (0.0, -0.08, 0.3), m_floor, is_shell=True)
add_box("FrontPlatform", (10.3, 0.06, 1.9), (0.0, 0.03, -4.25), m_wall_trim, bevel=0.008, is_shell=True)
add_box("FrontBaseboard", (10.4, 0.12, 0.04), (0.0, 0.12, -5.18), m_wall_trim, is_shell=True)
add_box("BackBaseboard", (10.4, 0.12, 0.04), (0.0, 0.06, 5.78), m_wall_trim, is_shell=True)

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

# Red-brick exterior cladding on outside of classroom building (visible from courtyard!)
add_box("ClassroomExtEastMid", (0.08, 3.65, 6.26), (5.46, 1.825, 0.35), m_red_brick)
add_box("ClassroomExtEastFront", (0.08, 3.65, 0.90), (5.46, 1.825, -4.85), m_red_brick)
add_box("ClassroomExtEastBack", (0.08, 3.65, 0.95), (5.46, 1.825, 5.45), m_red_brick)
add_box("ClassroomExtUpper", (10.9, 2.2, 11.6), (0.0, 6.45, 0.3), m_red_brick)
# Lingnan grey-tile pitched roof crowning our classroom building (visible in drone view!)
add_sloped_plank("ClassroomOuterRoofL", -5.9, 5.55, 0.0, 7.85, 0.22, -5.8, 6.4, m_roof_tile)
add_sloped_plank("ClassroomOuterRoofR", 0.0, 7.85, 5.9, 5.55, 0.22, -5.8, 6.4, m_roof_tile)

# =========================================================
# 4. CLASSROOM WALNUT CEILING, LED LIGHTS, BLACKBOARD & FURNITURE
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
add_cyl("CeilingSmokeDetector", 0.065, 0.035, (0.0, 4.99, -2.5), m_ac_white, verts=14)

# Animated 4-Blade Classroom Ceiling Fan (spins live in Three.js & drives 3D Chalk Toss wind!)
add_cyl("CeilingFanRod", 0.022, 0.86, (0.0, 4.58, 0.3), m_metal_dark, verts=10)
fan_pivot = bpy.data.objects.new("CeilingFanPivot", None)
fan_pivot.location = (0.0, -0.3, 4.14)
scene.collection.objects.link(fan_pivot)
fan_hub = add_cyl("CeilingFanHub", 0.15, 0.10, (0.0, 4.14, 0.3), m_ac_white, verts=18)
fan_hub.parent = fan_pivot
fan_hub.location = (0.0, 0.0, 0.0)
for fi in range(4):
    ang = fi * (math.pi / 2.0)
    bx_off = math.cos(ang) * 0.56
    by_off = math.sin(ang) * 0.56
    blade = add_box(f"CeilingFanBlade_{fi}", (0.86, 0.018, 0.15), (0.0, 4.14, 0.3), m_ac_white, bevel=0.005)
    blade.parent = fan_pivot
    blade.location = (bx_off, by_off, -0.01)
    blade.rotation_euler = Euler((0.08, 0.0, ang), 'XYZ')

# Front Blackboard Gallery Track Spotlights (illuminates 3D Quiz & Card-Flip Stage!)
add_box("BoardTrackRail", (7.4, 0.04, 0.05), (-0.15, 3.68, -3.95), m_metal_dark)
for sx in (-3.2, -1.2, 0.9, 2.9):
    add_cyl(f"BoardSpot_{sx}", 0.045, 0.16, (sx, 3.58, -3.98), m_metal_dark, rot_three=(0.55, 0, 0), verts=12)
    add_cyl(f"BoardSpotGlow_{sx}", 0.036, 0.02, (sx, 3.53, -4.04), m_led_glow, rot_three=(0.55, 0, 0), verts=12)

for rz in (-4.7, -1.6, 1.5, 4.7):
    add_sloped_plank(f"RafterL_{rz}", -5.25, 3.44, -0.22, 5.10, 0.18, rz - 0.10, rz + 0.10, m_walnut_dark)
    add_sloped_plank(f"RafterR_{rz}", 0.22, 5.10, 5.25, 3.44, 0.18, rz - 0.10, rz + 0.10, m_walnut_dark)

def roof_underside_y(x):
    return 5.30 - abs(x) * (1.74 / 5.35)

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
    top_y = roof_underside_y(lx)
    rod_h = max(0.18, top_y - (ly + 0.04))
    rod_mid = (ly + 0.04) + rod_h * 0.5
    for dz in (-0.62, 0.62):
        add_cyl(f"LedRod_{idx}_{dz}", 0.009, rod_h, (lx, rod_mid, lz + dz), m_metal_dark, verts=8)
        add_cyl(f"LedCanopy_{idx}_{dz}", 0.036, 0.028, (lx, top_y - 0.01, lz + dz), m_ac_white, verts=10)

# Front Blackboard Wall
add_box("BoardFrameTop", (7.96, 0.09, 0.14), (-0.15, 2.81, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameBot", (7.96, 0.09, 0.14), (-0.15, 1.03, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameLeft", (0.09, 1.86, 0.14), (-4.09, 1.92, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameRight", (0.09, 1.86, 0.14), (3.79, 1.92, -5.14), m_bronze, bevel=0.01)
add_box("BoardFrameMid", (0.07, 1.74, 0.12), (-0.18, 1.92, -5.13), m_bronze, bevel=0.008)
add_box("ChalkTray", (7.96, 0.035, 0.18), (-0.15, 0.99, -5.06), m_bronze, bevel=0.006)
for cx in (0.4, 0.56, 1.9, 2.1):
    add_cyl(f"TrayChalk_{cx}", 0.012, 0.08, (cx, 1.02, -5.02), m_chalk_white, rot_three=(0, 0, math.pi / 2), verts=8)

add_box("ProjBoardBack", (3.80, 1.70, 0.06), (-2.12, 1.92, -5.15), m_metal_light)
add_plane_uv("DynamicProjBoard", 3.52, 1.58, (-2.12, 1.92, -5.11), m_proj_board, facing="+Z")
add_box("ProjSpeakerL", (0.11, 1.56, 0.03), (-3.96, 1.92, -5.11), m_metal_dark)
add_box("ProjSpeakerR", (0.11, 1.56, 0.03), (-0.29, 1.92, -5.11), m_metal_dark)
add_box("ProjWallPlate", (0.28, 0.28, 0.04), (-2.12, 3.16, -5.18), m_ac_white, bevel=0.008)
add_box("ProjArm", (0.12, 0.10, 0.56), (-2.12, 3.14, -4.90), m_ac_white, bevel=0.01)
add_box("ProjBody", (0.58, 0.15, 0.42), (-2.12, 3.04, -4.64), m_ac_white, bevel=0.025)
add_box("ProjLensRecess", (0.24, 0.06, 0.10), (-2.12, 2.98, -4.82), m_metal_dark)
add_cyl("ProjConduit", 0.016, 0.42, (-3.15, 3.04, -5.17), m_ac_white, verts=10)
for ox in (-3.15, 1.85):
    add_box(f"WallOutlet_{ox}", (0.14, 0.09, 0.02), (ox, 3.25, -5.19), m_ac_white, bevel=0.004)

add_box("GreenBoardBack", (3.88, 1.70, 0.05), (1.80, 1.92, -5.15), m_green_board)
add_plane_uv("DynamicChalkboard", 3.82, 1.64, (1.80, 1.92, -5.11), m_green_board, facing="+Z")
add_plane_uv("NationalFlag", 1.18, 0.78, (-0.52, 3.30, -5.17), m_flag_mat, facing="+Z")
add_cyl("ClockCase", 0.32, 0.07, (0.72, 3.30, -5.16), m_metal_light, rot_three=(math.pi / 2, 0, 0), verts=32)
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

add_box("WallACBox", (0.70, 0.32, 0.11), (4.42, 2.24, -5.14), m_ac_white, bevel=0.012)
add_box("WallACStripe", (0.62, 0.07, 0.02), (4.42, 2.28, -5.08), m_metal_dark)
# Classroom PA Speakers flanking front wall
for spx in (-4.62, 4.42):
    add_box(f"WallSpeaker_{spx}", (0.24, 0.34, 0.18), (spx, 3.12, -5.10), m_chair_dark, bevel=0.014)
add_plane_uv("WallPoster", 0.68, 0.96, (4.42, 1.48, -5.185), m_poster_mat, facing="+Z")
# Back Wall Shenzhen Middle School Class Culture Wall + Wooden Storage Cabinet
add_box("BackBulletinFrame", (5.8, 1.52, 0.06), (0.0, 2.02, 5.76), m_bronze, bevel=0.01)
add_plane_uv("BackCultureBoard", 5.62, 1.36, (0.0, 2.02, 5.71), m_back_culture, facing="-Z")
add_box("BackCabinetBody", (3.8, 0.96, 0.46), (-0.8, 0.48, 5.52), m_oak, bevel=0.012)
add_box("BackCabinetTop", (3.9, 0.04, 0.50), (-0.8, 0.98, 5.52), m_walnut_dark, bevel=0.008)
for cdx in (-2.2, -1.25, -0.35, 0.6):
    add_box(f"BackCabinetDoor_{cdx}", (0.86, 0.84, 0.025), (cdx, 0.48, 5.28), m_oak, bevel=0.006)

# Left Windows + Blinds + Potted Window Sill Plants!
add_box("LeftWindowGlass", (0.03, 2.30, 11.0), (-5.24, 2.08, 0.3), m_glass)
for wz in (-4.6, -2.65, -0.7, 1.25, 3.2, 5.15):
    add_box(f"WinMullion_{wz}", (0.14, 2.34, 0.09), (-5.24, 2.08, wz), m_metal_dark, bevel=0.008)
add_box("WinTransomTop", (0.12, 0.08, 11.1), (-5.24, 2.68, 0.3), m_metal_dark)
add_box("WinTransomMid", (0.10, 0.06, 11.1), (-5.24, 1.62, 0.3), m_metal_dark)
for b_idx, bz in enumerate((-3.62, -1.68, 0.28, 2.22, 4.18)):
    add_cyl(f"WindowBlind_{b_idx}", 0.042, 1.82, (-5.12, 3.12, bz), m_blind_beige, rot_three=(math.pi / 2, 0, 0), verts=12)
for p_idx, pz_pot in enumerate((-3.1, -0.3, 2.1, 4.2)):
    add_cyl(f"SillPot_{p_idx}", 0.075, 0.13, (-5.16, 1.005, pz_pot), m_terracotta, verts=12)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.11, location=(-5.16, -pz_pot, 1.12))
    leaf = bpy.context.active_object
    leaf.name = f"SillPlant_{p_idx}"
    leaf.scale = (1.0, 1.0, 0.78)
    leaf.data.materials.append(m_tree_leaf_hi)

# Right Oak Doorways + Open Door Leaf + Electronic Classboard
for dz, tag in [(-3.6, "FrontDoor"), (4.25, "BackDoor")]:
    add_box(f"{tag}TransomGlass", (0.04, 0.50, 1.50), (5.32, 2.68, dz), m_glass)
    add_box(f"{tag}TopJamb", (0.30, 0.10, 1.68), (5.32, 2.94, dz), m_oak, bevel=0.008)
    add_box(f"{tag}MidJamb", (0.30, 0.08, 1.64), (5.32, 2.40, dz), m_oak, bevel=0.008)
    add_box(f"{tag}SideL", (0.30, 2.94, 0.10), (5.32, 1.47, dz - 0.80), m_oak, bevel=0.008)
    add_box(f"{tag}SideR", (0.30, 2.94, 0.10), (5.32, 1.47, dz + 0.80), m_oak, bevel=0.008)

add_box("FrontDoorLeaf", (0.055, 2.36, 1.04), (5.84, 1.18, -2.68), m_oak, rot_three=(0, 1.38, 0), bevel=0.008)
add_box("FrontDoorHandle", (0.08, 0.03, 0.14), (6.24, 1.04, -2.59), m_metal_light)
for hy in (0.42, 1.95):
    add_cyl(f"FrontDoorHinge_{hy}", 0.016, 0.09, (5.42, hy, -2.79), m_metal_light, verts=10)

add_box("ClassboardFrame", (0.07, 0.74, 0.50), (5.52, 1.58, -2.15), m_metal_dark, bevel=0.012)
add_plane_uv("ClassboardScreen", 0.42, 0.64, (5.56, 1.58, -2.15), m_classboard_mat, facing="+X")

# Teacher's Podium (upgraded with angled PC monitor, keyboard, gooseneck mic, chalk box & 《伟伟道来》!)
px, pz = 1.9, -3.65
add_box("PodiumBody", (1.16, 0.94, 0.64), (px, 0.53, pz), m_oak, bevel=0.014)
add_box("PodiumFrontPanel", (0.98, 0.72, 0.045), (px, 0.53, pz + 0.32), m_walnut_dark, bevel=0.01)
add_box("PodiumTrimGold", (1.02, 0.03, 0.02), (px, 0.90, pz + 0.33), m_bronze)
add_box("PodiumTop", (1.28, 0.065, 0.76), (px, 1.03, pz), m_walnut_dark, bevel=0.014)
# Angled desktop monitor + glowing screen + keyboard + gooseneck mic
add_box("PodiumMonStand", (0.14, 0.16, 0.08), (px - 0.32, 1.13, pz - 0.10), m_metal_dark)
add_box("PodiumMonitor", (0.44, 0.28, 0.032), (px - 0.32, 1.24, pz - 0.08), m_metal_dark, rot_three=(-0.22, 0.18, 0), bevel=0.008)
add_box("PodiumMonitorScreen", (0.40, 0.24, 0.012), (px - 0.32, 1.24, pz - 0.064), m_screen_glow, rot_three=(-0.22, 0.18, 0))
add_box("PodiumKeyboard", (0.34, 0.018, 0.12), (px - 0.28, 1.072, pz + 0.12), m_chair_dark, bevel=0.004)
add_cyl("PodiumMicBase", 0.045, 0.02, (px + 0.06, 1.07, pz - 0.16), m_metal_dark, verts=12)
add_cyl("PodiumMicStem", 0.008, 0.28, (px + 0.06, 1.19, pz - 0.14), m_metal_dark, rot_three=(0.25, 0, 0), verts=8)
add_cyl("PodiumMicHead", 0.018, 0.045, (px + 0.06, 1.32, pz - 0.10), m_rubber_black, rot_three=(0.35, 0, 0), verts=10)
add_real_book("PodiumBook", (px + 0.32, 1.08, pz + 0.06), 0.16, real_book_mats[0])
add_box("PodiumEraser", (0.16, 0.045, 0.06), (px + 0.32, 1.08, pz - 0.20), m_chair_dark, bevel=0.005)

seed = 0
for rz in (-1.45, 0.75, 2.95):
    for cx in (-3.4, -1.2, 1.2, 3.4):
        seed += 1
        add_box(f"DeskTop_{seed}", (1.22, 0.045, 0.58), (cx, 0.74, rz), m_desk_top, bevel=0.009)
        add_box(f"DeskCubbyBot_{seed}", (1.10, 0.025, 0.44), (cx, 0.55, rz), m_metal_light)
        add_box(f"DeskCubbyBack_{seed}", (1.10, 0.19, 0.025), (cx, 0.645, rz - 0.21), m_metal_light)
        for side in (-0.54, 0.54):
            add_box(f"DeskLeg_{seed}_{side}", (0.042, 0.72, 0.045), (cx + side, 0.37, rz - 0.04), m_metal_dark, bevel=0.005)
            add_box(f"DeskTopRail_{seed}_{side}", (0.042, 0.032, 0.50), (cx + side, 0.708, rz), m_metal_dark, bevel=0.004)
            add_box(f"DeskCubbySide_{seed}_{side}", (0.024, 0.19, 0.44), (cx + side, 0.645, rz), m_metal_light)
            add_box(f"DeskFoot_{seed}_{side}", (0.048, 0.036, 0.52), (cx + side, 0.018, rz), m_metal_dark, bevel=0.005)
            add_box(f"DeskCapF_{seed}_{side}", (0.052, 0.024, 0.06), (cx + side, 0.012, rz + 0.24), m_rubber_black)
            add_box(f"DeskCapB_{seed}_{side}", (0.052, 0.024, 0.06), (cx + side, 0.012, rz - 0.24), m_rubber_black)
        add_box(f"DeskCrossBar_{seed}", (1.08, 0.032, 0.032), (cx, 0.24, rz - 0.04), m_metal_dark)

        # Packed textbook stack in under-desk cubby + cleanly centered on tabletop (zero overhang!)
        add_box(f"CubbyBooks_{seed}", (0.34, 0.11, 0.28), (cx - 0.22, 0.62, rz + 0.02), real_book_mats[seed % len(real_book_mats)], bevel=0.005)
        stack_n = 2 + (seed % 3)
        side_off = -0.27 if (seed % 2 == 0) else 0.27
        for b in range(stack_n):
            add_real_book(f"Book_{seed}_{b}", (cx + side_off, 0.778 + b * 0.035, rz - 0.03), (b - 1) * 0.07, real_book_mats[(seed + b) % len(real_book_mats)])
        # Pencil case squarely on desktop
        add_box(f"PencilCase_{seed}", (0.19, 0.042, 0.075), (cx - side_off * 0.55, 0.782, rz - 0.13), bag_mats[seed % len(bag_mats)], rot_three=(0, 0.14 if seed % 2 else -0.12, 0), bevel=0.012)
        if seed % 3 == 0:
            add_box(f"NotebookL_{seed}", (0.15, 0.008, 0.21), (cx - side_off * 0.35 - 0.08, 0.768, rz + 0.07), m_pages, rot_three=(0, 0.04, 0))
            add_box(f"NotebookR_{seed}", (0.15, 0.008, 0.21), (cx - side_off * 0.35 + 0.08, 0.768, rz + 0.075), m_pages, rot_three=(0, 0.04, 0))
        if seed % 2 == 1:
            bx_off = -side_off * 1.15
            add_cyl(f"Bottle_{seed}", 0.034, 0.18, (cx + bx_off, 0.85, rz + 0.12), bottle_mats[seed % 3], verts=12)
            add_cyl(f"BottleCap_{seed}", 0.018, 0.025, (cx + bx_off, 0.955, rz + 0.12), m_chalk_white, verts=10)

        add_box(f"ChairSeat_{seed}", (0.44, 0.035, 0.41), (cx, 0.44, rz + 0.52), m_chair_dark, bevel=0.01)
        add_box(f"ChairBack_{seed}", (0.44, 0.32, 0.035), (cx, 0.70, rz + 0.715), m_chair_dark, rot_three=(-0.05, 0, 0), bevel=0.01)
        # Hanging student backpack on alternating chairs (authentic Chinese high-school life!)
        if seed % 2 == 0:
            bm = bag_mats[(seed // 2) % len(bag_mats)]
            add_box(f"Backpack_{seed}", (0.32, 0.38, 0.14), (cx, 0.54, rz + 0.80), bm, rot_three=(0.06, 0, 0), bevel=0.035)
            add_box(f"BackpackPocket_{seed}", (0.24, 0.16, 0.05), (cx, 0.46, rz + 0.88), m_chair_dark, bevel=0.016)
        for lx in (-0.19, 0.19):
            add_box(f"ChairPost_{seed}_{lx}", (0.028, 0.36, 0.028), (cx + lx, 0.58, rz + 0.70), m_metal_dark)
            add_box(f"ChairLegF_{seed}_{lx}", (0.028, 0.44, 0.028), (cx + lx, 0.22, rz + 0.34), m_metal_dark)
            add_box(f"ChairLegB_{seed}_{lx}", (0.028, 0.44, 0.028), (cx + lx, 0.22, rz + 0.70), m_metal_dark)
            add_box(f"ChairSeatRail_{seed}_{lx}", (0.026, 0.026, 0.38), (cx + lx, 0.42, rz + 0.52), m_metal_dark)
            add_box(f"ChairLowRail_{seed}_{lx}", (0.022, 0.022, 0.36), (cx + lx, 0.16, rz + 0.52), m_metal_dark)
        add_box(f"ChairCrossF_{seed}", (0.38, 0.024, 0.024), (cx, 0.42, rz + 0.34), m_metal_dark)
        add_box(f"ChairCrossB_{seed}", (0.38, 0.024, 0.024), (cx, 0.16, rz + 0.70), m_metal_dark)

# =========================================================
# 5. ZONE 2: OPEN COVERED RED-BRICK CORRIDOR (立心楼风雨连廊 & 12:15 逃拖堂冲刺赛道!)
# =========================================================
add_box("CorridorFloor", (4.0, 0.16, 26.0), (7.3, -0.08, 0.5), m_paving, is_courtyard_shell=True)
add_box("CorridorCeiling", (4.1, 0.24, 24.5), (7.3, 3.74, 0.5), m_walnut_slat)
add_box("CorridorFascia", (0.24, 0.48, 24.6), (9.22, 3.82, 0.5), m_red_brick)
for pz in (-10.8, -6.4, -2.0, 2.4, 6.8, 11.2):
    add_box(f"CorridorPillar_{pz}", (0.62, 3.72, 0.62), (9.0, 1.86, pz), m_red_brick, bevel=0.015)
    add_box(f"CorridorPillarBase_{pz}", (0.72, 0.22, 0.72), (9.0, 0.11, pz), m_stone_light)
    add_box(f"CorridorPillarCap_{pz}", (0.72, 0.14, 0.72), (9.0, 3.56, pz), m_stone_light)
# Warm hanging corridor lanterns
for l_idx, lz in enumerate((-8.6, -4.2, 0.2, 4.6, 9.0)):
    add_cyl(f"CorridorLanternRod_{l_idx}", 0.012, 0.42, (7.3, 3.42, lz), m_metal_dark, verts=8)
    add_box(f"CampusLampGlow_Cor_{l_idx}", (0.26, 0.22, 0.26), (7.3, 3.12, lz), m_lamp_glow, bevel=0.02)
# Hanging "12:15 逃拖堂 → 泥岗食堂" directional corridor sign right outside Back Door!
add_box("EscapeSignFrame", (1.65, 0.48, 0.08), (7.3, 2.86, 4.25), m_metal_dark, bevel=0.01)
add_plane_uv("EscapeCorridorSign", 1.54, 0.38, (7.3, 2.86, 4.20), m_escape_sign, facing="-Z")
add_campus_bench("Corridor1", 6.2, 0.8, rot_y=math.pi / 2)

# =========================================================
# 6. ZONE 3: GRAND SHENZHEN MIDDLE SCHOOL "LITTLE STANFORD" COURTYARD & DEDICATED MINI-GAME ARENAS!
# =========================================================
add_box("GrandCourtyardFloor", (20.0, 0.16, 36.0), (17.5, -0.08, 0.5), m_paving, is_courtyard_shell=True)

# ARENA A: 🀄 庭院竹林麻将亭 (Dedicated Lingnan Timber Pavilion at x=11.4, z=0.0 for 期望值麻将!)
mx, mz = 11.4, 0.0
add_box("MahjongPavilionDeck", (3.6, 0.12, 3.6), (mx, 0.06, mz), m_stone_light, bevel=0.012, is_courtyard_shell=True)
for px_off in (-1.55, 1.55):
    for pz_off in (-1.55, 1.55):
        add_box(f"MjPavCol_{px_off}_{pz_off}", (0.14, 2.85, 0.14), (mx + px_off, 1.54, mz + pz_off), m_metal_dark, bevel=0.008)
        add_box(f"MjPavBase_{px_off}_{pz_off}", (0.24, 0.16, 0.24), (mx + px_off, 0.20, mz + pz_off), m_stone_light)
# Slatted walnut pergola roof & warm central pavilion lantern
add_box("MjPavBeamL", (0.16, 0.16, 3.6), (mx - 1.55, 2.98, mz), m_walnut_dark, bevel=0.01)
add_box("MjPavBeamR", (0.16, 0.16, 3.6), (mx + 1.55, 2.98, mz), m_walnut_dark, bevel=0.01)
for si in range(9):
    sz = mz - 1.6 + si * 0.40
    add_box(f"MjPavSlat_{si}", (3.6, 0.09, 0.12), (mx, 3.10, sz), m_walnut_slat, bevel=0.006)
add_cyl("MjPavLanternRod", 0.012, 0.45, (mx, 2.82, mz), m_metal_dark, verts=8)
add_cyl("CampusLampGlow_MjPav", 0.18, 0.28, (mx, 2.48, mz), m_lamp_glow, verts=16)
# Corner bamboo planter screens around the Mahjong Pavilion
for b_idx, (bx, bz) in enumerate([(mx - 1.65, mz - 1.2), (mx - 1.65, mz + 1.2)]):
    add_box(f"MjBambooBox_{b_idx}", (0.34, 0.36, 0.72), (bx, 0.28, bz), m_stone_light, bevel=0.01)
    for k in (-0.20, 0.0, 0.20):
        add_cyl(f"MjBambooStalk_{b_idx}_{k}", 0.022, 1.85 + (k * 0.4), (bx, 1.25, bz + k), m_bamboo, verts=8)

# ARENA B: 🧧 凤凰木庆典广场 (Raised Stepped Festival Plaza for 3D 红包雨!)
add_box("PlazaStep1", (5.8, 0.22, 7.2), (16.2, 0.11, 0.0), m_stone_light, bevel=0.01, is_courtyard_shell=True)
add_box("PlazaStep2", (4.8, 0.22, 6.2), (16.2, 0.33, 0.0), m_stone_light, bevel=0.01, is_courtyard_shell=True)
add_box("PlazaTopDeck", (3.8, 0.22, 5.2), (16.2, 0.55, 0.0), m_stone_light, bevel=0.01, is_courtyard_shell=True)
# Festive Red-Gold Lantern Poles framing Phoenix Plaza!
for l_idx, (lx, lz) in enumerate([(14.1, -2.5), (18.3, -2.5), (14.1, 2.5), (18.3, 2.5)]):
    add_cyl(f"FestPole_{l_idx}", 0.032, 2.8, (lx, 1.9, lz), m_bronze, verts=10)
    add_cyl(f"FestLantern_{l_idx}", 0.16, 0.24, (lx, 3.15, lz), m_lantern_red, verts=14)
    add_cyl(f"FestCapTop_{l_idx}", 0.12, 0.04, (lx, 3.28, lz), m_gold_trim, verts=12)
    add_cyl(f"FestCapBot_{l_idx}", 0.11, 0.04, (lx, 3.02, lz), m_gold_trim, verts=12)

# Shenzhen Middle School Landmark Monument Stele on the raised plaza!
add_box("MonumentBase", (2.4, 0.28, 0.72), (16.2, 0.80, -1.6), m_stone_light, bevel=0.012)
add_box("MonumentBody", (2.1, 1.35, 0.42), (16.2, 1.60, -1.6), m_red_brick, bevel=0.015)
add_plane_uv("MonumentSign", 1.92, 1.12, (16.2, 1.62, -1.38), m_sign_monument, facing="+Z")
add_plane_uv("MonumentSignBack", 1.92, 1.12, (16.2, 1.62, -1.82), m_sign_monument, facing="-Z")

# Bijiashan River Ecological Reflecting Pool, Teak-Rail Bridge & Floating Lotus Pads (z: +5.2..+8.4)
add_box("PoolCurbN", (12.0, 0.26, 0.28), (16.2, 0.13, 5.1), m_stone_light)
add_box("PoolCurbS", (12.0, 0.26, 0.28), (16.2, 0.13, 8.5), m_stone_light)
add_box("PoolCurbW", (0.28, 0.26, 3.6), (10.3, 0.13, 6.8), m_stone_light)
add_box("PoolCurbE", (0.28, 0.26, 3.6), (22.1, 0.13, 6.8), m_stone_light)
add_box("PoolWater", (11.6, 0.14, 3.2), (16.2, 0.08, 6.8), m_water)
for lp_idx, (lpx, lpz, r_pad) in enumerate([(12.2, 6.2, 0.34), (12.8, 7.3, 0.28), (13.6, 6.5, 0.30), (19.0, 6.3, 0.35), (19.8, 7.2, 0.26), (20.6, 6.6, 0.32)]):
    add_cyl(f"LotusPad_{lp_idx}", r_pad, 0.02, (lpx, 0.16, lpz), m_tree_leaf_hi, verts=14)
    if lp_idx % 2 == 0:
        add_cyl(f"LotusBloom_{lp_idx}", 0.09, 0.07, (lpx, 0.20, lpz), m_lotus_pink, verts=10)
# Walkable stone bridge over reflecting pool with teak handrails & balusters!
add_box("PoolBridgeDeck", (3.2, 0.22, 4.0), (16.2, 0.22, 6.8), m_stone_light, bevel=0.01)
for bx in (14.7, 17.7):
    add_box(f"BridgeTopRail_{bx}", (0.10, 0.07, 3.85), (bx, 0.96, 6.8), m_bench_wood, bevel=0.01)
    add_box(f"BridgeMidRail_{bx}", (0.06, 0.04, 3.85), (bx, 0.62, 6.8), m_metal_dark)
    for bpz in (5.0, 5.9, 6.8, 7.7, 8.6):
        add_box(f"BridgePost_{bx}_{bpz}", (0.07, 0.68, 0.07), (bx, 0.64, bpz), m_metal_dark)

# Sunken Green Lawn Planters (North courtyard, z: -10.0..-5.8)
for lx, tag in [(12.6, "N1"), (19.6, "N2")]:
    add_box(f"PlanterCurb_{tag}", (4.4, 0.34, 3.8), (lx, 0.17, -7.8), m_stone_light, bevel=0.01)
    add_box(f"PlanterLawn_{tag}", (4.0, 0.36, 3.4), (lx, 0.18, -7.8), m_lawn)

# Subtropical Shenzhen Phoenix Blossom & Banyan Trees!
add_campus_tree("PhoenixN1", 12.6, -7.8, base_y=0.35, scale=1.18, blossom=True)
add_campus_tree("BanyanN2", 19.6, -7.8, base_y=0.35, scale=1.28, blossom=False)
add_campus_tree("PhoenixS1", 12.0, 11.4, base_y=0.0, scale=1.15, blossom=True)
add_campus_tree("BanyanS2", 20.4, 11.4, base_y=0.0, scale=1.22, blossom=False)

# Courtyard Benches & Streetlights
add_campus_bench("CourtyardE", 20.4, 0.0, rot_y=-math.pi / 2)
add_campus_bench("CourtyardN", 16.2, -4.6, rot_y=0.0)
# SZMS Iconic Crimson Banner Lamp-Posts lining the Courtyard (faithful to real photos 2 & 3!)
for idx, (lx, lz) in enumerate([(11.2, -4.5), (21.2, -4.5), (11.2, 4.2), (21.2, 4.2), (11.2, 10.5), (21.2, 10.5)]):
    add_campus_lamp(f"CL_{idx}", lx, lz)
    for side_b in (-0.34, 0.34):
        add_box(f"BannerArm_{idx}_{side_b}", (0.34, 0.03, 0.03), (lx + side_b * 0.5, 2.65, lz), m_metal_dark)
        add_box(f"SZMSBanner_{idx}_{side_b}", (0.28, 0.72, 0.025), (lx + side_b, 2.28, lz), m_banner_red)

# --- EAST WING: 成德楼 (Authentic SZMS Stepped-Gable Red-Brick Facade + Limestone Stringcourses + Arched Colonnade!) ---
add_box("EastWingMain", (6.5, 13.8, 30.0), (26.8, 6.9, 0.5), m_red_brick)
# Crisp pale-limestone stringcourses & stepped-gable coping bands (Photos 1, 2, 7!)
for fy in (4.15, 8.35, 12.45):
    add_box(f"EastWingTrim_{fy}", (6.95, 0.28, 30.4), (26.7, fy, 0.5), m_limestone)
# 3 Iconic Stepped Collegiate Gables + Dark Slate Mansard Turret Roofs along East Wing!
for gz in (-8.5, 0.5, 9.5):
    add_box(f"EastGableStep1_{gz}", (1.2, 1.8, 6.4), (23.6, 14.2, gz), m_red_brick)
    add_box(f"EastGableCap1_{gz}", (1.35, 0.22, 6.6), (23.6, 15.15, gz), m_limestone)
    add_box(f"EastGableStep2_{gz}", (1.2, 1.3, 3.6), (23.6, 15.6, gz), m_red_brick)
    add_box(f"EastGableCap2_{gz}", (1.35, 0.22, 3.8), (23.6, 16.3, gz), m_limestone)
    # Dark slate mansard turret peeking behind stepped gable (Photo 1 & 7!)
    add_box(f"EastTurret_{gz}", (2.6, 1.6, 2.6), (25.2, 16.1, gz), m_roof_tile, bevel=0.25)

for pz in (-11.0, -6.5, -2.0, 2.5, 7.0, 11.5):
    add_box(f"EastCol_{pz}", (0.72, 4.2, 0.72), (23.2, 2.1, pz), m_red_brick)
    add_box(f"EastColBase_{pz}", (0.82, 0.35, 0.82), (23.2, 0.175, pz), m_limestone)
    # Limestone semi-circular arch spandrel connecting ground-floor arcade (Photos 2 & 3!)
    if pz < 11.0:
        add_box(f"EastArchTrim_{pz}", (0.55, 0.24, 3.9), (23.2, 3.72, pz + 2.25), m_limestone)
    for fl in (1, 2):
        wy = 2.1 + fl * 4.2
        add_box(f"EastWinFrame_{fl}_{pz}", (0.34, 2.24, 2.94), (23.48, wy, pz), m_metal_dark)
        add_box(f"EastWin_{fl}_{pz}", (0.24, 2.08, 2.78), (23.52, wy, pz), m_curtain_glass)
        add_box(f"EastWinSill_{fl}_{pz}", (0.44, 0.14, 3.04), (23.44, wy - 1.15, pz), m_limestone)
        add_box(f"EastWinMul_{fl}_{pz}", (0.36, 2.12, 0.07), (23.46, wy, pz), m_metal_dark)
add_sloped_plank("EastRoofL", 22.8, 13.8, 26.8, 16.4, 0.3, -15.0, 16.0, m_roof_tile)
add_sloped_plank("EastRoofR", 26.8, 16.4, 30.8, 13.8, 0.3, -15.0, 16.0, m_roof_tile)

# --- NORTH WING: 深圳中学图书馆 & 标志性圆形舷窗空中连廊 (Photo 4!) ---
add_box("NorthLibMain", (32.0, 13.2, 6.8), (11.0, 6.6, -16.8), m_red_brick)
add_box("NorthLibLimestoneCornice", (32.4, 0.34, 7.1), (11.0, 13.1, -16.8), m_limestone)
add_box("NorthLibGlass", (16.5, 8.8, 0.35), (15.5, 5.2, -13.35), m_curtain_glass)
# Iconic Circular-Porthole Terracotta Skybridge spanning above the North Plaza (Photo 4!)
add_box("PortholeBridgeBody", (16.8, 2.8, 1.4), (16.2, 9.8, -12.6), m_red_brick)
add_box("PortholeBridgeTop", (17.0, 0.22, 1.55), (16.2, 11.25, -12.6), m_limestone)
add_box("PortholeBridgeBot", (17.0, 0.22, 1.55), (16.2, 8.35, -12.6), m_limestone)
for phx in (11.4, 14.6, 17.8, 21.0):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.88, minor_radius=0.11, location=(phx, 11.88, 9.8), rotation=(math.pi / 2, 0, 0))
    ring_obj = bpy.context.active_object
    ring_obj.name = f"PortholeRing_{phx}"
    ring_obj.data.materials.append(m_limestone)
    add_cyl(f"PortholeGlass_{phx}", 0.78, 0.16, (phx, 9.8, -11.92), m_curtain_glass, rot_three=(math.pi / 2, 0, 0), verts=20)

# Grand granite entrance steps leading up to the Library
add_box("LibStep1", (11.6, 0.16, 2.2), (16.2, 0.08, -11.4), m_limestone, bevel=0.01, is_courtyard_shell=True)
add_box("LibStep2", (10.6, 0.16, 1.5), (16.2, 0.24, -11.75), m_limestone, bevel=0.01, is_courtyard_shell=True)
# Crisp dark aluminum curtain-wall mullion grid across Library facade!
for mx in range(-6, 7):
    add_box(f"LibMulV_{mx}", (0.09, 8.9, 0.42), (15.5 + mx * 1.32, 5.2, -13.32), m_metal_dark)
for my in (2.2, 4.6, 7.0, 9.4):
    add_box(f"LibMulH_{my}", (16.6, 0.11, 0.42), (15.5, my, -13.32), m_metal_dark)
add_box("NorthLibCanopy", (12.0, 0.45, 3.2), (16.2, 4.2, -12.4), m_limestone, bevel=0.02)
for lx in (11.0, 21.4):
    add_box(f"NorthLibCol_{lx}", (0.65, 4.1, 0.65), (lx, 2.05, -11.2), m_red_brick)
add_plane_uv("LibrarySign", 6.8, 1.05, (16.2, 4.85, -11.9), m_sign_lib, facing="+Z")
add_sloped_plank("NorthLibRoof", -5.5, 13.2, 27.5, 13.2, 0.4, -20.5, -13.0, m_roof_tile)

# --- SOUTH WING: 标志性「SHENZHEN MIDDLE SCHOOL」拱顶钟楼大门 & 斯善楼 (Photos 2, 3, 6!) ---
add_box("SouthWingL", (8.2, 12.6, 5.8), (8.4, 6.3, 17.5), m_red_brick)
add_box("SouthWingR", (8.2, 12.6, 5.8), (24.2, 6.3, 17.5), m_red_brick)
# Grand Limestone Portal Piers & Lintel inscribed with SHENZHEN MIDDLE SCHOOL!
add_box("GatePierL", (2.4, 4.8, 4.8), (12.4, 2.4, 16.5), m_limestone, bevel=0.02)
add_box("GatePierR", (2.4, 4.8, 4.8), (20.2, 2.4, 16.5), m_limestone, bevel=0.02)
add_box("GateLintel", (10.6, 1.45, 5.0), (16.3, 5.35, 16.5), m_limestone, bevel=0.02)
# Warm ceiling downlights inside the grand gateway passage (Photo 6!)
for glx in (14.5, 16.3, 18.1):
    add_cyl(f"CampusLampGlow_Gate_{glx}", 0.16, 0.06, (glx, 4.58, 16.5), m_lamp_glow, verts=12)
# Upper Red-Brick Clock Tower Attic + Iconic Curved Limestone Arch Pediment!
add_box("GateAtticBrick", (10.2, 3.2, 4.2), (16.3, 7.65, 16.5), m_red_brick)
add_box("GateCorniceL", (3.6, 0.36, 4.6), (13.0, 9.35, 16.5), m_limestone)
add_box("GateCorniceR", (3.6, 0.36, 4.6), (19.6, 9.35, 16.5), m_limestone)
# Curved arch crown crowning the circular clock / school-motto medallion!
bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=2.15, depth=4.4, location=(16.3, -16.5, 9.25), rotation=(math.pi / 2, 0, 0))
crown_arch = bpy.context.active_object
crown_arch.name = "GateArchCrown"
crown_arch.data.materials.append(m_limestone)
# Circular Glowing Roman-Numeral Clock (facing outward) & Circular School Motto Medallion (facing courtyard!)
add_cyl("GateClockBezel", 1.28, 0.24, (16.3, 7.95, 14.32), m_limestone, rot_three=(math.pi / 2, 0, 0), verts=28)
add_plane_uv("GateClockFace", 2.25, 2.25, (16.3, 7.95, 14.18), m_gate_clock, facing="-Z")
add_plane_uv("CanteenSign", 6.8, 1.05, (16.3, 5.35, 13.95), m_sign_canteen, facing="-Z")

# =========================================================
# 7. ZONE 4: WEST COURTYARD & 勤志楼 (Outside Left Classroom Windows!)
# =========================================================
add_box("NigangCourtyardWest", (34.0, 0.2, 48.0), (-21.0, -3.3, 0.5), m_paving)
add_box("NigangOppBuilding", (7.6, 14.6, 32.0), (-22.8, 3.8, 0.5), m_red_brick)
add_sloped_plank("NigangOppRoofL", -27.2, 11.2, -22.8, 13.8, 0.3, -16.0, 17.0, m_roof_tile)
add_sloped_plank("NigangOppRoofR", -22.8, 13.8, -18.4, 11.2, 0.3, -16.0, 17.0, m_roof_tile)
for fl in range(3):
    fy = -0.4 + fl * 4.2
    add_box(f"OppCorridorSlab_{fl}", (0.95, 0.28, 31.6), (-18.6, fy - 1.1, 0.5), m_stone_light)
    for wi in range(-4, 5):
        add_box(f"OppWin_{fl}_{wi}", (0.25, 1.75, 2.4), (-18.9, fy + 0.1, wi * 3.4), m_classboard_mat)

for idx, (tx, tz, bl) in enumerate([(-11.8, -5.2, True), (-13.2, 1.0, False), (-11.4, 6.8, True), (-14.0, -11.0, False)]):
    add_campus_tree(f"West_{idx}", tx, tz, base_y=-3.2, scale=1.35, blossom=bl)

# =========================================================
# 8. JOIN STATIC CLASSROOM SHELL & BAKE 2K CYCLES GI + AO LIGHTMAP ON UV2!
# =========================================================
def join_and_bake_shell(objs, name, out_path, res=2048):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objs:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    sh = bpy.context.active_object
    sh.name = name

    while len(sh.data.uv_layers) > 0:
        sh.data.uv_layers.remove(sh.data.uv_layers[0])
    sh.data.uv_layers.new(name="UVMap")
    sh.data.uv_layers.active_index = 0
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=2.0)
    bpy.ops.object.mode_set(mode='OBJECT')

    sh.data.uv_layers.new(name="LightmapUV")
    sh.data.uv_layers.active_index = 1
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.015)
    bpy.ops.object.mode_set(mode='OBJECT')

    lm_img = bpy.data.images.new(name + "_LM", width=res, height=res, alpha=False)
    temp_nodes = []
    for slot in sh.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        img_node = nt.nodes.new("ShaderNodeTexImage")
        img_node.image = lm_img
        nt.nodes.active = img_node
        temp_nodes.append((nt, img_node))

    bpy.ops.object.select_all(action='DESELECT')
    sh.select_set(True)
    bpy.context.view_layer.objects.active = sh
    sh.data.uv_layers.active_index = 1
    sh.data.uv_layers[1].active = True
    sh.data.uv_layers[1].active_render = True
    bpy.context.view_layer.update()

    print(f"Baking {res}px Cycles GI + AO Lightmap for {name}...")
    bpy.ops.object.bake(type='DIFFUSE')

    lm_img.filepath_raw = out_path
    lm_img.file_format = 'PNG'
    lm_img.save()

    for nt, node in temp_nodes:
        nt.nodes.remove(node)
    sh.data.uv_layers.active_index = 0
    sh.data.uv_layers[0].active = True
    sh.data.uv_layers[0].active_render = True
    return sh

# Setup high-contrast golden-hour Shenzhen sunlight for Cycles GI + crisp contact AO bake!
sun_data = bpy.data.lights.new("BakeSun", type='SUN')
sun_data.energy = 5.4
sun_data.angle = math.radians(2.2)
sun_data.color = (1.0, 0.87, 0.68)
sun_obj = bpy.data.objects.new("BakeSun", sun_data)
sun_obj.rotation_euler = Euler((math.radians(52), math.radians(32), math.radians(-52)), 'XYZ')
scene.collection.objects.link(sun_obj)

win_data = bpy.data.lights.new("WindowSkyPortal", type='AREA')
win_data.shape = 'RECTANGLE'
win_data.size = 10.2
win_data.size_y = 2.2
win_data.energy = 135
win_data.color = (0.78, 0.89, 1.0)
win_obj = bpy.data.objects.new("WindowSkyPortal", win_data)
win_obj.location = (-5.05, -0.3, 2.1)
win_obj.rotation_euler = Euler((0, math.radians(-90), 0), 'XYZ')
scene.collection.objects.link(win_obj)

world = bpy.data.worlds.new("BakeWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (0.55, 0.72, 0.94, 1.0)
bg.inputs["Strength"].default_value = 0.28

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 64
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 3
scene.render.bake.use_pass_direct = True
scene.render.bake.use_pass_indirect = True
scene.render.bake.use_pass_color = False
scene.render.bake.margin = 10

join_and_bake_shell(shell_objects, "ClassroomShell", LIGHTMAP_PATH, res=2048)
join_and_bake_shell(courtyard_shell_objects, "CourtyardShell", COURTYARD_LM_PATH, res=2048)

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
print(f"Exported GOLDEN-HOUR ArchViz Shenzhen Middle School Nigang Campus GLB: {glb_path}")
