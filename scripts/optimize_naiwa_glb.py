import bpy
import os
from mathutils import Vector

SRC_GLB = "/home/xingmangzxy/下载/20261225165723_5ad9af0a.glb"
OUT_GLB = "/home/xingmangzxy/.gemini/antigravity/scratch/BobbyAI-digital-pet-repo/assets/models/naiwa_bobby.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

print("Importing raw 67MB Naiwa Bobby GLB...")
bpy.ops.import_scene.gltf(filepath=SRC_GLB)

meshes = [o for o in scene.objects if o.type == 'MESH']
mesh_obj = meshes[0]
mesh_obj.name = "NaiwaBobbyMesh"

# Apply any existing transforms
bpy.ops.object.select_all(action='DESELECT')
mesh_obj.select_set(True)
bpy.context.view_layer.objects.active = mesh_obj
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Compute bounding box & normalize: center X/Y at 0, ground Z at 0, scale height to 1.44m
corners = [mesh_obj.matrix_world @ Vector(c) for c in mesh_obj.bound_box]
min_x = min(c.x for c in corners)
max_x = max(c.x for c in corners)
min_y = min(c.y for c in corners)
max_y = max(c.y for c in corners)
min_z = min(c.z for c in corners)
max_z = max(c.z for c in corners)
cur_h = max_z - min_z
target_h = 1.44
scale_f = target_h / max(0.001, cur_h)

mesh_obj.location = (-(min_x + max_x) * 0.5, -(min_y + max_y) * 0.5, -min_z)
bpy.ops.object.transform_apply(location=True)
mesh_obj.scale = (scale_f, scale_f, scale_f)
bpy.ops.object.transform_apply(scale=True)

print(f"Normalized height: {cur_h:.3f}m -> {target_h:.3f}m (scale {scale_f:.3f})")

# Smart Decimate from ~2M polys down to ~50k polys (preserves UV normal maps!)
orig_polys = len(mesh_obj.data.polygons)
if orig_polys > 60000:
    ratio = 50000.0 / float(orig_polys)
    print(f"Decimating {orig_polys} polys with ratio {ratio:.4f}...")
    dec = mesh_obj.modifiers.new("Decimate", 'DECIMATE')
    dec.decimate_type = 'COLLAPSE'
    dec.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=dec.name)
    print(f"Decimated to {len(mesh_obj.data.polygons)} polys")

# Smooth shading
for p in mesh_obj.data.polygons:
    p.use_smooth = True

# Resize 4K textures to crisp 2048x2048 so WebGL & GitHub Pages load fast!
for img in bpy.data.images:
    w, h = img.size[0], img.size[1]
    if w > 2048 or h > 2048:
        print(f"Resizing texture {img.name}: {w}x{h} -> 2048x2048")
        img.scale(2048, 2048)
        img.pack()

# Try binding a clean 5-bone Armature (Root, Spine, Head, LegL, LegR) for walking & laughing!
rigged = False
try:
    arm_data = bpy.data.armatures.new("NaiwaArmature")
    arm_obj = bpy.data.objects.new("NaiwaArmature", arm_data)
    scene.collection.objects.link(arm_obj)
    bpy.ops.object.select_all(action='DESELECT')
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode='EDIT')

    def add_bone(name, head, tail, parent=None):
        b = arm_data.edit_bones.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent:
            b.parent = parent
        return b

    b_root = add_bone("Root", (0, 0, 0.42), (0, 0, 0.58))
    b_spine = add_bone("Spine", (0, 0, 0.58), (0, 0, 1.05), parent=b_root)
    b_head = add_bone("Head", (0, 0, 1.05), (0, 0, 1.42), parent=b_spine)
    b_leg_l = add_bone("LegL", (-0.14, 0, 0.42), (-0.14, 0, 0.04), parent=b_root)
    b_leg_r = add_bone("LegR", (0.14, 0, 0.42), (0.14, 0, 0.04), parent=b_root)

    bpy.ops.object.mode_set(mode='OBJECT')

    # Parent mesh to armature with automatic heat weights
    bpy.ops.object.select_all(action='DESELECT')
    mesh_obj.select_set(True)
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')

    # Verify non-empty vertex weights actually got assigned
    has_weights = any(len(v.groups) > 0 for v in mesh_obj.data.vertices)
    if has_weights:
        rigged = True
        print("Auto-rigging SUCCEEDED with clean bone weights!")
    else:
        print("Auto-rigging produced empty weights, removing armature...")
        bpy.ops.object.select_all(action='DESELECT')
        mesh_obj.select_set(True)
        bpy.context.view_layer.objects.active = mesh_obj
        bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
        for mod in list(mesh_obj.modifiers):
            if mod.type == 'ARMATURE':
                mesh_obj.modifiers.remove(mod)
        bpy.data.objects.remove(arm_obj, do_unlink=True)
except Exception as e:
    print("Auto-rig skipped:", e)

# Export compact, high-detail GLB with WebP textures!
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format='GLB',
    export_yup=True,
    export_materials='EXPORT',
    export_image_format='WEBP',
    export_image_quality=88,
    export_skins=rigged,
    export_lights=False,
    export_cameras=False,
)
print(f"Exported optimized Naiwa Bobby GLB (rigged={rigged}): {OUT_GLB}")
