import bpy
import bmesh
import math
import os
from mathutils import Vector, Euler

OUT_DIR = "/home/xingmangzxy/.gemini/antigravity/scratch/BobbyAI-digital-pet-repo/assets/models"
PREVIEW_PATH = "/home/xingmangzxy/.gemini/antigravity/brain/2d9ea47b-88da-4e88-805b-544645d71b41/scratch/preview_naiwa_blender.png"
TEX_DIR = "/home/xingmangzxy/.gemini/antigravity/brain/2d9ea47b-88da-4e88-805b-544645d71b41/scratch/textures"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(TEX_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# =========================================================
# 1. EXACT NAVY KAWAII-FACE T-SHIRT TEXTURE
# =========================================================
SHIRT_TEX_PATH = os.path.join(TEX_DIR, "naiwa_shirt_exact.png")
W, H = 512, 512
img = bpy.data.images.new("NaiwaShirtTex", width=W, height=H, alpha=False)
pixels = [0.0] * (W * H * 4)

for y in range(H):
    for x in range(W):
        r, g, b = 0.025, 0.042, 0.095
        dx = x - 256
        dy = y - 262

        # White eyebrows
        eb1 = ((dx + 38) / 21.0) ** 2 + ((dy - 92 - (dx + 38) * 0.14) / 8.0) ** 2
        eb2 = ((dx - 38) / 21.0) ** 2 + ((dy - 92 + (dx - 38) * 0.14) / 8.0) ** 2
        if eb1 < 1.0 or eb2 < 1.0:
            r, g, b = 0.95, 0.96, 0.98

        # White oval eyes
        e1 = ((dx + 36) / 18.0) ** 2 + ((dy - 46) / 23.0) ** 2
        e2 = ((dx - 36) / 18.0) ** 2 + ((dy - 46) / 23.0) ** 2
        if e1 < 1.0 or e2 < 1.0:
            r, g, b = 0.96, 0.97, 0.99

        # White-outlined crimson open grin
        mx = dx / 74.0
        my = (dy + 22) / 54.0
        in_outer = (mx * mx + my * my < 1.05) and (dy < 15)
        in_inner = (mx * mx + my * my < 0.80) and (dy < 5)
        if in_outer:
            r, g, b = 0.96, 0.97, 0.99
        if in_inner:
            if ((dx) / 54.0) ** 2 + ((dy + 52) / 32.0) ** 2 < 1.0:
                r, g, b = 0.84, 0.16, 0.18
            else:
                r, g, b = 0.56, 0.06, 0.08

        idx = (y * W + x) * 4
        pixels[idx] = r
        pixels[idx + 1] = g
        pixels[idx + 2] = b
        pixels[idx + 3] = 1.0

img.pixels[:] = pixels
img.filepath_raw = SHIRT_TEX_PATH
img.file_format = 'PNG'
img.save()

# =========================================================
# 2. PBR MATERIALS (Exact color match to user's 4-angle turnaround!)
# =========================================================
def make_mat(name, color, roughness=0.45, metallic=0.0, coat=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if coat > 0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    return mat

# Vibrant rich Nailong golden-yellow & deep matte black hoodie
m_yellow = make_mat("NaiwaGoldYellow", (0.98, 0.39, 0.008), roughness=0.45)
m_hand_olive = make_mat("NaiwaOliveHand", (0.24, 0.16, 0.03), roughness=0.52)
m_foot_olive = make_mat("NaiwaOliveFoot", (0.18, 0.12, 0.028), roughness=0.55)
m_hoodie = make_mat("NaiwaHoodieBlack", (0.014, 0.015, 0.018), roughness=0.88)
m_zipper = make_mat("NaiwaZipperSilver", (0.64, 0.67, 0.70), roughness=0.28, metallic=0.84)
m_hair = make_mat("NaiwaHairBlack", (0.010, 0.010, 0.012), roughness=0.50)
m_glasses = make_mat("NaiwaGlassesWire", (0.02, 0.022, 0.025), roughness=0.20, metallic=0.88)
m_lens = make_mat("NaiwaGlassesLens", (0.94, 0.98, 1.0), roughness=0.04, alpha=0.14)
m_eye_white = make_mat("NaiwaEyeWhite", (0.96, 0.96, 0.96), roughness=0.12, coat=0.55)
m_iris = make_mat("NaiwaEyeIris", (0.12, 0.24, 0.10), roughness=0.08, coat=0.85)
m_pupil = make_mat("NaiwaEyePupil", (0.012, 0.012, 0.015), roughness=0.05, coat=0.9)
m_teeth = make_mat("NaiwaTeethWhite", (0.97, 0.97, 0.97), roughness=0.16)
m_mouth_dark = make_mat("NaiwaMouthDark", (0.22, 0.016, 0.022), roughness=0.55)
m_tongue = make_mat("NaiwaTonguePink", (0.82, 0.22, 0.24), roughness=0.42)
m_mic_body = make_mat("MicWhite", (0.92, 0.92, 0.90), roughness=0.30)
m_mic_head = make_mat("MicGrille", (0.70, 0.72, 0.74), roughness=0.42, metallic=0.45)

m_shirt = bpy.data.materials.new(name="NaiwaSmileShirt")
m_shirt.use_nodes = True
nt = m_shirt.node_tree
bsdf = nt.nodes.get("Principled BSDF")
tex_node = nt.nodes.new("ShaderNodeTexImage")
tex_node.image = bpy.data.images.load(SHIRT_TEX_PATH)
tex_node.image.pack()
nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.78

# =========================================================
# 3. HELPER FUNCTIONS
# =========================================================
def set_smooth(obj):
    if obj.type != 'MESH':
        return
    for p in obj.data.polygons:
        p.use_smooth = True

def add_subsurf(obj, levels=2):
    mod = obj.modifiers.new("Subsurf", 'SUBSURF')
    mod.levels = levels
    mod.render_levels = levels
    set_smooth(obj)
    return obj

def make_empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    scene.collection.objects.link(e)
    if parent:
        e.parent = parent
    return e

def attach_to_pivot(obj, pivot):
    """Attach a world-positioned object cleanly to a pivot without offset bugs!"""
    bpy.context.view_layer.update()
    obj.parent = pivot
    obj.matrix_parent_inverse = pivot.matrix_world.inverted()

def add_sphere(name, r, loc, scale=(1, 1, 1), rot=(0, 0, 0), mat=None, parent=None, segs=32, rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.rotation_euler = Euler(rot, 'XYZ')
    bpy.ops.object.transform_apply(scale=True)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    if parent:
        attach_to_pivot(obj, parent)
    return obj

def make_lathe(name, profile_rz, loc=(0, 0, 0), segs=44, mat=None, parent=None, squash_y=1.0, offset_y_fn=None):
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    bm = bmesh.new()

    rings_verts = []
    for r, z in profile_rz:
        oy = offset_y_fn(z) if offset_y_fn else 0.0
        if r <= 0.0005:
            v = bm.verts.new((0.0, oy, z))
            rings_verts.append([v])
        else:
            ring = []
            for i in range(segs):
                ang = (i / segs) * math.pi * 2.0
                vx = math.cos(ang) * r
                vy = math.sin(ang) * r * squash_y + oy
                ring.append(bm.verts.new((vx, vy, z)))
            rings_verts.append(ring)

    for k in range(len(rings_verts) - 1):
        r0 = rings_verts[k]
        r1 = rings_verts[k + 1]
        if len(r0) == 1 and len(r1) > 1:
            for i in range(segs):
                bm.faces.new((r0[0], r1[(i + 1) % segs], r1[i]))
        elif len(r0) > 1 and len(r1) == 1:
            for i in range(segs):
                bm.faces.new((r0[i], r0[(i + 1) % segs], r1[0]))
        elif len(r0) > 1 and len(r1) > 1:
            for i in range(segs):
                ni = (i + 1) % segs
                bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc
    if mat:
        obj.data.materials.append(mat)
    add_subsurf(obj, levels=1)
    if parent:
        attach_to_pivot(obj, parent)
    return obj

def add_tube(name, points_radii, mat, parent=None):
    curve_data = bpy.data.curves.new(name + "_curve", type='CURVE')
    curve_data.dimensions = '3D'
    curve_data.resolution_u = 14
    curve_data.bevel_depth = 1.0
    curve_data.bevel_resolution = 6
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new('POLY')
    spline.points.add(len(points_radii) - 1)
    for i, (x, y, z, r) in enumerate(points_radii):
        spline.points[i].co = (x, y, z, 1.0)
        spline.points[i].radius = r

    obj = bpy.data.objects.new(name, curve_data)
    scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj = bpy.context.active_object
    set_smooth(obj)
    if parent:
        attach_to_pivot(obj, parent)
    obj.select_set(False)
    return obj

# =========================================================
# 4. HIERARCHICAL RIG PIVOTS (Properly updated in world space!)
# =========================================================
root_rig = make_empty("NaiwaRoot", (0, 0, 0))
body_rig = make_empty("BodyRig", (0, 0, 0), parent=root_rig)
torso_pivot = make_empty("TorsoPivot", (0, 0, 0.56), parent=body_rig)
bpy.context.view_layer.update()

head_pivot = make_empty("HeadPivot", (0, 0, 0.56), parent=torso_pivot)   # local to torso -> world z=1.12!
bpy.context.view_layer.update()
jaw_pivot = make_empty("JawPivot", (0, -0.18, 0.16), parent=head_pivot)  # world z=1.28!
arm_l_pivot = make_empty("ArmLPivot", (-0.34, 0.0, 0.36), parent=torso_pivot) # world z=0.92
arm_r_pivot = make_empty("ArmRPivot", (0.34, 0.0, 0.36), parent=torso_pivot)  # world z=0.92
leg_l_pivot = make_empty("LegLPivot", (-0.17, 0.0, 0.42), parent=body_rig)
leg_r_pivot = make_empty("LegRPivot", (0.17, 0.0, 0.42), parent=body_rig)
bpy.context.view_layer.update()

# =========================================================
# 5. ICONIC CONTINUOUS PEAR/THUMB GOLDEN-YELLOW BODY
#    (Matches user's 4-angle turnaround 1:1!)
# =========================================================
pear_profile = [
    (0.000, 0.36),
    (0.240, 0.39),
    (0.370, 0.48),
    (0.420, 0.60),
    (0.415, 0.74),
    (0.375, 0.88),
    (0.305, 1.02),
    (0.242, 1.14),
    (0.224, 1.26),
    (0.214, 1.38),
    (0.200, 1.48),
    (0.168, 1.56),
    (0.105, 1.615),
    (0.000, 1.635),
]
make_lathe(
    "NaiwaSeamlessBody",
    pear_profile,
    loc=(0, 0, 0),
    segs=48,
    mat=m_yellow,
    parent=torso_pivot,
    squash_y=0.96,
    offset_y_fn=lambda z: -0.04 * math.exp(-((z - 0.64) / 0.24) ** 2) + 0.025 * math.exp(-((z - 0.60) / 0.20) ** 2),
)

# =========================================================
# 6. FACE DIRECTLY ON UPPER YELLOW DOME (Exact 4-angle turnaround!)
#    - Cheerful big round eyes behind thin round wire-frame glasses
#    - Joyful wide open smile with crisp white teeth & pink tongue
#    - Sleek short black hair with side-swept bangs & full black back!
# =========================================================
# Expressive round cartoon eyes right behind the round glasses
for side in (-1, 1):
    ex = side * 0.082
    ey = -0.200
    ez = 1.430
    add_sphere(f"EyeWhite_{side}", 0.052, (ex, ey, ez), scale=(1.0, 0.58, 1.06), mat=m_eye_white, parent=head_pivot)
    add_sphere(f"EyeIris_{side}", 0.032, (ex, ey - 0.020, ez - 0.002), scale=(1.0, 0.52, 1.05), mat=m_iris, parent=head_pivot)
    add_sphere(f"EyePupil_{side}", 0.020, (ex, ey - 0.030, ez - 0.002), scale=(1.0, 0.45, 1.05), mat=m_pupil, parent=head_pivot)
    add_sphere(f"EyeSpec_{side}", 0.010, (ex - side * 0.010, ey - 0.039, ez + 0.013), mat=m_eye_white, parent=head_pivot)

# Thin round black wire-frame glasses (crisp wire rims, no cloudy lens occlusion!)
for side in (-1, 1):
    gx = side * 0.088
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.068,
        minor_radius=0.0052,
        major_segments=36,
        minor_segments=12,
        location=(gx, -0.244, 1.430),
        rotation=(math.pi / 2, 0, side * -0.14),
    )
    rim = bpy.context.active_object
    rim.name = f"GlassRim_{side}"
    rim.data.materials.append(m_glasses)
    set_smooth(rim)
    attach_to_pivot(rim, head_pivot)

    t_pts = [
        (side * 0.155, -0.232, 1.435, 0.0046),
        (side * 0.214, -0.095, 1.425, 0.0046),
        (side * 0.212,  0.045, 1.402, 0.0046),
    ]
    add_tube(f"GlassTemple_{side}", t_pts, m_glasses, parent=head_pivot)

add_tube("GlassBridge", [(-0.020, -0.246, 1.436, 0.0050), (0.0, -0.251, 1.441, 0.0050), (0.020, -0.246, 1.436, 0.0050)], m_glasses, parent=head_pivot)

# Cheerful wide smiling open mouth (tucked cleanly onto face surface!)
add_sphere("SmileMouthCavity", 0.076, (0.0, -0.172, 1.325), scale=(1.18, 0.62, 0.54), rot=(-0.05, 0, 0), mat=m_mouth_dark, parent=jaw_pivot)
teeth_pts = [
    (-0.072, -0.200, 1.346, 0.0085),
    (-0.036, -0.215, 1.348, 0.0095),
    ( 0.000, -0.220, 1.349, 0.0095),
    ( 0.036, -0.215, 1.348, 0.0095),
    ( 0.072, -0.200, 1.346, 0.0085),
]
add_tube("SmileTeeth", teeth_pts, m_teeth, parent=head_pivot)
add_sphere("SmileTongue", 0.048, (0.0, -0.194, 1.304), scale=(1.10, 0.56, 0.36), mat=m_tongue, parent=jaw_pivot)

# Sleek Short Black Hair (smooth full cap on top & back + sleek flat side-swept bangs!)
hair_mesh = bpy.data.meshes.new("NaiwaHairCap_mesh")
hair_obj = bpy.data.objects.new("NaiwaHairCap", hair_mesh)
scene.collection.objects.link(hair_obj)
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=22, radius=1.0)
for v in bm.verts:
    vx, vy, vz = v.co.x, v.co.y, v.co.z
    hairline_z = 0.24 - 0.68 * max(0.0, vy) - 0.20 * abs(vx)
    if vz < hairline_z:
        vz = hairline_z
    if vy < -0.2 and abs(vz - hairline_z) < 0.16:
        vz -= 0.05 * math.sin(vx * 7.0 + 0.5)
    v.co.x = vx * 0.215
    v.co.y = vy * 0.212 + 0.012
    v.co.z = 1.452 + vz * 0.198
bm.normal_update()
bm.to_mesh(hair_mesh)
bm.free()
hair_obj.data.materials.append(m_hair)
sol_h = hair_obj.modifiers.new("Solidify", 'SOLIDIFY')
sol_h.thickness = 0.014
add_subsurf(hair_obj, 2)
attach_to_pivot(hair_obj, head_pivot)

# Subtle sleek flat side-swept bang locks hugging the forehead
for pts in [
    [(-0.06, -0.13, 1.595, 0.018), (-0.12, -0.185, 1.535, 0.014), (-0.16, -0.175, 1.498, 0.006)],
    [( 0.02, -0.14, 1.602, 0.020), (-0.04, -0.196, 1.535, 0.015), (-0.08, -0.194, 1.500, 0.007)],
    [( 0.09, -0.13, 1.590, 0.018), ( 0.05, -0.192, 1.535, 0.014), ( 0.00, -0.196, 1.502, 0.006)],
]:
    add_tube("HairLock", pts, m_hair, parent=head_pivot)

# =========================================================
# 7. NAVY KAWAII-FACE T-SHIRT + BLACK ZIP-UP HOODIE
# =========================================================
shirt_mesh = bpy.data.meshes.new("NaiwaShirt_mesh")
shirt_obj = bpy.data.objects.new("NaiwaShirt", shirt_mesh)
scene.collection.objects.link(shirt_obj)
bm = bmesh.new()
shirt_rings = [
    (0.415, 0.50),
    (0.436, 0.62),
    (0.426, 0.75),
    (0.382, 0.89),
    (0.315, 1.03),
    (0.258, 1.12),
]
s_segs = 40
s_verts = []
for r, z in shirt_rings:
    oy = -0.04 * math.exp(-((z - 0.64) / 0.24) ** 2) + 0.025 * math.exp(-((z - 0.60) / 0.20) ** 2)
    ring = []
    for i in range(s_segs + 1):
        ang = (i / s_segs) * math.pi * 2.0
        vx = -math.sin(ang) * r
        vy = math.cos(ang) * r * 0.96 + oy
        ring.append(bm.verts.new((vx, vy, z)))
    s_verts.append(ring)

uv_layer = bm.loops.layers.uv.new("UVMap")
for k in range(len(s_verts) - 1):
    v0_t = k / (len(s_verts) - 1)
    v1_t = (k + 1) / (len(s_verts) - 1)
    for i in range(s_segs):
        u0 = i / s_segs
        u1 = (i + 1) / s_segs
        f = bm.faces.new((s_verts[k][i], s_verts[k][i + 1], s_verts[k + 1][i + 1], s_verts[k + 1][i]))
        for loop, uv in zip(f.loops, [(u0, v0_t), (u1, v0_t), (u1, v1_t), (u0, v1_t)]):
            uu = 0.5 + (uv[0] - 0.5) * 2.5
            loop[uv_layer].uv = (uu, uv[1])

bm.normal_update()
bm.to_mesh(shirt_mesh)
bm.free()
shirt_obj.data.materials.append(m_shirt)
add_subsurf(shirt_obj, 1)
attach_to_pivot(shirt_obj, torso_pivot)

# Thick Black Open Zip-Up Hoodie Jacket
hoodie_mesh = bpy.data.meshes.new("NaiwaHoodie_mesh")
hoodie_obj = bpy.data.objects.new("NaiwaHoodie", hoodie_mesh)
scene.collection.objects.link(hoodie_obj)
bm = bmesh.new()
h_rings = [
    (0.432, 0.47),
    (0.465, 0.58),
    (0.460, 0.72),
    (0.415, 0.88),
    (0.350, 1.03),
    (0.285, 1.13),
]
h_segs = 32
ang_start = math.radians(28)
ang_end = math.radians(332)
h_verts = []
for r, z in h_rings:
    oy = -0.04 * math.exp(-((z - 0.64) / 0.24) ** 2) + 0.025 * math.exp(-((z - 0.60) / 0.20) ** 2)
    ring = []
    for i in range(h_segs + 1):
        ang = ang_start + (ang_end - ang_start) * (i / h_segs)
        vx = math.sin(ang) * r
        vy = -math.cos(ang) * r * 0.97 + oy
        ring.append(bm.verts.new((vx, vy, z)))
    h_verts.append(ring)

for k in range(len(h_verts) - 1):
    for i in range(h_segs):
        bm.faces.new((h_verts[k][i], h_verts[k][i + 1], h_verts[k + 1][i + 1], h_verts[k + 1][i]))

bm.normal_update()
bm.to_mesh(hoodie_mesh)
bm.free()
hoodie_obj.data.materials.append(m_hoodie)
sol = hoodie_obj.modifiers.new("Solidify", 'SOLIDIFY')
sol.thickness = 0.036
sol.offset = 0.25
add_subsurf(hoodie_obj, 2)
attach_to_pivot(hoodie_obj, torso_pivot)

# Silver zipper strips + pull tab
for side in (-1, 1):
    z_pts = [
        (side * 0.202, -0.402, 0.48, 0.0085),
        (side * 0.218, -0.435, 0.64, 0.0085),
        (side * 0.198, -0.398, 0.84, 0.0085),
        (side * 0.155, -0.300, 1.04, 0.0085),
        (side * 0.132, -0.250, 1.13, 0.0085),
    ]
    add_tube(f"Zipper_{side}", z_pts, m_zipper, parent=torso_pivot)
add_sphere("ZipperPull", 0.020, (0.202, -0.405, 0.455), scale=(0.55, 0.45, 1.35), mat=m_zipper, parent=torso_pivot)

# Folded hood resting smoothly on upper back (matching back view panel 4!)
hood_pts = [
    (-0.17, -0.17, 1.12, 0.052),
    (-0.28,  0.02, 1.13, 0.082),
    (-0.24,  0.26, 1.09, 0.112),
    ( 0.00,  0.34, 1.03, 0.125),
    ( 0.24,  0.26, 1.09, 0.112),
    ( 0.28,  0.02, 1.13, 0.082),
    ( 0.17, -0.17, 1.12, 0.052),
]
add_tube("HoodieHood", hood_pts, m_hoodie, parent=torso_pivot)

# =========================================================
# 8. SMOOTH ROUNDED HOODIE SLEEVES + OLIVE-YELLOW 4-FINGER HANDS + WHITE MIC
#    (Smooth organic curve with Catmull-Rom NURBS spline — zero blocky elbow bends!)
# =========================================================
def add_smooth_nurbs_tube(name, points_radii, mat, parent=None):
    curve_data = bpy.data.curves.new(name + "_curve", type='CURVE')
    curve_data.dimensions = '3D'
    curve_data.resolution_u = 20
    curve_data.bevel_depth = 1.0
    curve_data.bevel_resolution = 10
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new('NURBS')
    spline.points.add(len(points_radii) - 1)
    for i, (x, y, z, r) in enumerate(points_radii):
        spline.points[i].co = (x, y, z, 1.0)
        spline.points[i].radius = r
    spline.use_endpoint_u = True
    spline.order_u = min(4, len(points_radii))

    obj = bpy.data.objects.new(name, curve_data)
    scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj = bpy.context.active_object
    set_smooth(obj)
    if parent:
        attach_to_pivot(obj, parent)
    obj.select_set(False)
    return obj

# Right arm (-X) curving smoothly inward holding white microphone!
slv_r_pts = [
    (-0.30,  0.02, 0.96, 0.125),
    (-0.44, -0.02, 0.85, 0.118),
    (-0.46, -0.14, 0.72, 0.106),
    (-0.37, -0.28, 0.67, 0.088),
]
add_smooth_nurbs_tube("Sleeve_R", slv_r_pts, m_hoodie, parent=arm_l_pivot)
add_sphere("Hand_R", 0.068, (-0.31, -0.335, 0.665), scale=(1.05, 0.95, 0.86), mat=m_hand_olive, parent=arm_l_pivot)
for fi in range(3):
    add_sphere(f"FingerR_{fi}", 0.021, (-0.255, -0.365, 0.640 + fi * 0.025), scale=(1.45, 0.85, 0.72), mat=m_hand_olive, parent=arm_l_pivot)

# White handheld microphone held naturally in right hand
add_smooth_nurbs_tube("MicHandle", [(-0.28, -0.375, 0.56, 0.024), (-0.265, -0.382, 0.65, 0.027), (-0.25, -0.390, 0.74, 0.030)], m_mic_body, parent=arm_l_pivot)
add_sphere("MicHead", 0.048, (-0.244, -0.394, 0.782), scale=(0.95, 0.95, 1.06), mat=m_mic_head, parent=arm_l_pivot)

# Left arm (+X) curving smoothly inward resting gently on tummy
slv_l_pts = [
    (0.30,  0.02, 0.96, 0.125),
    (0.44, -0.02, 0.85, 0.118),
    (0.46, -0.14, 0.72, 0.106),
    (0.37, -0.28, 0.67, 0.088),
]
add_smooth_nurbs_tube("Sleeve_L", slv_l_pts, m_hoodie, parent=arm_r_pivot)
add_sphere("Hand_L", 0.068, (0.305, -0.34, 0.66), scale=(1.05, 0.95, 0.86), mat=m_hand_olive, parent=arm_r_pivot)
for fi in range(3):
    add_sphere(f"FingerL_{fi}", 0.021, (0.24, -0.375, 0.635 + fi * 0.025), scale=(1.45, 0.85, 0.72), mat=m_hand_olive, parent=arm_r_pivot)

# =========================================================
# 9. TAPERED GOLDEN-YELLOW LEGS & FLAT OLIVE-BROWN 3-TOED FEET
# =========================================================
for side, pivot in [(-1, leg_l_pivot), (1, leg_r_pivot)]:
    lx = side * 0.175
    leg_prof = [
        (0.000, 0.04),
        (0.068, 0.07),
        (0.078, 0.16),
        (0.112, 0.29),
        (0.145, 0.42),
        (0.152, 0.48),
        (0.000, 0.50),
    ]
    make_lathe(f"Leg_{side}", leg_prof, loc=(lx, 0, 0), segs=24, mat=m_yellow, parent=pivot)
    add_sphere(f"FootPad_{side}", 0.135, (lx, -0.065, 0.040), scale=(0.95, 1.42, 0.32), mat=m_foot_olive, parent=pivot)
    for ti, tx_off in enumerate((-0.060, 0.0, 0.060)):
        ty_off = -0.215 if ti == 1 else -0.195
        add_sphere(f"Toe_{side}_{ti}", 0.035, (lx + tx_off, ty_off, 0.032), scale=(0.88, 1.25, 0.65), mat=m_foot_olive, parent=pivot)

# =========================================================
# 10. EXPORT GLB FOR THREE.JS
# =========================================================
glb_path = os.path.join(OUT_DIR, "naiwa_bobby.glb")
bpy.ops.export_scene.gltf(
    filepath=glb_path,
    export_format='GLB',
    export_yup=True,
    export_apply=True,
    export_materials='EXPORT',
    export_lights=False,
    export_cameras=False,
)
print(f"Exported 1:1 Naiwa Bobby GLB: {glb_path}")

# =========================================================
# 11. RENDER STUDIO 3/4 PREVIEW FOR VISUAL SELF-CHECK
# =========================================================
cam_data = bpy.data.cameras.new("PreviewCam")
cam_data.lens = 52
cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
scene.collection.objects.link(cam_obj)
cam_obj.location = (0.95, -2.95, 1.05)
direction = Vector((0.0, 0.0, 0.88)) - cam_obj.location
cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam_obj

key_data = bpy.data.lights.new("Key", type='AREA')
key_data.energy = 190
key_data.size = 2.0
key_obj = bpy.data.objects.new("Key", key_data)
key_obj.location = (1.8, -2.2, 2.4)
key_obj.rotation_euler = (Vector((0, 0, 0.9)) - key_obj.location).to_track_quat('-Z', 'Y').to_euler()
scene.collection.objects.link(key_obj)

fill_data = bpy.data.lights.new("Fill", type='AREA')
fill_data.energy = 90
fill_data.size = 2.5
fill_obj = bpy.data.objects.new("Fill", fill_data)
fill_obj.location = (-2.0, -1.8, 1.6)
fill_obj.rotation_euler = (Vector((0, 0, 0.9)) - fill_obj.location).to_track_quat('-Z', 'Y').to_euler()
scene.collection.objects.link(fill_obj)

world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (0.95, 0.96, 0.97, 1.0)
bg.inputs["Strength"].default_value = 0.75

scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 768
scene.render.resolution_y = 768
scene.render.filepath = PREVIEW_PATH
bpy.ops.render.render(write_still=True)
print(f"Rendered 1:1 Naiwa Bobby preview: {PREVIEW_PATH}")
