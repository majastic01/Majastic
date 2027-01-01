"""Export ULTRA-LIGHT Stylized Acropolis GLB (Option A: Stylized + Effects).

- Does NOT overwrite majastic_acropolis_concept.blend!
- Strips ALL 18 heavy Poly Haven PBR image textures (0 KB image payload!).
- Strips temporary Blender cloud/mist sheets (Three.js renders fast GPU clouds).
- Assigns clean flat nocturnal stylized Principled BSDF colors matching the
  Majastic Obsidian × Athenian Marble × Warm Brass × Pajajaran palette.
- Aggressively merges meshes BY MATERIAL *INSIDE* every interactive monument/
  project group AND merges static environment meshes, slashing draw calls
  from ~553 down to ~45–60 total!
- Keeps kinetic animated parts un-merged: ANIM_Majastic_Logo3D, Logo_Astrolabe_*,
  Oracle_Ast*, Oracle_Core*, Floating_Shard_*, Waterfall_Main_*, Waterfall_Spray_*.
"""

import os
import bpy

SRC_BLEND = "/home/damos/Documents/NewMJ/companyprofile/blender/majastic_acropolis_concept.blend"
OUT_GLB = "/home/damos/Documents/NewMJ/companyprofile/public/models/majastic_acropolis_stylized.glb"

# Clean stylized nocturnal palette (zero image maps!)
STYLIZED_COLORS = {
    "M_Cliff_Obsidian":     ((0.085, 0.108, 0.165, 1.0), 0.88, 0.08, None, 0.0),
    "M_Cliff_Moss":         ((0.070, 0.145, 0.132, 1.0), 0.86, 0.04, None, 0.0),
    "M_Basalt_Cut":         ((0.125, 0.150, 0.210, 1.0), 0.78, 0.12, None, 0.0),
    "M_Andesite":           ((0.205, 0.235, 0.295, 1.0), 0.72, 0.10, None, 0.0),
    "M_Marble_White":       ((0.760, 0.745, 0.715, 1.0), 0.42, 0.06, None, 0.0),
    "M_Marble_Warm":        ((0.520, 0.490, 0.450, 1.0), 0.56, 0.06, None, 0.0),
    "M_Plaster_Sanctum":    ((0.420, 0.400, 0.380, 1.0), 0.72, 0.04, None, 0.0),
    "M_Roof_ObsidianSlate": ((0.145, 0.205, 0.295, 1.0), 0.52, 0.22, None, 0.0),
    "M_Roof_ClayAged":      ((0.420, 0.205, 0.175, 1.0), 0.68, 0.08, None, 0.0),
    "M_Roof_TealBronze":    ((0.145, 0.340, 0.395, 1.0), 0.44, 0.38, None, 0.0),
    "M_Brass":              ((0.840, 0.655, 0.310, 1.0), 0.26, 0.90, (0.45, 0.34, 0.12), 0.22),
    "M_Teak":               ((0.165, 0.100, 0.065, 1.0), 0.76, 0.04, None, 0.0),
    "M_Pine_Dark":          ((0.045, 0.120, 0.105, 1.0), 0.84, 0.02, None, 0.0),
    "M_Pine_Light":         ((0.068, 0.178, 0.150, 1.0), 0.82, 0.02, None, 0.0),
    "M_Mirror_Pool":        ((0.030, 0.145, 0.245, 1.0), 0.08, 0.45, (0.04, 0.24, 0.42), 0.55),
    "M_Spill_Water":        ((0.280, 0.760, 0.940, 1.0), 0.14, 0.08, (0.20, 0.68, 0.92), 0.72),
    "M_Logo_PureWhite":     ((0.985, 0.992, 1.000, 1.0), 0.18, 0.08, (0.94, 0.97, 1.00), 1.0),
    "M_Sanctum_Warm":       ((1.000, 0.780, 0.400, 1.0), 0.20, 0.00, (1.00, 0.70, 0.28), 1.85),
    "M_Fire_Gold":          ((1.000, 0.650, 0.240, 1.0), 0.20, 0.00, (1.00, 0.56, 0.16), 2.1),
    "M_Arcane_Seal":        ((0.460, 0.920, 1.000, 1.0), 0.18, 0.00, (0.36, 0.88, 1.00), 1.5),
    "M_Crystal_Pearl":      ((0.880, 0.970, 1.000, 1.0), 0.12, 0.10, (0.68, 0.93, 1.00), 1.3),
    "M_Waterfall":          ((0.360, 0.820, 0.960, 0.85), 0.18, 0.05, (0.28, 0.78, 0.96), 0.9),
    "M_Waterfall_Spray":    ((0.720, 0.930, 1.000, 0.40), 0.30, 0.00, (0.52, 0.86, 1.00), 0.6),
}

# Groups whose child meshes will be merged internally BY MATERIAL (preserving group empty!)
MERGE_GROUPS = [
    "MONUMENT_Keraton_Induk",
    "MONUMENT_Oracle_AI",
    "MONUMENT_Stoa_Web",
    "MONUMENT_Benteng_Games",
    "MONUMENT_Team_Web",
    "MONUMENT_Team_Game",
    "MONUMENT_Portal_Web",
    "MONUMENT_Kronik_Tower",
    "MONUMENT_Balai_Kemitraan",
    "MONUMENT_Sky_Harbor",
    "PROJ_EPKL",
    "PROJ_Ekskul_Tholos",
    "PROJ_Sentry_Spire",
    "PROJ_Kalawarsa_Shrine",
    "Portal_Arrival_North",
]

# Kinetic objects that MUST stay separate for smooth per-frame animation
KINETIC_PREFIXES = (
    "ANIM_Majastic_Logo3D",
    "Logo_Astrolabe_",
    "Oracle_Ast",
    "Oracle_Core",
    "Portal_Web_Ring",
    "ANCHOR_SMK_Emblem",
    "Floating_Shard_",
    "Waterfall_Main_",
    "Waterfall_Spray_",
    "Distant_Waterfall_",
    "Spill_Channel_",
    "Feeder_Channel_",
)


def is_kinetic(obj):
    cur = obj
    while cur is not None:
        if any(cur.name.startswith(p) for p in KINETIC_PREFIXES):
            return True
        cur = cur.parent
    return False


def remove_temp_clouds():
    removed = 0
    for obj in list(bpy.data.objects):
        if obj.name.startswith("Cloud_Mist_Layer_") or obj.name.startswith("Waterfall_Mist_"):
            bpy.data.objects.remove(obj, do_unlink=True)
            removed += 1
    return removed


def strip_pbr_to_stylized_materials():
    """Replace all heavy image-based shaders with clean zero-texture stylized materials."""
    for mat in bpy.data.materials:
        spec = STYLIZED_COLORS.get(mat.name)
        if not spec:
            continue
        rgba, rough, metal, em_rgb, em_str = spec
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Metallic"].default_value = metal
        if rgba[3] < 1.0 and "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = rgba[3]
        if em_rgb is not None and em_str > 0.0 and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*em_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = em_str
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Drop all packed images from memory so zero image bytes enter the GLB
    for img in list(bpy.data.images):
        try:
            bpy.data.images.remove(img, do_unlink=True)
        except Exception:
            pass


def join_mesh_list(objs, new_name):
    if len(objs) < 2:
        return 0
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = new_name
    return len(objs) - 1


def collect_descendant_meshes(root_obj):
    out = []
    def walk(o):
        for ch in list(o.children):
            if is_kinetic(ch):
                continue
            if ch.type == "MESH":
                out.append(ch)
            walk(ch)
    walk(root_obj)
    return out


def merge_children_by_material(group_name):
    parent = bpy.data.objects.get(group_name)
    if not parent:
        return 0
    by_mat = {}
    for ch in collect_descendant_meshes(parent):
        if len(ch.data.materials) != 1 or not ch.data.materials[0]:
            continue
        # Reparent directly under group_name preserving exact world transform!
        mw = ch.matrix_world.copy()
        ch.parent = parent
        ch.matrix_world = mw
        by_mat.setdefault(ch.data.materials[0].name, []).append(ch)
    merged = 0
    for mname, objs in by_mat.items():
        merged += join_mesh_list(objs, f"{group_name}__{mname}")
    # Remove now-empty intermediate helper empties
    for obj in list(parent.children_recursive):
        if obj.type == "EMPTY" and len(obj.children) == 0 and not is_kinetic(obj):
            bpy.data.objects.remove(obj, do_unlink=True)
    return merged


def merge_static_env_by_material():
    """Recursively detach and merge ALL non-group, non-kinetic static meshes (pines, braziers, bridges, Agora arc) by material."""
    protected = set(MERGE_GROUPS)

    def belongs_to_group(obj):
        cur = obj
        while cur is not None:
            if cur.name in protected:
                return True
            cur = cur.parent
        return False

    by_mat = {}
    for obj in list(bpy.data.objects):
        if obj.type != "MESH" or is_kinetic(obj) or belongs_to_group(obj):
            continue
        if len(obj.data.materials) != 1 or not obj.data.materials[0]:
            continue
        mw = obj.matrix_world.copy()
        obj.parent = None
        obj.matrix_world = mw
        by_mat.setdefault(obj.data.materials[0].name, []).append(obj)

    merged = 0
    for mname, objs in by_mat.items():
        merged += join_mesh_list(objs, f"ENV__{mname}")
    # Clean unused empty shells
    for obj in list(bpy.data.objects):
        if obj.type == "EMPTY" and len(obj.children) == 0 and obj.name not in protected and not is_kinetic(obj):
            bpy.data.objects.remove(obj, do_unlink=True)
    return merged


def export_glb():
    bpy.ops.wm.open_mainfile(filepath=SRC_BLEND)
    removed = remove_temp_clouds()
    strip_pbr_to_stylized_materials()

    merged_groups = 0
    for gn in MERGE_GROUPS:
        merged_groups += merge_children_by_material(gn)
    merged_env = merge_static_env_by_material()

    # Keep only MESH and EMPTY objects
    bpy.ops.object.select_all(action="DESELECT")
    mesh_count = 0
    for obj in bpy.data.objects:
        if obj.type in ("MESH", "EMPTY"):
            obj.select_set(True)
            if obj.type == "MESH":
                mesh_count += 1

    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    prop_keys = {p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties}
    kwargs = {
        "filepath": OUT_GLB,
        "export_format": "GLB",
        "export_yup": True,
        "export_apply": False,
        "export_texcoords": False,  # Zero UV maps needed for stylized zero-texture shaders!
        "export_normals": True,
        "export_materials": "EXPORT",
        "use_selection": True,
    }
    if "export_vertex_color" in prop_keys:
        kwargs["export_vertex_color"] = "NONE"

    bpy.ops.export_scene.gltf(**kwargs)
    size_kb = os.path.getsize(OUT_GLB) / 1024.0
    print(f"STYLIZED_DONE removed={removed} merged_groups={merged_groups} merged_env={merged_env} final_meshes={mesh_count} size_kb={size_kb:.1f}")


if __name__ == "__main__":
    export_glb()
