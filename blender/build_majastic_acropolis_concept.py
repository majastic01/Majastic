"""
Majastic Studio — CONCEPT STUDY: "The Acropolis of Majastic"
Pure Blender Art-Direction Exploration (Does NOT modify the web yet!)

Design Philosophy:
  Instead of 200 boxy cubes spread thinly over a flat board, every triangle is invested into
  ONE breathtaking, sculpted floating cliff sanctuary fusing:
    - Pakuan Pajajaran (Candi Bentar, sweeping Julang Ngapak roofs, poetic Cisadane/Ciliwung waterfalls)
    - Classical Athens (true stone arches, fluted marble peristyles, Tholos rotunda, semi-circular Agora)
    - Spartan Discipline (battered volcanic basalt cliffs, monumental fortress bastions, warm firelight)
    - Arcane Elegance (floating cliff shards, mirror-water magic seal, thin brass astrolabes,
      pure-white razor-sharp 3D Majastic Logo — ZERO cheap neon lines on roads!)
"""

import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

OUTPUT_BLEND = "/home/damos/Documents/NewMJ/companyprofile/blender/majastic_acropolis_concept.blend"
PREVIEW_DIR = "/home/damos/Documents/NewMJ/companyprofile/blender/previews_concept"
LOGO_SVG_PATH = "/home/damos/Documents/NewMJ/companyprofile/blender/majastic_mark_crisp.svg"
os.makedirs(PREVIEW_DIR, exist_ok=True)


# ---------------------------------------------------------------------------
# Cleanup & Collections
# ---------------------------------------------------------------------------

def clear_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col, do_unlink=True)
    for pool in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for item in list(pool):
            if item.users == 0:
                pool.remove(item)


def make_col(name):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c


# ---------------------------------------------------------------------------
# Refined High-Craft Palette (Vertex-Color AO Enabled!)
# ---------------------------------------------------------------------------

MATS = {}


def make_mat(name, color, roughness=0.72, metallic=0.0, emission=None, emission_strength=0.0, use_vcol=True, alpha=1.0):
    if name in MATS:
        return MATS[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if alpha < 1.0 and "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if use_vcol and (emission is None or emission_strength == 0.0):
            vc = nt.nodes.new("ShaderNodeVertexColor")
            vc.layer_name = "Col"
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 1.0
            mix.inputs[6].default_value = (*color, 1.0)
            nt.links.new(vc.outputs["Color"], mix.inputs[7])
            nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
        else:
            bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        if emission is not None and emission_strength > 0.0:
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emission_strength
    MATS[name] = mat
    return mat


TEX_BASE = "/home/damos/Documents/NewMJ/companyprofile/blender/textures"
IMG_CACHE = {}


def load_img(path, non_color=False):
    key = (path, non_color)
    if key in IMG_CACHE:
        return IMG_CACHE[key]
    if not os.path.exists(path):
        return None
    img = bpy.data.images.load(path, check_existing=True)
    img.colorspace_settings.name = "Non-Color" if non_color else "sRGB"
    IMG_CACHE[key] = img
    return img


def make_pbr_mat(name, tex_folder, tint=(1.0, 1.0, 1.0), normal_strength=0.9, roughness_mult=1.0, metallic=0.0):
    if name in MATS:
        return MATS[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    folder = os.path.join(TEX_BASE, tex_folder)
    diff_img = load_img(os.path.join(folder, f"{tex_folder}_Diffuse.jpg"), non_color=False)
    nor_img = load_img(os.path.join(folder, f"{tex_folder}_nor_gl.jpg"), non_color=True)
    rgh_img = load_img(os.path.join(folder, f"{tex_folder}_Rough.jpg"), non_color=True)

    uv_node = nt.nodes.new("ShaderNodeUVMap")

    if diff_img:
        t_diff = nt.nodes.new("ShaderNodeTexImage")
        t_diff.image = diff_img
        nt.links.new(uv_node.outputs["UV"], t_diff.inputs["Vector"])

        # Multiply by subtle tint + baked vertex-color AO for cohesive nocturnal mood
        mix_tint = nt.nodes.new("ShaderNodeMix")
        mix_tint.data_type = "RGBA"
        mix_tint.blend_type = "MULTIPLY"
        mix_tint.inputs["Factor"].default_value = 1.0
        mix_tint.inputs[7].default_value = (*tint, 1.0)
        nt.links.new(t_diff.outputs["Color"], mix_tint.inputs[6])

        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Col"
        mix_ao = nt.nodes.new("ShaderNodeMix")
        mix_ao.data_type = "RGBA"
        mix_ao.blend_type = "MULTIPLY"
        mix_ao.inputs["Factor"].default_value = 0.65
        nt.links.new(mix_tint.outputs[2], mix_ao.inputs[6])
        nt.links.new(vc.outputs["Color"], mix_ao.inputs[7])
        nt.links.new(mix_ao.outputs[2], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (*tint, 1.0)

    if rgh_img:
        t_rgh = nt.nodes.new("ShaderNodeTexImage")
        t_rgh.image = rgh_img
        nt.links.new(uv_node.outputs["UV"], t_rgh.inputs["Vector"])
        if abs(roughness_mult - 1.0) > 0.01:
            mul = nt.nodes.new("ShaderNodeMath")
            mul.operation = "MULTIPLY"
            mul.use_clamp = True
            mul.inputs[1].default_value = roughness_mult
            nt.links.new(t_rgh.outputs["Color"], mul.inputs[0])
            nt.links.new(mul.outputs["Value"], bsdf.inputs["Roughness"])
        else:
            nt.links.new(t_rgh.outputs["Color"], bsdf.inputs["Roughness"])

    if nor_img:
        t_nor = nt.nodes.new("ShaderNodeTexImage")
        t_nor.image = nor_img
        nt.links.new(uv_node.outputs["UV"], t_nor.inputs["Vector"])
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(t_nor.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    MATS[name] = mat
    return mat


def init_materials():
    # REAL CC0 Poly Haven PBR Skins (1K Diffuse + Normal + Roughness)
    make_pbr_mat("M_Cliff_Obsidian", "rock_face_03", tint=(0.32, 0.36, 0.44), normal_strength=1.25, roughness_mult=1.05)
    make_pbr_mat("M_Cliff_Moss", "rock_face_03", tint=(0.24, 0.36, 0.30), normal_strength=1.1, roughness_mult=1.05)
    make_pbr_mat("M_Basalt_Cut", "stone_brick_wall_001", tint=(0.38, 0.42, 0.48), normal_strength=1.15, roughness_mult=0.95)
    make_pbr_mat("M_Andesite", "stone_brick_wall_001", tint=(0.56, 0.58, 0.62), normal_strength=1.05, roughness_mult=0.92)

    # Athenian Marble & Carved Floor Slabs
    make_pbr_mat("M_Marble_White", "marble_01", tint=(0.94, 0.91, 0.86), normal_strength=0.65, roughness_mult=0.72)
    make_pbr_mat("M_Marble_Warm", "floor_tiles_02", tint=(0.78, 0.73, 0.66), normal_strength=0.85, roughness_mult=0.85)
    make_pbr_mat("M_Plaster_Sanctum", "stone_brick_wall_001", tint=(0.68, 0.64, 0.58), normal_strength=0.75, roughness_mult=0.98)

    # Noble Pajajaran Roof Tiles (real overlapping slate shingles & aged clay tiles!)
    make_pbr_mat("M_Roof_ObsidianSlate", "roof_slates_03", tint=(0.45, 0.52, 0.62), normal_strength=1.25, roughness_mult=0.82, metallic=0.14)
    make_pbr_mat("M_Roof_ClayAged", "clay_roof_tiles_02", tint=(0.66, 0.42, 0.34), normal_strength=1.2, roughness_mult=0.92)
    make_pbr_mat("M_Roof_TealBronze", "roof_slates_03", tint=(0.38, 0.62, 0.68), normal_strength=1.15, roughness_mult=0.70, metallic=0.34)
    make_mat("M_Brass", (0.78, 0.60, 0.28), roughness=0.26, metallic=0.90)
    make_mat("M_Teak", (0.20, 0.12, 0.072), roughness=0.74)

    # Mirror Water, Luminous Flowing Channel & Layered Waterfalls
    make_mat("M_Mirror_Pool", (0.03, 0.12, 0.19), roughness=0.06, metallic=0.35, emission=(0.03, 0.14, 0.22), emission_strength=0.30, use_vcol=False)
    make_mat("M_Spill_Water", (0.28, 0.76, 0.94), roughness=0.14, metallic=0.08, emission=(0.20, 0.68, 0.92), emission_strength=0.72, use_vcol=False)
    make_mat("M_Waterfall", (0.38, 0.82, 0.96), roughness=0.14, metallic=0.08, emission=(0.24, 0.72, 0.94), emission_strength=0.80, use_vcol=False, alpha=0.84)
    try:
        MATS["M_Waterfall"].surface_render_method = "BLENDED"
    except Exception:
        pass
    try:
        MATS["M_Waterfall"].blend_method = "BLEND"
    except Exception:
        pass

    # Lightweight translucent outer spray ribbon (Transparent + Emission = instant EEVEE compile!)
    mat_spray = bpy.data.materials.new(name="M_Waterfall_Spray")
    mat_spray.use_nodes = True
    nt_s = mat_spray.node_tree
    nt_s.nodes.clear()
    out_s = nt_s.nodes.new("ShaderNodeOutputMaterial")
    mix_s = nt_s.nodes.new("ShaderNodeMixShader")
    tr_s = nt_s.nodes.new("ShaderNodeBsdfTransparent")
    em_s = nt_s.nodes.new("ShaderNodeEmission")
    em_s.inputs["Color"].default_value = (0.58, 0.88, 1.0, 1.0)
    em_s.inputs["Strength"].default_value = 0.85
    tc_s = nt_s.nodes.new("ShaderNodeTexCoord")
    mp_s = nt_s.nodes.new("ShaderNodeMapping")
    mp_s.inputs["Scale"].default_value = (1.6, 1.6, 0.22)
    nz_s = nt_s.nodes.new("ShaderNodeTexNoise")
    nz_s.inputs["Scale"].default_value = 2.4
    nz_s.inputs["Detail"].default_value = 2.5
    nz_s.inputs["Roughness"].default_value = 0.52
    cr_s = nt_s.nodes.new("ShaderNodeValToRGB")
    cr_s.color_ramp.elements[0].position = 0.28
    cr_s.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    cr_s.color_ramp.elements[1].position = 0.80
    cr_s.color_ramp.elements[1].color = (0.38, 0.38, 0.38, 1.0)
    nt_s.links.new(tc_s.outputs["Object"], mp_s.inputs["Vector"])
    nt_s.links.new(mp_s.outputs["Vector"], nz_s.inputs["Vector"])
    nt_s.links.new(nz_s.outputs["Fac"], cr_s.inputs["Fac"])
    nt_s.links.new(cr_s.outputs["Color"], mix_s.inputs["Fac"])
    nt_s.links.new(tr_s.outputs["BSDF"], mix_s.inputs[1])
    nt_s.links.new(em_s.outputs["Emission"], mix_s.inputs[2])
    nt_s.links.new(mix_s.outputs["Shader"], out_s.inputs["Surface"])
    try:
        mat_spray.surface_render_method = "BLENDED"
    except Exception:
        pass
    try:
        mat_spray.blend_method = "BLEND"
    except Exception:
        pass
    MATS["M_Waterfall_Spray"] = mat_spray

    # Wispy translucent cloud-sea shader (Transparent + Emission, multi-scale noise × radial fade!)
    mat_c = bpy.data.materials.new(name="M_Cloud_Wispy")
    mat_c.use_nodes = True
    nt_c = mat_c.node_tree
    nt_c.nodes.clear()
    out_c = nt_c.nodes.new("ShaderNodeOutputMaterial")
    mix_c = nt_c.nodes.new("ShaderNodeMixShader")
    tr_c = nt_c.nodes.new("ShaderNodeBsdfTransparent")
    em_c = nt_c.nodes.new("ShaderNodeEmission")
    em_c.inputs["Color"].default_value = (0.40, 0.54, 0.76, 1.0)
    em_c.inputs["Strength"].default_value = 0.88

    tc_c = nt_c.nodes.new("ShaderNodeTexCoord")
    nz_big = nt_c.nodes.new("ShaderNodeTexNoise")
    nz_big.inputs["Scale"].default_value = 0.055
    nz_big.inputs["Detail"].default_value = 3.5
    nz_big.inputs["Roughness"].default_value = 0.58
    cr_n = nt_c.nodes.new("ShaderNodeValToRGB")
    cr_n.color_ramp.elements[0].position = 0.34
    cr_n.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    cr_n.color_ramp.elements[1].position = 0.72
    cr_n.color_ramp.elements[1].color = (0.76, 0.76, 0.76, 1.0)
    nt_c.links.new(tc_c.outputs["Object"], nz_big.inputs["Vector"])
    nt_c.links.new(nz_big.outputs["Fac"], cr_n.inputs["Fac"])

    grad_m = nt_c.nodes.new("ShaderNodeMapping")
    grad_m.inputs["Location"].default_value = (-1.0, -1.0, 0.0)
    grad_m.inputs["Scale"].default_value = (2.0, 2.0, 1.0)
    grad_t = nt_c.nodes.new("ShaderNodeTexGradient")
    grad_t.gradient_type = "QUADRATIC_SPHERE"
    nt_c.links.new(tc_c.outputs["Generated"], grad_m.inputs["Vector"])
    nt_c.links.new(grad_m.outputs["Vector"], grad_t.inputs["Vector"])

    mul_a = nt_c.nodes.new("ShaderNodeMath")
    mul_a.operation = "MULTIPLY"
    nt_c.links.new(cr_n.outputs["Color"], mul_a.inputs[0])
    nt_c.links.new(grad_t.outputs["Fac"], mul_a.inputs[1])
    nt_c.links.new(mul_a.outputs["Value"], mix_c.inputs["Fac"])
    nt_c.links.new(tr_c.outputs["BSDF"], mix_c.inputs[1])
    nt_c.links.new(em_c.outputs["Emission"], mix_c.inputs[2])
    nt_c.links.new(mix_c.outputs["Shader"], out_c.inputs["Surface"])
    try:
        mat_c.surface_render_method = "BLENDED"
    except Exception:
        pass
    try:
        mat_c.blend_method = "BLEND"
    except Exception:
        pass
    MATS["M_Cloud_Wispy"] = mat_c

    # Foliage
    make_mat("M_Pine_Dark", (0.045, 0.108, 0.088), roughness=0.88)
    make_mat("M_Pine_Light", (0.068, 0.152, 0.118), roughness=0.85)

    # Refined Emissives (PURE WHITE Logo, Warm Sanctuary Candlelight, Subtle Arcane Cyan)
    make_mat("M_Logo_PureWhite", (0.98, 0.985, 1.0), roughness=0.18, metallic=0.15, emission=(0.95, 0.97, 1.0), emission_strength=0.78, use_vcol=False)
    make_mat("M_Sanctum_Warm", (1.0, 0.72, 0.34), roughness=0.22, emission=(1.0, 0.64, 0.22), emission_strength=2.1, use_vcol=False)
    make_mat("M_Fire_Gold", (1.0, 0.62, 0.20), roughness=0.20, emission=(1.0, 0.54, 0.14), emission_strength=2.6, use_vcol=False)
    make_mat("M_Arcane_Seal", (0.48, 0.92, 1.0), roughness=0.18, emission=(0.35, 0.88, 1.0), emission_strength=1.55, use_vcol=False)
    make_mat("M_Crystal_Pearl", (0.86, 0.96, 1.0), roughness=0.12, metallic=0.1, emission=(0.68, 0.92, 1.0), emission_strength=1.35, use_vcol=False)


# ---------------------------------------------------------------------------
# BMesh Craft Primitives (True Arches, Fluted Columns, Sculpted Cliffs, Curved Roofs)
# ---------------------------------------------------------------------------

def bake_vcol(bm, base_dark=0.58, top_bright=1.14, jitter=0.055, seed=11):
    layer = bm.loops.layers.color.verify()
    if not bm.verts:
        return
    z0 = min(v.co.z for v in bm.verts)
    z1 = max(v.co.z for v in bm.verts)
    span = max(z1 - z0, 0.01)
    rng = random.Random(seed + len(bm.verts) * 7)
    for f in bm.faces:
        nz = f.normal.z
        fv = (1.0 + rng.uniform(-jitter, jitter)) * (1.08 if nz > 0.55 else (0.70 if nz < -0.4 else 0.94))
        for loop in f.loops:
            t = max(0.0, min(1.0, (loop.vert.co.z - z0) / span))
            ao = base_dark + (top_bright - base_dark) * (t ** 0.72)
            v = max(0.32, min(1.22, ao * fv))
            loop[layer] = (min(1.0, v * (0.96 + 0.04 * t)), min(1.0, v * 0.99), min(1.0, v * (1.05 - 0.05 * t)), 1.0)


def box_project_uv(bm, uv_scale=0.18):
    """Triplanar/box UV projection directly in BMesh so PBR stone, marble & roof tiles never stretch!"""
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * uv_scale, co.y * uv_scale
            elif ax >= ay:
                u, v = co.y * uv_scale, co.z * uv_scale
            else:
                u, v = co.x * uv_scale, co.z * uv_scale
            loop[uv_layer].uv = (u, v)


def finish(name, bm, mat, col, smooth=False, vcol=True, uv_scale=0.18):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if vcol:
        bake_vcol(bm)
    box_project_uv(bm, uv_scale=uv_scale)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, me)
    if mat:
        obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def add_box(name, size, loc, mat, col, rot=(0, 0, 0), bevel=0.04, parent=None, vcol=True):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal((*size, 1.0)))
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(size) * 0.25), segments=1, affect="EDGES", clamp_overlap=True)
    o = finish(name, bm, mat, col, vcol=vcol)
    o.location = loc
    o.rotation_euler = rot
    if parent:
        o.parent = parent
    return o


def add_cyl(name, r1, r2, h, segs, loc, mat, col, rot=(0, 0, 0), smooth=False, parent=None, vcol=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=h)
    o = finish(name, bm, mat, col, smooth=smooth, vcol=vcol)
    o.location = loc
    o.rotation_euler = rot
    if parent:
        o.parent = parent
    return o


def add_ring(name, ro, ri, h, segs, loc, mat, col, rot=(0, 0, 0), parent=None, vcol=True):
    bm = bmesh.new()
    z0, z1 = -h * 0.5, h * 0.5
    vo0, vo1, vi0, vi1 = [], [], [], []
    for i in range(segs):
        a = 2 * math.pi * i / segs
        ca, sa = math.cos(a), math.sin(a)
        vo0.append(bm.verts.new((ca * ro, sa * ro, z0)))
        vo1.append(bm.verts.new((ca * ro, sa * ro, z1)))
        vi0.append(bm.verts.new((ca * ri, sa * ri, z0)))
        vi1.append(bm.verts.new((ca * ri, sa * ri, z1)))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new([vo0[i], vo0[j], vo1[j], vo1[i]])
        bm.faces.new([vi0[j], vi0[i], vi1[i], vi1[j]])
        bm.faces.new([vo1[i], vo1[j], vi1[j], vi1[i]])
        bm.faces.new([vi0[i], vi0[j], vo0[j], vo0[i]])
    o = finish(name, bm, mat, col, vcol=vcol)
    o.location = loc
    o.rotation_euler = rot
    if parent:
        o.parent = parent
    return o


def add_classical_column(name, loc, height, radius, col, mat=None, parent=None):
    """Athenian column with stepped Attic base, tapered fluted-feel shaft, and Doric/Ionic echinus capital."""
    mat = mat or MATS["M_Marble_White"]
    g = bpy.data.objects.new(name, None)
    g.location = loc
    col.objects.link(g)
    if parent:
        g.parent = parent
    add_box(f"{name}_Base", (radius * 2.8, radius * 2.8, 0.24), (0, 0, 0.12), MATS["M_Marble_Warm"], col, bevel=0.03, parent=g)
    add_cyl(f"{name}_Torus", radius * 1.32, radius * 1.15, 0.18, 12, (0, 0, 0.32), mat, col, parent=g)
    shaft_h = max(0.5, height - 0.78)
    add_cyl(f"{name}_Shaft", radius, radius * 0.84, shaft_h, 12, (0, 0, 0.40 + shaft_h * 0.5), mat, col, parent=g)
    add_cyl(f"{name}_Echinus", radius * 0.88, radius * 1.32, 0.22, 12, (0, 0, height - 0.28), mat, col, parent=g)
    add_box(f"{name}_Abacus", (radius * 2.7, radius * 2.7, 0.18), (0, 0, height - 0.09), MATS["M_Marble_Warm"], col, bevel=0.03, parent=g)
    return g


def add_stone_arch_span(name, span_x, thickness_y, total_h, arch_r, loc, mat, col, rot_z=0.0, segs=12, parent=None):
    """True architectural stone arch with curved circular intrados cutout!"""
    bm = bmesh.new()
    hx = span_x * 0.5
    hy = thickness_y * 0.5
    arch_r = min(arch_r, hx - 0.35)
    spring_z = max(0.2, total_h - arch_r - 0.55)

    # Build front & back rings along the arch profile from left pier -> arch curve -> right pier
    arch_pts = []
    # Left bottom -> left spring -> semi-circle arch -> right spring -> right bottom
    arch_pts.append((-hx, 0.0))
    arch_pts.append((-arch_r, 0.0))
    for i in range(segs + 1):
        ang = math.pi * (1.0 - i / segs)  # pi -> 0
        arch_pts.append((math.cos(ang) * arch_r, spring_z + math.sin(ang) * arch_r))
    arch_pts.append((arch_r, 0.0))
    arch_pts.append((hx, 0.0))

    # Build vertical wall strips above every arch curve point up to total_h (clean quads, zero ngons!)
    top_f, top_b = [], []
    bot_f, bot_b = [], []
    # Left pier solid block
    def quad_col(x0, x1, z_b0, z_b1, z_t):
        v0 = bm.verts.new((x0, -hy, z_b0))
        v1 = bm.verts.new((x1, -hy, z_b1))
        v2 = bm.verts.new((x1, -hy, z_t))
        v3 = bm.verts.new((x0, -hy, z_t))
        w0 = bm.verts.new((x0, hy, z_b0))
        w1 = bm.verts.new((x1, hy, z_b1))
        w2 = bm.verts.new((x1, hy, z_t))
        w3 = bm.verts.new((x0, hy, z_t))
        bm.faces.new([v0, v1, v2, v3])
        bm.faces.new([w1, w0, w3, w2])
        bm.faces.new([v3, v2, w2, w3])  # Top deck
        bm.faces.new([w0, w1, v1, v0])  # Underside soffit!
        return (v0, v1, v2, v3, w0, w1, w2, w3)

    # Left solid pier
    pL = quad_col(-hx, -arch_r, 0.0, 0.0, total_h)
    bm.faces.new([pL[4], pL[0], pL[3], pL[7]])  # Left end cap
    # Arch segments
    for i in range(segs):
        a0 = math.pi * (1.0 - i / segs)
        a1 = math.pi * (1.0 - (i + 1) / segs)
        x0, z0 = math.cos(a0) * arch_r, spring_z + math.sin(a0) * arch_r
        x1, z1 = math.cos(a1) * arch_r, spring_z + math.sin(a1) * arch_r
        quad_col(x0, x1, z0, z1, total_h)
    # Right solid pier
    pR = quad_col(arch_r, hx, 0.0, 0.0, total_h)
    bm.faces.new([pR[1], pR[5], pR[6], pR[2]])  # Right end cap

    # Inner pier vertical faces below spring_z
    for side_x, sign in ((-arch_r, 1), (arch_r, -1)):
        if spring_z > 0.05:
            q0 = bm.verts.new((side_x, -hy, 0.0))
            q1 = bm.verts.new((side_x, hy, 0.0))
            q2 = bm.verts.new((side_x, hy, spring_z))
            q3 = bm.verts.new((side_x, -hy, spring_z))
            bm.faces.new([q0, q1, q2, q3] if sign > 0 else [q1, q0, q3, q2])

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
    o = finish(name, bm, mat, col)
    o.location = loc
    o.rotation_euler = (0, 0, rot_z)
    if parent:
        o.parent = parent
    return o


def add_sculpted_cliff_island(name, rx, ry, top_z, depth, loc, mat, col, seed=42, top_mat=None):
    """
    Faceted sculpted floating basalt mountain island:
    Flat crisp architectural sanctuary plateau on top, dramatic tapered stratified cliffs below!
    """
    rng = random.Random(seed)
    bm = bmesh.new()
    segs = 22
    rings = [
        (1.00, 0.00, 0.05),   # Top rim
        (1.05, -0.10, 0.08),  # Upper cliff lip overhang
        (0.94, -0.28, 0.14),  # Upper basalt strata
        (0.76, -0.52, 0.18),  # Mid chiseled cliff
        (0.46, -0.78, 0.18),  # Lower rocky taper
        (0.16, -0.94, 0.12),  # Narrow rock spire root
    ]
    ring_verts = []
    # Base radial harmonics so island silhouette feels natural & asymmetrical like an Acropolis crag
    phase1, phase2 = rng.uniform(0, 6.28), rng.uniform(0, 6.28)

    for r_idx, (r_scale, z_frac, noise_amp) in enumerate(rings):
        row = []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            shape = 1.0 + 0.08 * math.sin(a * 3 + phase1) + 0.05 * math.cos(a * 5 + phase2)
            jit = 1.0 + (rng.uniform(-noise_amp, noise_amp) if r_idx > 0 else 0.0)
            x = math.cos(a) * rx * r_scale * shape * jit
            y = math.sin(a) * ry * r_scale * shape * jit
            z = top_z + z_frac * depth + (rng.uniform(-0.45, 0.45) if r_idx > 1 else 0.0)
            row.append(bm.verts.new((x, y, z)))
        ring_verts.append(row)

    # Top plateau face
    top_center = bm.verts.new((0, 0, top_z))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new([top_center, ring_verts[0][i], ring_verts[0][j]])
    # Cliff side quads
    for r in range(len(ring_verts) - 1):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new([ring_verts[r][i], ring_verts[r + 1][i], ring_verts[r + 1][j], ring_verts[r][j]])
    # Bottom spire tip
    tip = bm.verts.new((rng.uniform(-1.2, 1.2), rng.uniform(-1.2, 1.2), top_z - depth))
    last = ring_verts[-1]
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new([last[i], tip, last[j]])

    o = finish(name, bm, mat, col, vcol=True)
    o.location = loc
    return o


def add_curved_julang_roof(name, wx, wy, h, loc, mat, col, rot_z=0.0, overhang=0.75, flare=0.85, parent=None):
    """Gracefully curved Pajajaran roof with brass ridge beam and upturned corner fins."""
    bm = bmesh.new()
    hx = wx * 0.5 + overhang
    hy = wy * 0.5 + overhang
    rx = wx * 0.46 + flare * 0.35
    wing_x = hx + flare

    r_l = bm.verts.new((-rx, 0, h * 1.22))
    r_c = bm.verts.new((0, 0, h))
    r_r = bm.verts.new((rx, 0, h * 1.22))

    m_fl = bm.verts.new((-hx * 0.90, -hy * 0.54, h * 0.42))
    m_fc = bm.verts.new((0, -hy * 0.50, h * 0.38))
    m_fr = bm.verts.new((hx * 0.90, -hy * 0.54, h * 0.42))
    m_bl = bm.verts.new((-hx * 0.90, hy * 0.54, h * 0.42))
    m_bc = bm.verts.new((0, hy * 0.50, h * 0.38))
    m_br = bm.verts.new((hx * 0.90, hy * 0.54, h * 0.42))

    e_fl = bm.verts.new((-wing_x, -hy * 1.04, 0.28))
    e_fc = bm.verts.new((0, -hy * 1.08, 0.0))
    e_fr = bm.verts.new((wing_x, -hy * 1.04, 0.28))
    e_bl = bm.verts.new((-wing_x, hy * 1.04, 0.28))
    e_bc = bm.verts.new((0, hy * 1.08, 0.0))
    e_br = bm.verts.new((wing_x, hy * 1.04, 0.28))
    e_ml = bm.verts.new((-wing_x * 0.92, 0, 0.50))
    e_mr = bm.verts.new((wing_x * 0.92, 0, 0.50))

    for f in [
        [r_l, r_c, m_fc, m_fl], [r_c, r_r, m_fr, m_fc],
        [r_c, r_l, m_bl, m_bc], [r_r, r_c, m_bc, m_br],
        [m_fl, m_fc, e_fc, e_fl], [m_fc, m_fr, e_fr, e_fc],
        [m_bc, m_bl, e_bl, e_bc], [m_br, m_bc, e_bc, e_br],
        [r_l, m_fl, e_fl, e_ml], [r_l, e_ml, e_bl, m_bl],
        [r_r, e_mr, e_fr, m_fr], [r_r, m_br, e_br, e_mr],
        [e_fl, e_fc, e_bc, e_bl], [e_fc, e_fr, e_br, e_bc],
    ]:
        bm.faces.new(f)
    bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.08)
    o = finish(name, bm, mat, col)
    o.location = loc
    o.rotation_euler = (0, 0, rot_z)
    if parent:
        o.parent = parent

    # Delicate brass ridge crest & upturned finials
    add_box(f"{name}_Ridge", (rx * 2.02, 0.14, 0.16), (loc[0], loc[1], loc[2] + h + 0.12), MATS["M_Brass"], col, rot=(0, 0, rot_z), bevel=0.02, parent=parent)
    for sx in (-1, 1):
        dx = sx * rx * math.cos(rot_z)
        dy = sx * rx * math.sin(rot_z)
        add_cyl(f"{name}_Fin_{sx}", 0.12, 0.02, 0.85, 6, (loc[0] + dx, loc[1] + dy, loc[2] + h * 1.22 + 0.32), MATS["M_Brass"], col, rot=(0, sx * 0.28, rot_z), parent=parent)
    return o


def add_sculpted_pine(name, loc, scale, col, seed=1):
    """Artistic wind-swept mountain cypress / Nusantara pine (NOT a cheap cone!)."""
    rng = random.Random(seed)
    g = bpy.data.objects.new(name, None)
    g.location = loc
    col.objects.link(g)
    # Slightly curved tapered trunk
    add_cyl(f"{name}_Tr1", 0.20 * scale, 0.14 * scale, 1.4 * scale, 7, (0, 0, 0.7 * scale), MATS["M_Teak"], col, rot=(0.06, -0.05, 0), parent=g)
    add_cyl(f"{name}_Tr2", 0.14 * scale, 0.07 * scale, 1.5 * scale, 7, (0.12 * scale, 0.08 * scale, 1.9 * scale), MATS["M_Teak"], col, rot=(-0.08, 0.12, 0), parent=g)
    # Sculpted flattened cloud-pine foliage pads!
    pads = [
        (-0.55, 0.20, 1.85, 1.15, 0.42),
        (0.62, -0.25, 2.25, 1.05, 0.38),
        (-0.15, -0.45, 2.75, 0.95, 0.36),
        (0.18, 0.15, 3.15, 0.82, 0.34),
    ]
    for i, (px, py, pz, r, zh) in enumerate(pads):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r * scale)
        for v in bm.verts:
            v.co.z *= zh
            v.co.x += rng.uniform(-0.1, 0.1) * scale
            v.co.y += rng.uniform(-0.1, 0.1) * scale
        o = finish(f"{name}_Pad_{i}", bm, MATS["M_Pine_Light"] if i >= 2 else MATS["M_Pine_Dark"], col)
        o.location = (px * scale, py * scale, pz * scale)
        o.parent = g
    return g


def add_candi_bentar(name, loc, scale, col, rot_z=0.0, parent=None):
    """Sculpted Pakuan/Majapahit split portal with sharp stepped basalt & brass cornices."""
    g = bpy.data.objects.new(name, None)
    g.location = loc
    g.rotation_euler = (0, 0, rot_z)
    col.objects.link(g)
    if parent:
        g.parent = parent
    gap = 2.4 * scale
    tiers = [(2.6, 2.3, 0.9), (2.25, 2.0, 1.2), (1.88, 1.68, 1.15), (1.48, 1.35, 1.05), (1.05, 0.96, 0.95), (0.65, 0.62, 0.85)]
    for side in (-1, 1):
        z = 0.0
        for idx, (wx, wy, hz) in enumerate(tiers):
            w, d, h = wx * scale, wy * scale, hz * scale
            cx = side * (gap + w * 0.5)
            mat = MATS["M_Basalt_Cut"] if idx % 2 == 0 else MATS["M_Andesite"]
            add_box(f"{name}_T{idx}_{side}", (w, d, h), (cx, 0, z + h * 0.5), mat, col, bevel=0.03 * scale, parent=g)
            if idx in (1, 3):
                add_box(f"{name}_B{idx}_{side}", (w + 0.18 * scale, d + 0.18 * scale, 0.12 * scale), (cx, 0, z + h), MATS["M_Brass"], col, bevel=0.02, parent=g)
            z += h
        # Subtle warm vertical sanctuary recess inside the split gap
        add_box(f"{name}_Rec_{side}", (0.06 * scale, 0.24 * scale, z * 0.65), (side * (gap + 0.01 * scale), 0, z * 0.42), MATS["M_Sanctum_Warm"], col, bevel=0.0, parent=g, vcol=False)
        add_cyl(f"{name}_Fin_{side}", 0.20 * scale, 0.02 * scale, 1.15 * scale, 6, (side * (gap + 0.30 * scale), 0, z + 0.55 * scale), MATS["M_Brass"], col, parent=g)
    return g


def add_brazier(name, loc, col, scale=1.0, parent=None):
    add_cyl(f"{name}_Ped", 0.38 * scale, 0.26 * scale, 0.9 * scale, 8, (loc[0], loc[1], loc[2] + 0.45 * scale), MATS["M_Basalt_Cut"], col, parent=parent)
    add_cyl(f"{name}_Bowl", 0.28 * scale, 0.55 * scale, 0.34 * scale, 8, (loc[0], loc[1], loc[2] + 1.02 * scale), MATS["M_Brass"], col, parent=parent)
    add_cyl(f"{name}_Fire", 0.32 * scale, 0.06 * scale, 0.46 * scale, 6, (loc[0], loc[1], loc[2] + 1.32 * scale), MATS["M_Fire_Gold"], col, parent=parent, vcol=False)


# ---------------------------------------------------------------------------
# RAZOR-SHARP PURE WHITE 3D MAJASTIC LOGO (Fixes thickness & color!)
# ---------------------------------------------------------------------------

def build_pure_white_3d_logo(loc, target_height, col):
    g = bpy.data.objects.new("ANIM_Majastic_Logo3D", None)
    g.location = loc
    col.objects.link(g)

    before_objs = set(bpy.data.objects)
    before_cols = set(bpy.data.collections)

    if os.path.exists(LOGO_SVG_PATH):
        bpy.ops.import_curve.svg(filepath=LOGO_SVG_PATH)
        new_curves = [o for o in bpy.data.objects if o not in before_objs and o.type == "CURVE"]
        if new_curves:
            bpy.ops.object.select_all(action="DESELECT")
            for cobj in new_curves:
                cobj.select_set(True)
            bpy.context.view_layer.objects.active = new_curves[0]
            if len(new_curves) > 1:
                bpy.ops.object.join()
            jc = bpy.context.view_layer.objects.active
            cd = jc.data
            cd.dimensions = "2D"
            cd.fill_mode = "BOTH"
            cd.resolution_u = 6
            # ULTRA-SLENDER extrusion & micro bevel so original slender logo silhouette stays 100% faithful!
            cd.extrude = 0.0026
            cd.bevel_depth = 0.00022
            cd.bevel_resolution = 1
            bpy.ops.object.convert(target="MESH")
            logo = bpy.context.view_layer.objects.active
            logo.name = "Majastic_Logo_White3D"

            for nc in list(bpy.data.collections):
                if nc not in before_cols:
                    for o in list(nc.objects):
                        nc.objects.unlink(o)
                    bpy.data.collections.remove(nc)
            for c in list(logo.users_collection):
                c.objects.unlink(logo)
            col.objects.link(logo)

            bpy.context.view_layer.update()
            corners = [logo.matrix_world @ Vector(v) for v in logo.bound_box]
            min_v = Vector((min(p.x for p in corners), min(p.y for p in corners), min(p.z for p in corners)))
            max_v = Vector((max(p.x for p in corners), max(p.y for p in corners), max(p.z for p in corners)))
            size = max_v - min_v
            center = (min_v + max_v) * 0.5
            for v in logo.data.vertices:
                v.co.x -= center.x
                v.co.y -= min_v.y
                v.co.z -= center.z
            logo.location = (0, 0, 0)
            logo.data.update()

            s = target_height / max(size.y, 1e-4)
            logo.scale = (s, s, s)
            # Stand upright facing North (+Y)
            logo.rotation_euler = (math.pi * 0.5, 0.0, math.pi)
            bpy.ops.object.select_all(action="DESELECT")
            logo.select_set(True)
            bpy.context.view_layer.objects.active = logo
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

            logo.data.materials.clear()
            logo.data.materials.append(MATS["M_Logo_PureWhite"])
            logo.location = (0, 0, 0.55)
            logo.parent = g

    # Paper-thin delicate brass orbital astrolabe rings framing the pure white logo!
    zc = target_height * 0.58
    add_ring("Logo_Astrolabe_1", target_height * 0.72, target_height * 0.695, 0.07, 48, (0, 0, zc), MATS["M_Brass"], col, rot=(math.pi * 0.5, 0.14, 0.1), parent=g)
    add_ring("Logo_Astrolabe_2", target_height * 0.80, target_height * 0.785, 0.05, 48, (0, 0, zc), MATS["M_Crystal_Pearl"], col, rot=(math.pi * 0.5 - 0.22, -0.18, 0.25), parent=g, vcol=False)
    return g


# ---------------------------------------------------------------------------
# 01. Floating Volcanic Acropolis Cliffs, Waterfalls, Chasm Arched Bridge & Floating Shards
# ---------------------------------------------------------------------------

def build_floating_sanctuary_world(col):
    # Main Acropolis Floating Mountain — shifted slightly South to cradle the pushed-back Keraton summit!
    add_sculpted_cliff_island("Cliff_Main_Acropolis", 32.0, 30.0, 3.2, 36.0, (0, -3.5, 0.0), MATS["M_Cliff_Obsidian"], col, seed=42)
    # Summit Acropolis Rock Pedestal pushed cleanly South (Y=-36.5) for generous plaza landing + grand stairs!
    add_sculpted_cliff_island("Cliff_Summit_Peak", 17.5, 12.0, 8.8, 15.0, (0, -36.5, 0.0), MATS["M_Cliff_Obsidian"], col, seed=101)
    # South-West Spartan Bastion Spur (Z=5.4, firmly rooted inside main cliff!)
    add_sculpted_cliff_island("Cliff_SW_Bastion", 12.0, 10.6, 5.4, 17.0, (-22.0, -17.5, 0.0), MATS["M_Cliff_Obsidian"], col, seed=77)
    # North Forecourt Arrival Island — expanded generously for the living village (South rim stays ≈41.0!)
    CF_Y = 55.5
    add_sculpted_cliff_island("Cliff_Forecourt_North", 30.5, 14.5, 1.2, 26.0, (0, CF_Y, 0.0), MATS["M_Cliff_Obsidian"], col, seed=19)

    # 6 Sculpted Floating Arcane Cliff Shards orbiting calmly outside the new satellite isles
    shards = [
        (-58, 10, 2.5, 4.2, 8.5, 11),
        (60, 12, 3.0, 4.6, 9.2, 23),
        (-46, -40, 6.8, 5.0, 10.5, 37),
        (58, -44, 8.5, 4.8, 9.8, 51),
        (-46, 66, -0.4, 3.8, 7.5, 63),
        (48, 65, 0.0, 4.0, 7.8, 71),
    ]
    for i, (sx, sy, sz, sr, sd, sd_seed) in enumerate(shards):
        add_sculpted_cliff_island(f"Floating_Shard_{i}", sr, sr * 0.85, sz, sd, (sx, sy, 0.0), MATS["M_Cliff_Obsidian"], col, seed=sd_seed)
        if sr >= 4.2:
            add_cyl(f"Shard_Stone_{i}", 0.55, 0.22, 2.6, 4, (sx, sy, sz + 1.3), MATS["M_Basalt_Cut"], col)
            add_cyl(f"Shard_Crystal_{i}", 0.25, 0.04, 0.9, 6, (sx, sy, sz + 3.05), MATS["M_Crystal_Pearl"], col, vcol=False)

    # Dressed-stone circular main sanctuary terrace rooted DEEP into rock cliff (Z = -1.2 -> 3.78, ZERO gap!)
    add_cyl("Terrace_Main_Foundation", 25.4, 24.4, 4.6, 32, (0, -1.5, 1.25), MATS["M_Basalt_Cut"], col)
    add_cyl("Terrace_Main_Cap", 24.6, 25.0, 0.56, 32, (0, -1.5, 3.45), MATS["M_Andesite"], col)
    add_cyl("Terrace_Main_Floor", 23.6, 23.6, 0.22, 32, (0, -1.5, 3.70), MATS["M_Marble_Warm"], col)

    # Raised marble bridgehead decks rooted DEEP into both cliffs (Z=-9.0!) — zero underside gap!
    add_box("Bridgehead_Main_Pier", (7.0, 10.6, 12.68), (0, 25.4, -2.66), MATS["M_Basalt_Cut"], col, bevel=0.05)
    add_box("Bridgehead_Main_Deck", (6.4, 10.8, 0.34), (0, 25.5, 3.68), MATS["M_Marble_White"], col, bevel=0.03)
    for sx in (-3.05, 3.05):
        add_box(f"Bridgehead_Main_Bal_{sx:.1f}", (0.40, 10.8, 0.82), (sx, 25.5, 4.14), MATS["M_Marble_Warm"], col, bevel=0.02)
        add_box(f"Bridgehead_Main_Cap_{sx:.1f}", (0.48, 10.9, 0.10), (sx, 25.5, 4.60), MATS["M_Brass"], col, bevel=0.01)

    add_box("Bridgehead_North_Pier", (7.0, 6.2, 10.54), (0, 42.4, -3.73), MATS["M_Basalt_Cut"], col, bevel=0.05)
    add_box("Bridgehead_North_Deck", (6.4, 6.4, 0.32), (0, 42.3, 1.54), MATS["M_Marble_White"], col, bevel=0.03)
    for sx in (-3.05, 3.05):
        add_box(f"Bridgehead_North_Bal_{sx:.1f}", (0.40, 6.4, 0.82), (sx, 42.3, 2.00), MATS["M_Marble_Warm"], col, bevel=0.02)
        add_box(f"Bridgehead_North_Cap_{sx:.1f}", (0.48, 6.5, 0.10), (sx, 42.3, 2.46), MATS["M_Brass"], col, bevel=0.01)

    # TRUE EXPOSED 3-ARCH VIADUCT CHASM BRIDGE supported by deep battered stone piers plunging into the cliff abyss!
    for i in range(3):
        by = 38.2 - i * 3.1
        bz = 1.48 + i * 0.72
        add_stone_arch_span(f"Chasm_Arch_{i}", 3.4, 6.0, 4.4, 1.32, (0, by, bz - 3.65), MATS["M_Marble_Warm"], col, rot_z=math.pi * 0.5, segs=12)
    # 4 Deep Monumental Viaduct Piers anchoring every arch springing point down to Z=-11.5!
    for pi, (py, p_top) in enumerate([(39.75, 1.45), (36.65, 2.05), (33.55, 2.65), (30.45, 3.45)]):
        p_bot = -11.5
        ph = p_top - p_bot
        add_box(f"Viaduct_Pier_{pi}", (6.5, 1.25, ph), (0, py, p_bot + ph * 0.5), MATS["M_Basalt_Cut"], col, bevel=0.04)
        # Flared stone footing + carved springing cornice belt for authentic Roman/Athenian engineering
        add_box(f"Viaduct_Band_{pi}", (6.95, 1.55, 0.36), (0, py, p_top - 2.35), MATS["M_Andesite"], col, bevel=0.03)
        add_box(f"Viaduct_Base_{pi}", (7.25, 1.90, 4.5), (0, py, p_bot + 2.25), MATS["M_Basalt_Cut"], col, bevel=0.05)

    n_steps = 12
    for i in range(n_steps):
        t = i / (n_steps - 1)
        sy = 39.4 - t * 8.6
        sz = 1.60 + t * 2.08
        add_box(f"Chasm_Step_{i}", (5.6, 0.90, 0.36), (0, sy, sz), MATS["M_Marble_White"], col, bevel=0.02)
        for sx in (-2.95, 2.95):
            add_box(f"Chasm_Bal_{i}_{sx:.1f}", (0.36, 0.90, 0.82), (sx, sy, sz + 0.46), MATS["M_Marble_Warm"], col, bevel=0.02)
            add_box(f"Chasm_Cap_{i}_{sx:.1f}", (0.44, 0.92, 0.10), (sx, sy, sz + 0.92), MATS["M_Brass"], col, bevel=0.01)
    for sy, sz in ((39.6, 1.66), (30.6, 3.74)):
        add_brazier(f"Bridge_BrazW_{sy:.0f}", (-3.05, sy, sz + 0.86), col, scale=0.72)
        add_brazier(f"Bridge_BrazE_{sy:.0f}", (3.05, sy, sz + 0.86), col, scale=0.72)

    # TWO SACRED WATERFALLS FED DIRECTLY FROM THE CENTRAL ORACLE MIRROR POOL!
    # West & East feeder channels run flush across the marble plaza straight into each cliff spillway.
    for side, lbl in ((-1, "Cisadane_W"), (1, "Ciliwung_E")):
        wx = side * 30.8
        wy = 9.5
        rng_w = random.Random(211 if side < 0 else 227)

        # Sacred spring overflow spout carved at Oracle Mirror Pool rim (origin of the river!)
        p0 = (side * 6.8, 6.2)
        p1 = (side * 21.0, wy)
        dx, dy = p1[0] - p0[0], p1[1] - p0[1]
        flen = math.hypot(dx, dy)
        fang = math.atan2(dy, dx)
        fmx, fmy = (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5
        add_box(f"Feeder_Channel_{lbl}", (flen + 0.8, 1.9, 0.22), (fmx, fmy, 3.81), MATS["M_Spill_Water"], col, rot=(0, 0, fang), bevel=0.0, vcol=False)
        for off_n in (-1.12, 1.12):
            nx = -math.sin(fang) * off_n
            ny = math.cos(fang) * off_n
            add_box(f"Feeder_Curb_{lbl}_{off_n:.1f}", (flen + 0.6, 0.36, 0.28), (fmx + nx, fmy + ny, 3.86), MATS["M_Marble_White"], col, rot=(0, 0, fang), bevel=0.03)
        # Carved spring basin framing the Oracle rim overflow notch
        add_box(f"Oracle_Spring_{lbl}", (1.85, 2.55, 0.52), (p0[0], p0[1], 3.98), MATS["M_Marble_White"], col, rot=(0, 0, fang), bevel=0.04)
        add_box(f"Oracle_SpringBrass_{lbl}", (0.35, 2.2, 0.14), (p0[0] + side * 0.4, p0[1] + 0.2, 4.18), MATS["M_Brass"], col, rot=(0, 0, fang), bevel=0.02)
        if side > 0:
            # Stone arched culvert gate where East feeder enters cleanly under the Agora terrace
            add_stone_arch_span("Agora_Culvert_Gate_E", 3.4, 1.4, 2.0, 1.0, (12.9, 7.6, 3.78), MATS["M_Marble_Warm"], col, rot_z=fang + math.pi * 0.5, segs=8)

        # Tapered basalt rock gorge ledge hugging & plunging inward into Cliff_Main_Acropolis!
        bm_r = bmesh.new()
        z_levels = [
            (3.66, 20.5, 30.9, 3.1),
            (2.10, 19.5, 29.8, 3.5),
            (-0.60, 18.0, 27.9, 3.9),
            (-4.20, 16.0, 25.0, 3.7),
            (-8.50, 14.0, 21.8, 3.1),
            (-12.50, 12.2, 18.4, 2.2),
        ]
        rings_r = []
        for z_l, xi, xo, hy in z_levels:
            pts = [
                (side * xi, wy - hy, z_l),
                (side * ((xi + xo) * 0.5), wy - hy * 1.12 + rng_w.uniform(-0.35, 0.35), z_l),
                (side * xo + rng_w.uniform(-0.25, 0.25), wy - hy * 0.65, z_l),
                (side * xo + rng_w.uniform(-0.2, 0.2), wy + hy * 0.65, z_l),
                (side * ((xi + xo) * 0.5), wy + hy * 1.12 + rng_w.uniform(-0.35, 0.35), z_l),
                (side * xi, wy + hy, z_l),
            ]
            if side < 0:
                pts = list(reversed(pts))
            rings_r.append([bm_r.verts.new(p) for p in pts])
        # Top & bottom caps
        bm_r.faces.new(rings_r[0])
        bm_r.faces.new(list(reversed(rings_r[-1])))
        for k in range(len(rings_r) - 1):
            r0, r1 = rings_r[k], rings_r[k + 1]
            for j in range(len(r0)):
                jn = (j + 1) % len(r0)
                bm_r.faces.new([r0[j], r0[jn], r1[jn], r1[j]])
        finish(f"Waterfall_RockLedge_{lbl}", bm_r, MATS["M_Cliff_Obsidian"], col, vcol=True)

        # Recessed stone aqueduct curb walls + weir lip FLUSH BELOW water + flowing channel bed!
        add_box(f"Spill_Channel_{lbl}", (10.4, 2.52, 0.28), (side * 25.8, wy, 3.74), MATS["M_Spill_Water"], col, bevel=0.0, vcol=False)
        for dy_w in (-1.55, 1.55):
            add_box(f"Spill_Wall_{lbl}_{dy_w:.1f}", (9.8, 0.62, 0.62), (side * 25.5, wy + dy_w, 3.88), MATS["M_Andesite"], col, bevel=0.05)
        # Weir lip sits cleanly BELOW water surface (top=3.74 < water top=3.88) so stream pours OVER the lip!
        add_box(f"Spill_Lip_{lbl}", (0.72, 3.8, 0.34), (side * 30.65, wy, 3.57), MATS["M_Marble_White"], col, bevel=0.04)

        # Irregular mossy framing boulders hugging the cliff notch organically
        for bi in range(6):
            by_b = wy + (-2.4 if bi % 2 == 0 else 2.4) + rng_w.uniform(-0.5, 0.5)
            bx_b = side * (29.8 - bi * 0.9 + rng_w.uniform(-0.5, 0.5))
            bz_b = 3.65 - (bi // 2) * 0.45
            bm_b = bmesh.new()
            bmesh.ops.create_icosphere(bm_b, subdivisions=1, radius=rng_w.uniform(0.95, 1.55))
            for v in bm_b.verts:
                v.co.x *= rng_w.uniform(0.8, 1.25)
                v.co.y *= rng_w.uniform(0.8, 1.25)
                v.co.z *= rng_w.uniform(0.55, 0.85)
            ob = finish(f"Spill_Rock_{lbl}_{bi}", bm_b, MATS["M_Cliff_Moss" if bi % 2 else "M_Cliff_Obsidian"], col, vcol=True)
            ob.location = (bx_b, by_b, bz_b)

        # Layered translucent waterfall ribbons starting cleanly UPSTREAM over the weir lip (no gap/dam!)
        for suffix, w_half, x_off, thick, mat_w, z_drop in (
            ("Main", 1.24, 0.0, 0.14, MATS["M_Waterfall"], 26.5),
            ("Spray", 1.66, 0.24, 0.06, MATS["M_Waterfall_Spray"], 27.5),
        ):
            bm = bmesh.new()
            rows = []
            for k in range(18):
                if k == 0:
                    px = side * 29.5
                    pz = 3.89
                    spread = w_half * 1.00
                elif k == 1:
                    px = side * 30.65
                    pz = 3.89
                    spread = w_half * 1.00
                else:
                    t = (k - 1) / 16.0
                    px = wx + side * (x_off + t * 4.8 - (t ** 2) * 1.1)
                    pz = 3.89 - (t ** 1.68) * z_drop
                    spread = w_half * (1.0 + t * (0.95 if suffix == "Spray" else 0.58))
                r_row = []
                for s_i in (-1.0, -0.33, 0.33, 1.0):
                    bow = (1.0 - s_i * s_i) * (0.04 if k <= 1 else (0.28 + ((k - 1) / 16.0) * 0.42)) * side
                    r_row.append(bm.verts.new((px + bow, wy + s_i * spread, pz)))
                rows.append(r_row)
            for k in range(len(rows) - 1):
                for j in range(3):
                    bm.faces.new([rows[k][j], rows[k][j + 1], rows[k + 1][j + 1], rows[k + 1][j]])
            bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=thick)
            ow = finish(f"Waterfall_{suffix}_{lbl}", bm, mat_w, col, smooth=True, vcol=False)
            ow.visible_shadow = False

        # Soft vertical-angled wispy mist sheet dissolving the waterfall base (zero cylinders!)
        bm_m = bmesh.new()
        bmesh.ops.create_grid(bm_m, x_segments=8, y_segments=8, size=12.0)
        for v in bm_m.verts:
            v.co.z = math.sin(v.co.x * 0.3) * 0.8 + math.cos(v.co.y * 0.3) * 0.8
        om = finish(f"Waterfall_Mist_{lbl}", bm_m, MATS["M_Cloud_Wispy"], col, smooth=True, vcol=False)
        om.location = (wx + side * 4.2, wy, -17.8)
        om.visible_shadow = False

    # Wispy translucent cloud-sea sheets drifting beneath & wrapping around the lower cliff rocks!
    for li, (lz, lsize, lx, ly) in enumerate([
        (-8.2, 128.0, 0.0, 2.0),
        (-12.5, 154.0, -4.0, 6.0),
        (-17.2, 182.0, 3.0, -4.0),
    ]):
        bm_c = bmesh.new()
        bmesh.ops.create_grid(bm_c, x_segments=14, y_segments=14, size=lsize * 0.5)
        for v in bm_c.verts:
            # Gentle rolling cloud undulation
            v.co.z = math.sin(v.co.x * 0.05 + li) * 1.6 + math.cos(v.co.y * 0.05 - li * 0.7) * 1.4
        oc = finish(f"Cloud_Mist_Layer_{li}", bm_c, MATS["M_Cloud_Wispy"], col, smooth=True, vcol=False)
        oc.location = (lx, ly, lz)
        oc.visible_shadow = False


# ---------------------------------------------------------------------------
# 02. Heart: Altar Oracle AI (Mirror-Water Pool + Subtle Etched Seal + Thin Astrolabes)
# ---------------------------------------------------------------------------

def build_oracle_mirror_sanctuary(col):
    ox, oy, z0 = 0.0, -1.5, 3.78
    g = bpy.data.objects.new("MONUMENT_Oracle_AI", None)
    g.location = (ox, oy, z0)
    col.objects.link(g)

    # Stepped circular marble basin holding dark mirror water
    add_ring("Oracle_PoolRim", 10.6, 9.5, 0.45, 40, (0, 0, 0.22), MATS["M_Marble_White"], col, parent=g)
    add_cyl("Oracle_MirrorWater", 9.6, 9.6, 0.14, 40, (0, 0, 0.14), MATS["M_Mirror_Pool"], col, parent=g, vcol=False)

    # Delicate luminous Nusantara Magic Circle etched serenely inside the mirror pool!
    add_ring("Oracle_Seal_R1", 8.4, 8.26, 0.06, 48, (0, 0, 0.22), MATS["M_Arcane_Seal"], col, parent=g, vcol=False)
    add_ring("Oracle_Seal_R2", 5.8, 5.70, 0.06, 40, (0, 0, 0.22), MATS["M_Brass"], col, parent=g)
    # 8 subtle diamond star points around ring
    for i in range(8):
        a = i * math.pi * 0.25
        add_box(f"Oracle_Tick_{i}", (0.55, 0.55, 0.07), (math.cos(a) * 8.33, math.sin(a) * 8.33, 0.23), MATS["M_Arcane_Seal"], col, rot=(0, 0, a + math.pi * 0.25), bevel=0.0, parent=g, vcol=False)

    # 4 slender arched marble walkways crossing the mirror water to the central altar!
    for a in (0, math.pi * 0.5, math.pi, math.pi * 1.5):
        add_box(f"Oracle_Walk_{a:.2f}", (6.2, 1.85, 0.24), (math.cos(a) * 6.9, math.sin(a) * 6.9, 0.30), MATS["M_Marble_White"], col, rot=(0, 0, a), bevel=0.03, parent=g)

    # Central stepped octagonal altar island
    add_cyl("Oracle_Island1", 3.9, 3.65, 0.42, 8, (0, 0, 0.32), MATS["M_Basalt_Cut"], col, parent=g)
    add_cyl("Oracle_Island2", 2.85, 2.65, 0.36, 8, (0, 0, 0.68), MATS["M_Marble_White"], col, parent=g)
    # 6 delicate tall thin crystal spires (symbolizing 6 AI energy crystals)
    for i in range(6):
        a = i * (2.0 * math.pi / 6.0)
        add_cyl(f"Oracle_MiniB_{i}", 0.28, 0.20, 0.72, 6, (math.cos(a) * 3.15, math.sin(a) * 3.15, 0.85), MATS["M_Basalt_Cut"], col, parent=g)
        add_cyl(f"Oracle_MiniC_{i}", 0.16, 0.03, 1.35, 6, (math.cos(a) * 3.15, math.sin(a) * 3.15, 1.82), MATS["M_Crystal_Pearl"], col, parent=g, vcol=False)

    # Poised hovering pearl-cyan crystal + delicate thin brass astrolabe rings!
    add_cyl("Oracle_CoreT", 0.72, 0.03, 1.65, 6, (0, 0, 3.65), MATS["M_Crystal_Pearl"], col, parent=g, vcol=False)
    add_cyl("Oracle_CoreB", 0.03, 0.72, 1.45, 6, (0, 0, 2.10), MATS["M_Crystal_Pearl"], col, parent=g, vcol=False)
    add_ring("Oracle_Ast1", 1.85, 1.76, 0.07, 40, (0, 0, 2.88), MATS["M_Brass"], col, rot=(0.55, 0.3, 0), parent=g)
    add_ring("Oracle_Ast2", 2.35, 2.28, 0.06, 40, (0, 0, 2.88), MATS["M_Arcane_Seal"], col, rot=(-0.48, 0.42, 0.2), parent=g, vcol=False)


# ---------------------------------------------------------------------------
# 03. Summit Acropolis: Keraton Induk Majastic + Pure White 3D Logo!
# ---------------------------------------------------------------------------

def build_summit_keraton(col):
    # PROPER SWEEPING GRAND STAIRCASE in open landing space between Oracle Rim (Y=-12.1) & pushed-back Summit Deck (Y=-22.4)!
    SUMMIT_Y = -36.5
    n_s = 18
    for i in range(n_s):
        t = i / (n_s - 1)
        sy = -14.2 - t * 8.6  # -14.2 (clear of Oracle rim -12.1!) -> -22.8 (meets Summit_Deck rim -22.4!)
        sz = 3.84 + t * 5.56  # rises cleanly from 3.84 to 9.40!
        w = 7.8 - t * 0.9
        h_support = max(0.50, sz - 3.45)
        add_box(f"Summit_Stair_{i}", (w, 0.62, h_support), (0, sy, 3.45 + h_support * 0.5), MATS["M_Marble_White"] if i % 2 == 0 else MATS["M_Marble_Warm"], col, bevel=0.02)
        for sx in (-w * 0.5 - 0.25, w * 0.5 + 0.25):
            # Solid stone cheek walls descending cleanly to terrace level (zero floating balusters!)
            rail_top = sz + 0.88
            rail_h = rail_top - 3.45
            add_box(f"Summit_Rail_{i}_{sx:.1f}", (0.46, 0.62, rail_h), (sx, sy, 3.45 + rail_h * 0.5), MATS["M_Marble_Warm"], col, bevel=0.02)
            add_box(f"Summit_RCap_{i}_{sx:.1f}", (0.52, 0.64, 0.10), (sx, sy, rail_top + 0.04), MATS["M_Brass"], col, bevel=0.01)
    # Ceremonial Split Candi Bentar crowning the top landing of the grand stairs (solidly ON Summit_Marble!)
    add_candi_bentar("Portal_Summit_CandiBentar", (0, -24.4, 9.42), 0.95, col)
    add_brazier("Summit_Braz_W", (-4.6, -13.6, 3.80), col, scale=0.95)
    add_brazier("Summit_Braz_E", (4.6, -13.6, 3.80), col, scale=0.95)

    # Summit dressed-marble stylobate platform (pushed back cleanly to Y=-36.5, North rim = -22.4!)
    add_cyl("Summit_Deck", 14.1, 14.9, 0.95, 16, (0, SUMMIT_Y, 8.85), MATS["M_Basalt_Cut"], col)
    add_cyl("Summit_Marble", 13.5, 13.5, 0.28, 16, (0, SUMMIT_Y, 9.38), MATS["M_Marble_White"], col)

    # MONUMENT_Keraton_Induk: Sculpted Athenian × Pajajaran Acropolis Temple-Palace!
    ker = bpy.data.objects.new("MONUMENT_Keraton_Induk", None)
    ker.location = (0, SUMMIT_Y - 0.5, 9.50)
    col.objects.link(ker)

    # 3-step wide marble crepidoma
    add_box("Ker_Step1", (21.0, 12.6, 0.38), (0, 0, 0.19), MATS["M_Marble_Warm"], col, parent=ker)
    add_box("Ker_Step2", (19.8, 11.6, 0.38), (0, 0, 0.57), MATS["M_Marble_White"], col, parent=ker)

    # 360-degree Classical Athenian Peristyle Colonnade (8 front/back + 4 side columns!)
    for i in range(8):
        cx = -7.35 + i * 2.1
        add_classical_column(f"Ker_ColF_{i}", (cx, 4.6, 0.76), 5.2, 0.34, col, parent=ker)
        add_classical_column(f"Ker_ColB_{i}", (cx, -4.6, 0.76), 5.2, 0.34, col, parent=ker)
    for cy in (-2.3, 0.0, 2.3):
        add_classical_column(f"Ker_ColW_{cy:.1f}", (-7.35, cy, 0.76), 5.2, 0.34, col, parent=ker)
        add_classical_column(f"Ker_ColE_{cy:.1f}", (7.35, cy, 0.76), 5.2, 0.34, col, parent=ker)

    # Recessed dark basalt inner cella glowing warmly from inside like sacred candlelight!
    add_box("Ker_Cella", (11.2, 6.2, 5.1), (0, 0, 3.31), MATS["M_Basalt_Cut"], col, bevel=0.06, parent=ker)
    add_box("Ker_SanctumGlowF", (3.2, 0.16, 3.6), (0, 3.12, 2.65), MATS["M_Sanctum_Warm"], col, bevel=0.0, parent=ker, vcol=False)
    add_box("Ker_SanctumGlowB", (2.8, 0.16, 3.2), (0, -3.12, 2.65), MATS["M_Sanctum_Warm"], col, bevel=0.0, parent=ker, vcol=False)
    # Recessed warm clerestory niches along sides
    for sx in (-5.64, 5.64):
        for cy in (-1.4, 1.4):
            add_box(f"Ker_SideWin_{sx:.1f}_{cy:.1f}", (0.14, 1.1, 2.4), (sx, cy, 3.1), MATS["M_Sanctum_Warm"], col, bevel=0.0, parent=ker, vcol=False)

    # Sculpted marble entablature + brass architrave belt
    add_box("Ker_Entab", (16.4, 10.6, 0.72), (0, 0, 6.32), MATS["M_Marble_White"], col, bevel=0.04, parent=ker)
    add_box("Ker_BrassBelt", (16.6, 10.8, 0.16), (0, 0, 6.32), MATS["M_Brass"], col, bevel=0.02, parent=ker)

    # Monumental 3-Tier Curved Pajajaran Roof Stack (crisp, dramatic, graceful silhouette!)
    add_curved_julang_roof("Ker_Roof1", 16.4, 10.4, 2.25, (0, 0, 6.66), MATS["M_Roof_ObsidianSlate"], col, overhang=1.0, flare=1.15, parent=ker)
    add_curved_julang_roof("Ker_Roof2", 11.4, 7.2, 1.95, (0, 0, 8.65), MATS["M_Roof_ClayAged"], col, overhang=0.72, flare=0.88, parent=ker)
    add_curved_julang_roof("Ker_Roof3", 6.8, 4.4, 1.65, (0, 0, 10.35), MATS["M_Roof_ObsidianSlate"], col, overhang=0.48, flare=0.62, parent=ker)

    # Sculpted stone & brass crown dais holding the RAZOR-SHARP PURE WHITE 3D MAJASTIC LOGO!
    add_cyl("Ker_LogoDais", 1.55, 1.05, 0.75, 8, (0, 0, 12.25), MATS["M_Brass"], col, parent=ker)
    build_pure_white_3d_logo((0.0, SUMMIT_Y - 0.5, 9.50 + 12.60), 6.4, col)


# ---------------------------------------------------------------------------
# 04. West Cantilever: Stoa Majastic Web (Pulled cleanly clear of West spillway!)
# ---------------------------------------------------------------------------

def build_stoa_web_gallery(col):
    g = bpy.data.objects.new("MONUMENT_Stoa_Web", None)
    g.location = (-16.6, -1.8, 3.78)
    g.rotation_euler = (0, 0, -math.pi * 0.48)  # Faces straight across Oracle Mirror Pool; 3.8m clear of West Spillway!
    col.objects.link(g)

    add_box("Stoa_Base", (11.6, 6.2, 0.62), (0, 0, 0.31), MATS["M_Marble_Warm"], col, parent=g)
    # Rear gallery wall with 4 true stone arched alcoves glowing softly inside!
    for i in range(4):
        ax = -3.75 + i * 2.5
        add_stone_arch_span(f"Stoa_BackArch_{i}", 2.55, 1.0, 4.0, 0.92, (ax, -1.9, 0.62), MATS["M_Marble_White"], col, segs=10, parent=g)
        add_box(f"Stoa_WarmBack_{i}", (1.6, 0.14, 2.5), (ax, -2.1, 2.0), MATS["M_Sanctum_Warm"], col, bevel=0.0, parent=g, vcol=False)
    # Front Athenian classical colonnade
    for i in range(6):
        cx = -4.75 + i * 1.9
        add_classical_column(f"Stoa_Col_{i}", (cx, 2.0, 0.62), 4.0, 0.25, col, parent=g)
    add_box("Stoa_Entab", (11.0, 5.4, 0.58), (0, 0.05, 4.90), MATS["M_Marble_White"], col, parent=g)
    add_box("Stoa_Brass", (11.2, 5.55, 0.14), (0, 0.05, 4.90), MATS["M_Brass"], col, parent=g)
    add_curved_julang_roof("Stoa_Roof", 11.0, 5.4, 2.25, (0, 0.05, 5.18), MATS["M_Roof_TealBronze"], col, overhang=0.72, flare=0.82, parent=g)


# ---------------------------------------------------------------------------
# 05. East Cantilever: Semi-Circular Athenian Agora Amphitheater (Kompleks Kegiatan!)
# ---------------------------------------------------------------------------

def build_agora_kegiatan(col):
    """
    CONCENTRIC curved East gallery hugging the exact main Alun-Alun circle (0, -1.5)!
    Deep solid stone foundations descend cleanly into the cliff rock (Z = -1.2 -> top).
    4 distinct sculpted monuments spaced symmetrically around the arc + 2 tidy expansion slots
    at the North & South ends ready for future Majastic projects!
    """
    cx0, cy0, z0 = 0.0, -1.5, 3.78
    g = bpy.data.objects.new("MONUMENT_Agora_Kegiatan", None)
    g.location = (cx0, cy0, 0.0)
    col.objects.link(g)

    def make_arc_tier(name, r_in, r_out, z_bot, z_top, deg_start, deg_end, segs, mat):
        bm = bmesh.new()
        a0, a1 = math.radians(deg_start), math.radians(deg_end)
        vo0, vo1, vi0, vi1 = [], [], [], []
        for i in range(segs + 1):
            a = a0 + (i / segs) * (a1 - a0)
            ca, sa = math.cos(a), math.sin(a)
            vo0.append(bm.verts.new((ca * r_out, sa * r_out, z_bot)))
            vo1.append(bm.verts.new((ca * r_out, sa * r_out, z_top)))
            vi0.append(bm.verts.new((ca * r_in, sa * r_in, z_bot)))
            vi1.append(bm.verts.new((ca * r_in, sa * r_in, z_top)))
        for i in range(segs):
            bm.faces.new([vo0[i], vo0[i + 1], vo1[i + 1], vo1[i]])
            bm.faces.new([vi0[i + 1], vi0[i], vi1[i], vi1[i + 1]])
            bm.faces.new([vo1[i], vo1[i + 1], vi1[i + 1], vi1[i]])
            bm.faces.new([vi0[i], vi0[i + 1], vo0[i + 1], vo0[i]])
        bm.faces.new([vi0[0], vo0[0], vo1[0], vi1[0]])
        bm.faces.new([vo0[-1], vi0[-1], vi1[-1], vo1[-1]])
        o = finish(name, bm, mat, col)
        o.parent = g
        return o

    # Concentric stepped stone amphitheater arc rooted straight down into cliff (z_bot = -1.2!)
    make_arc_tier("Agora_Step_Low", 14.0, 16.0, z0 - 0.6, z0 + 0.52, -62, 62, 24, MATS["M_Marble_Warm"])
    make_arc_tier("Agora_Deck_Main", 15.8, 25.0, -1.2, z0 + 1.05, -62, 62, 28, MATS["M_Marble_White"])
    # Solid dark basalt outer parapet rim wrapping the arc edge cleanly
    make_arc_tier("Agora_OuterRim", 24.4, 25.2, z0 + 1.02, z0 + 1.65, -62, 62, 28, MATS["M_Basalt_Cut"])

    deck_z = z0 + 1.05
    r_mon = 20.6  # Radial centerline where all 4 monuments + 2 expansion slots sit neatly!

    def place_on_arc(deg):
        a = math.radians(deg)
        x, y = math.cos(a) * r_mon, math.sin(a) * r_mon
        # Face directly inward toward the Oracle Mirror Pool (0, -1.5)
        rot_inward = a + math.pi * 0.5
        return (x, y, deck_z), rot_inward

    def add_expansion_slot(name, deg):
        loc, rz = place_on_arc(deg)
        sg = bpy.data.objects.new(name, None)
        sg.location = loc
        sg.rotation_euler = (0, 0, rz)
        col.objects.link(sg)
        sg.parent = g
        add_box(f"{name}_Pad", (4.6, 3.8, 0.24), (0, 0, 0.12), MATS["M_Andesite"], col, parent=sg)
        add_box(f"{name}_Inset", (4.0, 3.2, 0.26), (0, 0, 0.13), MATS["M_Marble_Warm"], col, parent=sg)
        for sx in (-1.95, 1.95):
            for sy in (-1.55, 1.55):
                add_box(f"{name}_Pin_{sx:.1f}_{sy:.1f}", (0.28, 0.28, 0.34), (sx, sy, 0.22), MATS["M_Brass"], col, parent=sg)

    # Neat expansion slots at BOTH ends of the concentric arc for future activities!
    add_expansion_slot("SLOT_Kegiatan_North", 50)
    add_expansion_slot("SLOT_Kegiatan_South", -50)

    # 1) E-PKL: Pedimented Mini-Stoa (+28°)
    loc_ep, rz_ep = place_on_arc(28)
    ep = bpy.data.objects.new("PROJ_EPKL", None)
    ep.location = loc_ep
    ep.rotation_euler = (0, 0, rz_ep)
    col.objects.link(ep)
    ep.parent = g
    add_box("EP_Base", (5.2, 3.8, 0.48), (0, 0, 0.24), MATS["M_Marble_White"], col, parent=ep)
    for cx in (-1.9, -0.63, 0.63, 1.9):
        add_classical_column(f"EP_C_{cx:.2f}", (cx, 1.25, 0.48), 2.9, 0.15, col, parent=ep)
    add_box("EP_Core", (4.0, 1.85, 2.8), (0, -0.45, 1.88), MATS["M_Andesite"], col, parent=ep)
    add_box("EP_Glow", (1.65, 0.14, 1.65), (0, 0.50, 1.72), MATS["M_Sanctum_Warm"], col, bevel=0.0, parent=ep, vcol=False)
    add_curved_julang_roof("EP_Roof", 5.0, 3.6, 1.42, (0, 0, 3.38), MATS["M_Roof_TealBronze"], col, overhang=0.45, flare=0.5, parent=ep)

    # 2) Ekskul TEFA: Classical Circular Tholos / Domed Rotunda (+8°)
    loc_th, _ = place_on_arc(8)
    th = bpy.data.objects.new("PROJ_Ekskul_Tholos", None)
    th.location = loc_th
    col.objects.link(th)
    th.parent = g
    add_cyl("Th_Base", 2.9, 3.05, 0.48, 16, (0, 0, 0.24), MATS["M_Marble_White"], col, parent=th)
    for k in range(8):
        a = k * math.pi * 0.25
        add_classical_column(f"Th_Col_{k}", (math.cos(a) * 2.3, math.sin(a) * 2.3, 0.48), 2.85, 0.14, col, parent=th)
    add_cyl("Th_Core", 1.25, 1.25, 2.65, 12, (0, 0, 1.80), MATS["M_Sanctum_Warm"], col, parent=th, vcol=False)
    add_cyl("Th_Ring", 2.72, 2.72, 0.36, 16, (0, 0, 3.48), MATS["M_Marble_White"], col, parent=th)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=2.62)
    for v in list(bm.verts):
        if v.co.z < -0.05:
            bm.verts.remove(v)
    dome = finish("Th_Dome", bm, MATS["M_Roof_TealBronze"], col, smooth=True)
    dome.location = (0, 0, 3.64)
    dome.parent = th
    add_cyl("Th_Fin", 0.16, 0.02, 1.15, 6, (0, 0, 6.65), MATS["M_Brass"], col, parent=th)

    # 3) Majastic Sentry: Observatory Spire with Armillary Brass Rings (-12°)
    loc_se, _ = place_on_arc(-12)
    se = bpy.data.objects.new("PROJ_Sentry_Spire", None)
    se.location = loc_se
    col.objects.link(se)
    se.parent = g
    add_cyl("Se_Base", 2.35, 1.95, 1.25, 8, (0, 0, 0.62), MATS["M_Basalt_Cut"], col, parent=se)
    add_cyl("Se_Shaft", 1.4, 0.94, 5.4, 8, (0, 0, 3.9), MATS["M_Marble_Warm"], col, parent=se)
    add_ring("Se_Orb1", 2.15, 2.0, 0.10, 28, (0, 0, 7.0), MATS["M_Brass"], col, rot=(0.45, 0.25, 0), parent=se)
    add_ring("Se_Orb2", 1.70, 1.58, 0.08, 28, (0, 0, 7.0), MATS["M_Arcane_Seal"], col, rot=(-0.55, -0.35, 0.2), parent=se, vcol=False)
    add_cyl("Se_Core", 0.48, 0.04, 1.28, 6, (0, 0, 7.3), MATS["M_Crystal_Pearl"], col, parent=se, vcol=False)

    # 4) Kalawarsa: Tiered Nusantara Meru Forge Shrine (-32°)
    loc_ka, rz_ka = place_on_arc(-32)
    ka = bpy.data.objects.new("PROJ_Kalawarsa_Shrine", None)
    ka.location = loc_ka
    ka.rotation_euler = (0, 0, rz_ka)
    col.objects.link(ka)
    ka.parent = g
    add_box("Ka_Base", (5.2, 4.4, 0.65), (0, 0, 0.32), MATS["M_Basalt_Cut"], col, parent=ka)
    add_box("Ka_Body", (3.8, 3.2, 2.6), (0, 0, 1.95), MATS["M_Andesite"], col, parent=ka)
    add_box("Ka_Glow", (1.3, 0.14, 1.85), (0, 1.62, 1.65), MATS["M_Fire_Gold"], col, bevel=0.0, parent=ka, vcol=False)
    add_curved_julang_roof("Ka_R1", 4.8, 4.0, 1.55, (0, 0, 3.25), MATS["M_Roof_ClayAged"], col, overhang=0.55, flare=0.65, parent=ka)
    add_curved_julang_roof("Ka_R2", 2.8, 2.4, 1.45, (0, 0, 4.65), MATS["M_Roof_ObsidianSlate"], col, overhang=0.35, flare=0.42, parent=ka)

    # Warm bronze braziers framing the concentric Agora arc entry
    for deg in (38, -3, -42):
        a = math.radians(deg)
        add_brazier(f"Agora_Braz_{deg}", (math.cos(a) * 15.0, cy0 + math.sin(a) * 15.0, z0 + 0.52), col, scale=0.68)


# ---------------------------------------------------------------------------
# 06. South-West Rocky Spur: Benteng Majastic Games (Spartan Cliffside Fortress!)
# ---------------------------------------------------------------------------

def build_spartan_games_keep(col):
    g = bpy.data.objects.new("MONUMENT_Benteng_Games", None)
    g.location = (-22.2, -17.8, 5.42)
    g.rotation_euler = (0, 0, -0.78)  # Commands the view over the Oracle & abyss!
    col.objects.link(g)

    add_cyl("Keep_Terrace", 9.6, 10.2, 0.68, 8, (0, 0, 0.34), MATS["M_Basalt_Cut"], col, parent=g)
    add_box("Keep_Main", (8.8, 6.4, 4.8), (0, -0.5, 3.08), MATS["M_Basalt_Cut"], col, bevel=0.06, parent=g)
    # Monumental arched fortress portal
    add_stone_arch_span("Keep_PortalArch", 4.6, 1.6, 4.2, 1.55, (0, 2.8, 0.68), MATS["M_Andesite"], col, segs=10, parent=g)
    add_box("Keep_PortalFire", (2.4, 0.16, 3.0), (0, 2.68, 2.18), MATS["M_Fire_Gold"], col, bevel=0.0, parent=g, vcol=False)
    # Twin flanking battered Spartan watchtowers
    for sx in (-4.8, 4.8):
        add_cyl(f"Keep_Tw_{sx:.1f}", 1.95, 1.55, 6.8, 8, (sx, 1.6, 4.08), MATS["M_Basalt_Cut"], col, parent=g)
        add_cyl(f"Keep_TwCap_{sx:.1f}", 2.15, 0.14, 2.2, 8, (sx, 1.6, 8.55), MATS["M_Roof_ClayAged"], col, parent=g)
        add_cyl(f"Keep_TwB_{sx:.1f}", 1.78, 1.78, 0.16, 8, (sx, 1.6, 7.25), MATS["M_Brass"], col, parent=g)
    add_curved_julang_roof("Keep_R1", 9.6, 7.0, 2.2, (0, -0.5, 5.45), MATS["M_Roof_ClayAged"], col, overhang=0.72, flare=0.82, parent=g)
    add_curved_julang_roof("Keep_R2", 5.6, 4.2, 1.85, (0, -0.5, 7.35), MATS["M_Roof_ObsidianSlate"], col, overhang=0.45, flare=0.55, parent=g)
    add_brazier("Keep_Braz_L", (-22.8, -12.6, 6.1), col, scale=0.95)
    add_brazier("Keep_Braz_R", (-16.8, -15.6, 6.1), col, scale=0.95)


# ---------------------------------------------------------------------------
# 07. North Forecourt Island: Serambi Warga (Tim Majastic Cloister — NO Suburban Grid!)
# ---------------------------------------------------------------------------

def build_forecourt_team_cloister(col):
    """Expanded living village island: 3 distinct Web artisan villas + 8 distinct Game residences!"""
    z0 = 1.25
    CF_Y = 55.5

    # Broad elliptical stone village terrace rooted solidly into the expanded cliff island!
    def make_oval_slab(nm, rx, ry, h, z_c, segs, mat):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=1.0, radius2=0.97, depth=h)
        for v in bm.verts:
            v.co.x *= rx
            v.co.y *= ry
        o = finish(nm, bm, mat, col, vcol=True)
        o.location = (0, CF_Y, z_c)
        return o

    make_oval_slab("Forecourt_Cap", 27.6, 13.0, 0.72, z0 - 0.08, 28, MATS["M_Basalt_Cut"])
    make_oval_slab("Forecourt_Marble", 26.6, 12.2, 0.22, z0 + 0.30, 28, MATS["M_Marble_Warm"])

    # Grand Arrival Split Candi Bentar at North Rim of expanded village island
    add_candi_bentar("Portal_Arrival_North", (0, CF_Y + 11.2, z0 + 0.38), 1.08, col)

    # Central stone promenade mirror pond connecting North Gate straight toward the Chasm Bridge
    add_box("Forecourt_PoolRim", (5.8, 10.6, 0.24), (0, CF_Y + 0.3, z0 + 0.44), MATS["M_Marble_White"], col)
    add_box("Forecourt_PoolWater", (5.0, 9.8, 0.26), (0, CF_Y + 0.3, z0 + 0.46), MATS["M_Mirror_Pool"], col, bevel=0.0, vcol=False)
    for sx in (-3.6, 3.6):
        add_brazier(f"Village_Braz_{sx:.1f}", (sx, CF_Y - 5.0, z0 + 0.44), col, scale=0.68)
        add_brazier(f"Village_BrazN_{sx:.1f}", (sx, CF_Y + 5.8, z0 + 0.44), col, scale=0.68)

    # Helper to craft varied Nusantara-Athenian residences (distinct roofs, silhouettes & glows!)
    def build_residence(name, parent, loc, rot_z, style, roof_mat, glow_mat):
        rg = bpy.data.objects.new(name, None)
        rg.location = loc
        rg.rotation_euler = (0, 0, rot_z)
        col.objects.link(rg)
        rg.parent = parent

        if style == "founder_villa":
            # Two-story elevated stone villa with arched portico & corner lantern turret (Adri!)
            add_box(f"{name}_Base", (5.8, 4.4, 0.55), (0, 0, 0.27), MATS["M_Marble_White"], col, parent=rg)
            add_box(f"{name}_Lower", (4.6, 3.4, 2.3), (0, -0.2, 1.7), MATS["M_Basalt_Cut"], col, parent=rg)
            add_box(f"{name}_Upper", (4.0, 2.9, 1.9), (0, -0.2, 3.8), MATS["M_Andesite"], col, parent=rg)
            for cx in (-1.7, 0.0, 1.7):
                add_classical_column(f"{name}_C_{cx:.1f}", (cx, 1.85, 0.55), 2.25, 0.14, col, parent=rg)
            add_box(f"{name}_GlowF", (1.6, 0.14, 1.5), (0, 1.52, 1.55), glow_mat, col, bevel=0.0, parent=rg, vcol=False)
            add_box(f"{name}_GlowU", (1.2, 0.14, 1.0), (0, 1.28, 3.85), glow_mat, col, bevel=0.0, parent=rg, vcol=False)
            add_curved_julang_roof(f"{name}_R1", 5.2, 3.8, 1.35, (0, -0.1, 4.75), roof_mat, col, overhang=0.55, flare=0.62, parent=rg)
            # Corner skylight lantern turret
            add_cyl(f"{name}_Tur", 0.72, 0.62, 3.9, 6, (2.4, -0.8, 2.5), MATS["M_Marble_Warm"], col, parent=rg)
            add_cyl(f"{name}_TurGlow", 0.42, 0.42, 0.8, 6, (2.4, -0.8, 4.65), glow_mat, col, parent=rg, vcol=False)
            add_cyl(f"{name}_TurCap", 0.85, 0.08, 1.15, 6, (2.4, -0.8, 5.45), MATS["M_Brass"], col, parent=rg)
        elif style == "courtyard_pavilion":
            # Wide graceful veranda pavilion house (Nova!)
            add_box(f"{name}_Base", (5.4, 4.0, 0.45), (0, 0, 0.22), MATS["M_Marble_White"], col, parent=rg)
            add_box(f"{name}_Body", (4.0, 2.6, 2.25), (0, -0.35, 1.58), MATS["M_Andesite"], col, parent=rg)
            for cx in (-1.9, -0.63, 0.63, 1.9):
                add_classical_column(f"{name}_C_{cx:.2f}", (cx, 1.45, 0.45), 2.25, 0.13, col, parent=rg)
            add_box(f"{name}_Glow", (1.45, 0.14, 1.45), (0, 0.98, 1.48), glow_mat, col, bevel=0.0, parent=rg, vcol=False)
            add_curved_julang_roof(f"{name}_R", 5.2, 3.8, 1.55, (0, 0.0, 2.72), roof_mat, col, overhang=0.52, flare=0.60, parent=rg)
        elif style == "domed_atelier":
            # Circular octagonal studio cottage with dome skylight (Febian!)
            add_cyl(f"{name}_Base", 2.45, 2.60, 0.42, 8, (0, 0, 0.21), MATS["M_Marble_White"], col, parent=rg)
            add_cyl(f"{name}_Wall", 1.95, 1.90, 2.15, 8, (0, 0, 1.50), MATS["M_Andesite"], col, parent=rg)
            add_cyl(f"{name}_Win", 1.40, 1.40, 0.72, 8, (0, 0, 1.65), glow_mat, col, parent=rg, vcol=False)
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=2.12)
            for v in list(bm.verts):
                if v.co.z < -0.05:
                    bm.verts.remove(v)
            dm = finish(f"{name}_Dome", bm, roof_mat, col, smooth=True)
            dm.location = (0, 0, 2.60)
            dm.parent = rg
            add_cyl(f"{name}_Fin", 0.12, 0.02, 0.78, 6, (0, 0, 4.95), MATS["M_Brass"], col, parent=rg)
        elif style == "coder_tower":
            # Tall slender slate-roofed Programmer cottage with cyan arcane lantern
            add_box(f"{name}_Base", (2.8, 2.8, 0.40), (0, 0, 0.20), MATS["M_Marble_Warm"], col, parent=rg)
            add_box(f"{name}_Body", (2.2, 2.2, 2.95), (0, 0, 1.88), MATS["M_Basalt_Cut"], col, parent=rg)
            add_box(f"{name}_Glow", (0.72, 0.14, 1.15), (0, 1.12, 2.20), MATS["M_Arcane_Seal"], col, bevel=0.0, parent=rg, vcol=False)
            add_curved_julang_roof(f"{name}_R1", 2.8, 2.8, 1.25, (0, 0, 3.35), roof_mat, col, overhang=0.35, flare=0.40, parent=rg)
            add_cyl(f"{name}_Fin", 0.10, 0.02, 0.62, 6, (0, 0, 4.82), MATS["M_Brass"], col, parent=rg)
        elif style == "story_lodge":
            # Long graceful Story Keeper lodge with curved Julang roof & warm amber porch
            add_box(f"{name}_Base", (3.8, 2.6, 0.38), (0, 0, 0.19), MATS["M_Marble_White"], col, parent=rg)
            add_box(f"{name}_Body", (3.2, 2.0, 1.85), (0, 0, 1.30), MATS["M_Andesite"], col, parent=rg)
            add_box(f"{name}_Glow", (1.25, 0.14, 1.05), (0, 1.02, 1.25), glow_mat, col, bevel=0.0, parent=rg, vcol=False)
            add_curved_julang_roof(f"{name}_R", 3.8, 2.6, 1.35, (0, 0, 2.24), roof_mat, col, overhang=0.45, flare=0.52, parent=rg)
        else:
            # Compact tiered World Designer cottage
            add_box(f"{name}_Base", (3.1, 2.7, 0.42), (0, 0, 0.21), MATS["M_Marble_Warm"], col, parent=rg)
            add_box(f"{name}_Body", (2.4, 2.1, 1.85), (0, 0, 1.34), MATS["M_Andesite"], col, parent=rg)
            add_box(f"{name}_Glow", (0.85, 0.14, 1.05), (0, 1.07, 1.25), glow_mat, col, bevel=0.0, parent=rg, vcol=False)
            add_curved_julang_roof(f"{name}_R1", 2.9, 2.5, 1.05, (0, 0, 2.28), roof_mat, col, overhang=0.36, flare=0.38, parent=rg)
            add_curved_julang_roof(f"{name}_R2", 1.7, 1.5, 0.90, (0, 0, 3.20), MATS["M_Roof_ObsidianSlate"], col, overhang=0.22, flare=0.24, parent=rg)

    # WEST VILLAGE QUARTER — 3 Distinct Artisan Villas (MONUMENT_Team_Web: Adri, Nova, Febian)
    g_web = bpy.data.objects.new("MONUMENT_Team_Web", None)
    g_web.location = (-13.6, CF_Y + 0.2, z0 + 0.38)
    col.objects.link(g_web)
    build_residence("Villa_Adri", g_web, (-2.8, 3.4, 0), -math.pi * 0.35, "founder_villa", MATS["M_Roof_TealBronze"], MATS["M_Sanctum_Warm"])
    build_residence("Villa_Nova", g_web, (2.6, 0.0, 0), -math.pi * 0.50, "courtyard_pavilion", MATS["M_Roof_ObsidianSlate"], MATS["M_Sanctum_Warm"])
    build_residence("Villa_Febian", g_web, (-3.0, -4.2, 0), -math.pi * 0.65, "domed_atelier", MATS["M_Roof_TealBronze"], MATS["M_Sanctum_Warm"])

    # EAST VILLAGE QUARTER — 8 Distinct Residences in 2 organic curved tiers (MONUMENT_Team_Game: Kalawarsa)
    g_game = bpy.data.objects.new("MONUMENT_Team_Game", None)
    g_game.location = (13.8, CF_Y + 0.2, z0 + 0.38)
    col.objects.link(g_game)
    game_homes = [
        # Inner tier (facing mirror pond)
        ("Home_Prog_1", (-3.8, 4.8, 0), math.pi * 0.32, "coder_tower", MATS["M_Roof_ObsidianSlate"]),
        ("Home_Story_1", (-4.4, 0.2, 0), math.pi * 0.50, "story_lodge", MATS["M_Roof_ClayAged"]),
        ("Home_Prog_2", (-3.4, -4.6, 0), math.pi * 0.68, "coder_tower", MATS["M_Roof_ObsidianSlate"]),
        # Outer crescent tier (stepped slightly up on low plinth visual richness!)
        ("Home_World_1", (1.8, 5.4, 0), math.pi * 0.26, "world_cottage", MATS["M_Roof_ClayAged"]),
        ("Home_Story_2", (2.8, 1.4, 0), math.pi * 0.44, "story_lodge", MATS["M_Roof_ClayAged"]),
        ("Home_World_2", (6.8, -0.4, 0), math.pi * 0.52, "world_cottage", MATS["M_Roof_TealBronze"]),
        ("Home_Prog_3", (2.4, -3.2, 0), math.pi * 0.58, "coder_tower", MATS["M_Roof_ObsidianSlate"]),
        ("Home_World_3", (1.2, -6.4, 0), math.pi * 0.72, "world_cottage", MATS["M_Roof_ClayAged"]),
    ]
    for hn, hloc, hrot, hstyle, hroof in game_homes:
        build_residence(hn, g_game, hloc, hrot, hstyle, hroof, MATS["M_Sanctum_Warm"])


# ---------------------------------------------------------------------------
# 08. Artistic Wind-Swept Mountain Pines & Cinema-Grade Lighting
# ---------------------------------------------------------------------------

def build_foliage_and_lighting(col):
    # Strictly curated sculpted pines framing key viewpoints — ZERO clutter, ZERO clipping!
    pines = [
        (-13.2, -29.0, 9.0, 1.15, 1), (13.2, -29.0, 9.0, 1.15, 2),
        (-11.8, -44.5, 9.2, 1.25, 3), (11.8, -44.5, 9.2, 1.25, 4),
        (-18.5, 14.5, 3.72, 1.05, 5), (-22.2, -5.2, 3.72, 1.05, 6),
        (-22.5, 47.8, 1.55, 1.05, 7), (23.5, 47.8, 1.55, 1.05, 8),
        (-21.5, 63.5, 1.55, 1.12, 9), (22.0, 63.5, 1.55, 1.12, 10),
    ]
    for i, (px, py, pz, sc, sd) in enumerate(pines):
        add_sculpted_pine(f"Pine_{i}", (px, py, pz), sc, col, seed=sd)

    # Cinema-Grade Twilight Night Sky & Dramatic Rim/Warm-Sanctuary Lighting
    scene = bpy.context.scene
    world = scene.world or bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.012, 0.020, 0.042, 1.0)
        bg.inputs["Strength"].default_value = 0.65

    # Crisp cool silver-blue moonlight key casting sculpted depth across cliffs & white marble
    sun1 = bpy.data.lights.new("Moon_Key", type="SUN")
    sun1.color = (0.68, 0.83, 1.0)
    sun1.energy = 1.95
    sun1.angle = math.radians(2.0)
    s1 = bpy.data.objects.new("Moon_Key", sun1)
    s1.rotation_euler = Euler((math.radians(42), math.radians(-18), math.radians(38)), "XYZ")
    col.objects.link(s1)

    # Subtle golden horizon backlight rim catching roof silhouettes & waterfalls
    sun2 = bpy.data.lights.new("Dusk_Rim", type="SUN")
    sun2.color = (1.0, 0.78, 0.50)
    sun2.energy = 0.55
    s2 = bpy.data.objects.new("Dusk_Rim", sun2)
    s2.rotation_euler = Euler((math.radians(68), math.radians(10), math.radians(-145)), "XYZ")
    col.objects.link(s2)

    # Warm sanctuary practical pools vs cool waterfall/oracle luminescence
    for nm, loc, clr, en, rad in [
        ("L_Keraton_Warm", (0, -33.0, 14.5), (1.0, 0.72, 0.34), 1200, 3.2),
        ("L_Logo_Rim", (0, -32.5, 25.5), (0.85, 0.94, 1.0), 750, 2.5),
        ("L_Oracle_Pool", (0, -1.5, 8.2), (0.38, 0.90, 1.0), 720, 2.4),
        ("L_Agora_Warm", (18.5, -1.5, 9.0), (1.0, 0.74, 0.38), 850, 2.8),
        ("L_Keep_Fire", (-21.0, -16.0, 10.5), (1.0, 0.52, 0.22), 780, 2.5),
        ("L_Forecourt", (0, 55.5, 7.5), (1.0, 0.74, 0.38), 850, 3.0),
        ("L_Fall_W", (-32.0, -1.5, -6.0), (0.28, 0.78, 1.0), 900, 4.0),
        ("L_Fall_E", (32.0, -1.5, -6.0), (0.28, 0.78, 1.0), 900, 4.0),
    ]:
        ld = bpy.data.lights.new(nm, type="POINT")
        ld.color = clr
        ld.energy = en
        ld.shadow_soft_size = rad
        lo = bpy.data.objects.new(nm, ld)
        lo.location = loc
        col.objects.link(lo)

    def mk_cam(nm, loc, tgt, lens):
        cd = bpy.data.cameras.new(nm)
        cd.lens = lens
        cd.clip_start = 0.5
        cd.clip_end = 500.0
        co = bpy.data.objects.new(nm, cd)
        co.location = loc
        co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        col.objects.link(co)
        return co

    c_hero = mk_cam("CAM_Concept_Hero", (-54.0, 88.0, 40.0), (0.0, 1.0, 4.0), 30.0)
    mk_cam("CAM_Concept_Dramatic", (52.0, 54.0, 24.0), (0.0, -5.0, 6.0), 33.0)
    mk_cam("CAM_Concept_KeratonLogo", (-16.0, 6.0, 22.0), (0.0, -28.5, 20.5), 34.0)
    mk_cam("CAM_Concept_AgoraBridge", (-28.0, 44.0, 19.0), (2.0, 4.0, 4.5), 30.0)
    mk_cam("CAM_Concept_BridgeClose", (3.8, 43.8, 4.5), (0.0, 29.0, 3.1), 28.0)
    mk_cam("CAM_Concept_WaterfallClose", (46.0, 25.0, -4.5), (27.5, 9.5, -1.5), 32.0)
    mk_cam("CAM_Concept_Top", (0.0, 1.0, 105.0), (0.0, -1.5, 3.0), 32.0)
    scene.camera = c_hero


# ---------------------------------------------------------------------------
# 08b. Stage 2 Satellite Landmarks (Portal Majastic Web, Menara Kronik, Balai Kemitraan)
# ---------------------------------------------------------------------------

def build_stage2_satellite_monuments(col):
    # 1) NW Satellite Isle: MONUMENT_Portal_Web (Glowing Sapphire Stargate to Majastic Web!)
    add_sculpted_cliff_island("Cliff_Portal_Web", 9.6, 8.6, 2.2, 19.5, (-38.0, 28.0, 0.0), MATS["M_Cliff_Obsidian"], col, seed=501)
    g_pw = bpy.data.objects.new("MONUMENT_Portal_Web", None)
    g_pw.location = (-38.0, 28.0, 2.2)
    g_pw.rotation_euler = (0, 0, -0.52)  # Faces gracefully toward the hero viewer!
    col.objects.link(g_pw)
    add_cyl("PW_Base", 7.6, 8.0, 0.65, 12, (0, 0, 0.32), MATS["M_Basalt_Cut"], col, parent=g_pw)
    add_cyl("PW_Floor", 6.8, 6.8, 0.22, 12, (0, 0, 0.72), MATS["M_Marble_White"], col, parent=g_pw)
    # Twin sculpted basalt portal pylons + glowing vertical sapphire slits
    for sx in (-3.6, 3.6):
        add_box(f"PW_Pylon_{sx:.1f}", (1.65, 2.1, 7.2), (sx, 0, 4.4), MATS["M_Basalt_Cut"], col, bevel=0.05, parent=g_pw)
        add_box(f"PW_Glow_{sx:.1f}", (0.28, 2.18, 5.2), (sx, 0, 4.5), MATS["M_Arcane_Seal"], col, bevel=0.0, parent=g_pw, vcol=False)
        add_box(f"PW_Cap_{sx:.1f}", (2.1, 2.4, 0.45), (sx, 0, 8.15), MATS["M_Brass"], col, bevel=0.03, parent=g_pw)
    # Monumental concentric portal gateway rings (outer brass + inner animated glowing ring!)
    add_ring("PW_OuterArch", 3.65, 3.22, 0.42, 36, (0, 0, 5.2), MATS["M_Brass"], col, rot=(math.pi * 0.5, 0, 0), parent=g_pw)
    add_ring("Portal_Web_Ring", 3.05, 2.82, 0.24, 36, (0, 0, 5.2), MATS["M_Arcane_Seal"], col, rot=(math.pi * 0.5, 0.14, 0), parent=g_pw, vcol=False)
    add_cyl("PW_Keystone", 0.58, 0.04, 1.55, 6, (0, 0, 9.4), MATS["M_Crystal_Pearl"], col, parent=g_pw, vcol=False)
    add_brazier("PW_Braz_L", (-35.2, 31.8, 3.0), col, scale=0.68)
    add_brazier("PW_Braz_R", (-41.5, 29.8, 3.0), col, scale=0.68)

    # 2) SE Elevated Spur: MONUMENT_Kronik_Tower (Tiered Archive & Devlog Observatory Spire!)
    add_sculpted_cliff_island("Cliff_Kronik_Tower", 10.2, 9.4, 5.4, 21.5, (36.5, -24.5, 0.0), MATS["M_Cliff_Obsidian"], col, seed=517)
    g_kr = bpy.data.objects.new("MONUMENT_Kronik_Tower", None)
    g_kr.location = (36.5, -24.5, 5.4)
    g_kr.rotation_euler = (0, 0, 0.58)
    col.objects.link(g_kr)
    add_cyl("KR_Base", 7.8, 8.2, 0.72, 8, (0, 0, 0.36), MATS["M_Basalt_Cut"], col, parent=g_kr)
    add_cyl("KR_Plinth", 6.2, 5.8, 1.15, 8, (0, 0, 1.28), MATS["M_Marble_Warm"], col, parent=g_kr)
    add_cyl("KR_Shaft", 4.4, 3.6, 5.6, 8, (0, 0, 4.65), MATS["M_Andesite"], col, parent=g_kr)
    # Glowing archive lantern colonnade tier
    for k in range(8):
        a = k * math.pi * 0.25
        add_classical_column(f"KR_Col_{k}", (math.cos(a) * 3.55, math.sin(a) * 3.55, 7.45), 2.8, 0.16, col, parent=g_kr)
    add_cyl("KR_LanternCore", 2.1, 2.1, 2.6, 8, (0, 0, 8.85), MATS["M_Sanctum_Warm"], col, parent=g_kr, vcol=False)
    add_cyl("KR_Belt", 4.1, 4.1, 0.28, 8, (0, 0, 7.45), MATS["M_Brass"], col, parent=g_kr)
    add_curved_julang_roof("KR_Roof1", 7.6, 7.6, 2.4, (0, 0, 10.25), MATS["M_Roof_ObsidianSlate"], col, overhang=0.65, flare=0.72, parent=g_kr)
    add_curved_julang_roof("KR_Roof2", 4.4, 4.4, 1.9, (0, 0, 12.45), MATS["M_Roof_ClayAged"], col, overhang=0.40, flare=0.48, parent=g_kr)
    add_cyl("KR_Spire", 0.34, 0.03, 2.1, 6, (0, 0, 14.95), MATS["M_Crystal_Pearl"], col, parent=g_kr, vcol=False)

    # 3) NE Satellite Isle: MONUMENT_Balai_Kemitraan (Open-Air Partners & Community Courtyard!)
    add_sculpted_cliff_island("Cliff_Balai_Kemitraan", 9.8, 8.6, 2.4, 19.5, (38.5, 29.0, 0.0), MATS["M_Cliff_Obsidian"], col, seed=533)
    g_km = bpy.data.objects.new("MONUMENT_Balai_Kemitraan", None)
    g_km.location = (38.5, 29.0, 2.4)
    g_km.rotation_euler = (0, 0, 0.48)
    col.objects.link(g_km)
    add_cyl("KM_Base", 7.8, 8.2, 0.68, 12, (0, 0, 0.34), MATS["M_Basalt_Cut"], col, parent=g_km)
    add_cyl("KM_Marble", 7.0, 7.0, 0.22, 12, (0, 0, 0.76), MATS["M_Marble_White"], col, parent=g_km)
    # Welcoming Nusantara-Athenian courtyard pavilion with 6 columns & warm central hearth
    add_box("KM_Deck", (8.6, 5.8, 0.42), (0, -0.4, 1.05), MATS["M_Marble_Warm"], col, parent=g_km)
    for cx in (-3.2, 0.0, 3.2):
        add_classical_column(f"KM_CF_{cx:.1f}", (cx, 1.9, 1.26), 3.6, 0.20, col, parent=g_km)
        add_classical_column(f"KM_CB_{cx:.1f}", (cx, -2.5, 1.26), 3.6, 0.20, col, parent=g_km)
    add_box("KM_Hearth", (2.6, 1.8, 2.6), (0, -0.4, 2.55), MATS["M_Andesite"], col, parent=g_km)
    add_box("KM_Glow", (1.6, 1.9, 1.6), (0, -0.4, 2.65), MATS["M_Sanctum_Warm"], col, bevel=0.0, parent=g_km, vcol=False)
    add_box("KM_Entab", (8.2, 5.4, 0.48), (0, -0.3, 5.10), MATS["M_Marble_White"], col, parent=g_km)
    add_curved_julang_roof("KM_Roof", 8.6, 5.8, 2.1, (0, -0.3, 5.35), MATS["M_Roof_TealBronze"], col, overhang=0.65, flare=0.72, parent=g_km)
    # Sculpted stone-and-brass crest medallion seated solidly atop the roof ridge holding the inlaid SMKN 1 Majalengka emblem!
    add_box("KM_Crest_Base", (2.6, 0.95, 0.90), (0, -0.3, 7.25), MATS["M_Basalt_Cut"], col, bevel=0.04, parent=g_km)
    add_cyl("KM_Crest_Disc", 1.72, 1.72, 0.44, 16, (0, -0.3, 8.95), MATS["M_Basalt_Cut"], col, rot=(math.pi * 0.5, 0, 0), parent=g_km)
    add_ring("KM_Crest_BrassRim", 1.84, 1.66, 0.50, 24, (0, -0.3, 8.95), MATS["M_Brass"], col, rot=(math.pi * 0.5, 0, 0), parent=g_km)
    add_cyl("KM_Crest_Finial", 0.24, 0.03, 0.95, 6, (0, -0.3, 11.15), MATS["M_Brass"], col, parent=g_km)
    smk_anchor = bpy.data.objects.new("ANCHOR_SMK_Emblem", None)
    smk_anchor.location = (0, -0.3, 8.95)
    col.objects.link(smk_anchor)
    smk_anchor.parent = g_km
    add_brazier("KM_Braz_L", (35.5, 32.8, 3.2), col, scale=0.68)
    add_brazier("KM_Braz_R", (41.8, 30.8, 3.2), col, scale=0.68)

    # 4) North Sky-Harbor Pier (MONUMENT_Sky_Harbor) right in front of Portal_Arrival_North!
    # Connects cleanly from Forecourt_Marble North rim (Y=67.7, Z=1.66) via a pillared stone gangway.
    add_sculpted_cliff_island("Cliff_Sky_Harbor", 12.2, 6.8, 1.15, 17.5, (0.0, 81.5, 0.0), MATS["M_Cliff_Obsidian"], col, seed=557)

    # Short grand stone gangway linking Forecourt_Marble (Y=67.7) to Sky Harbor deck (Y=75.0)
    add_box("Harbor_Gangway_Deck", (5.4, 8.2, 0.36), (0.0, 71.3, 1.48), MATS["M_Marble_White"], col, bevel=0.03)
    add_box("Harbor_Gangway_Sub", (5.8, 8.0, 0.72), (0.0, 71.3, 0.96), MATS["M_Basalt_Cut"], col, bevel=0.04)
    for pi, py in enumerate((69.4, 73.2)):
        add_box(f"Harbor_Gangway_Pier_{pi}", (5.6, 1.1, 8.6), (0.0, py, -3.4), MATS["M_Basalt_Cut"], col, bevel=0.04)
    for sx in (-2.55, 2.55):
        add_box(f"Harbor_Gangway_Bal_{sx:.1f}", (0.36, 8.2, 0.76), (sx, 71.3, 1.98), MATS["M_Marble_Warm"], col, bevel=0.02)
        add_box(f"Harbor_Gangway_Cap_{sx:.1f}", (0.44, 8.3, 0.10), (sx, 71.3, 2.40), MATS["M_Brass"], col, bevel=0.01)

    g_sh = bpy.data.objects.new("MONUMENT_Sky_Harbor", None)
    g_sh.location = (0.0, 81.5, 1.15)
    col.objects.link(g_sh)

    # Broad stepped stone landing quay + compass rose medallion
    def make_harbor_oval(nm, rx, ry, h, z_c, segs, mat):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=1.0, radius2=0.98, depth=h)
        for v in bm.verts:
            v.co.x *= rx
            v.co.y *= ry
        o = finish(nm, bm, mat, col, vcol=True)
        o.location = (0.0, 0.0, z_c)
        o.parent = g_sh
        return o

    make_harbor_oval("SH_Base", 11.4, 6.2, 0.56, 0.18, 24, MATS["M_Basalt_Cut"])
    make_harbor_oval("SH_Marble", 10.6, 5.5, 0.20, 0.44, 24, MATS["M_Marble_Warm"])
    add_ring("SH_CompassOuter", 3.1, 2.86, 0.08, 32, (0.0, -1.6, 0.56), MATS["M_Brass"], col, parent=g_sh)
    add_ring("SH_CompassGlow", 2.4, 2.28, 0.06, 32, (0.0, -1.6, 0.57), MATS["M_Arcane_Seal"], col, parent=g_sh, vcol=False)
    add_cyl("SH_CompassCore", 0.55, 0.55, 0.10, 8, (0.0, -1.6, 0.58), MATS["M_Marble_White"], col, parent=g_sh)

    # Twin cantilevered Teak & Brass Sky-Ship Mooring Fingers extending West & East!
    for side in (-1, 1):
        add_box(f"SH_PierDeck_{side}", (7.6, 3.0, 0.28), (side * 12.2, 0.4, 0.36), MATS["M_Teak"], col, bevel=0.03, parent=g_sh)
        add_box(f"SH_PierTrim_{side}", (7.7, 3.16, 0.10), (side * 12.2, 0.4, 0.20), MATS["M_Brass"], col, bevel=0.02, parent=g_sh)
        # Diagonal basalt/brass support struts bracing the mooring deck into the cliff
        add_box(f"SH_PierStrut_{side}", (0.55, 0.65, 5.4), (side * 11.4, 0.4, -1.75), MATS["M_Basalt_Cut"], col, rot=(0, -side * 0.52, 0), bevel=0.02, parent=g_sh)
        # Mooring bollards & pier signal lanterns along each jetty
        for bx in (side * 10.6, side * 13.4, side * 15.5):
            for by in (-0.95, 1.75):
                add_cyl(f"SH_Bollard_{side}_{bx:.1f}_{by:.1f}", 0.20, 0.16, 0.72, 6, (bx, by, 0.84), MATS["M_Brass"], col, parent=g_sh)
        add_cyl(f"SH_LanternPost_{side}", 0.16, 0.10, 2.75, 6, (side * 15.6, 0.4, 1.82), MATS["M_Basalt_Cut"], col, parent=g_sh)
        add_cyl(f"SH_LanternGlow_{side}", 0.30, 0.30, 0.60, 6, (side * 15.6, 0.4, 3.30), MATS["M_Fire_Gold"], col, parent=g_sh, vcol=False)
        add_cyl(f"SH_LanternCap_{side}", 0.46, 0.06, 0.45, 6, (side * 15.6, 0.4, 3.78), MATS["M_Roof_ObsidianSlate"], col, parent=g_sh)

    # West Flank: Harbor Beacon Lighthouse (guiding incoming sky-ships through the cloud sea!)
    add_cyl("SH_BeaconBase", 2.05, 1.72, 1.15, 8, (-6.8, 1.7, 1.08), MATS["M_Basalt_Cut"], col, parent=g_sh)
    add_cyl("SH_BeaconShaft", 1.38, 1.02, 5.2, 8, (-6.8, 1.7, 4.20), MATS["M_Marble_White"], col, parent=g_sh)
    add_cyl("SH_BeaconBelt", 1.24, 1.24, 0.20, 8, (-6.8, 1.7, 6.80), MATS["M_Brass"], col, parent=g_sh)
    add_cyl("SH_BeaconGlow", 0.78, 0.78, 1.45, 8, (-6.8, 1.7, 7.60), MATS["M_Fire_Gold"], col, parent=g_sh, vcol=False)
    for k in range(4):
        a = k * math.pi * 0.5 + math.pi * 0.25
        add_cyl(f"SH_BeaconBar_{k}", 0.10, 0.10, 1.65, 6, (-6.8 + math.cos(a) * 0.96, 1.7 + math.sin(a) * 0.96, 7.60), MATS["M_Brass"], col, parent=g_sh)
    add_cyl("SH_BeaconRoof", 1.48, 0.10, 1.85, 8, (-6.8, 1.7, 9.25), MATS["M_Roof_ObsidianSlate"], col, parent=g_sh)
    add_cyl("SH_BeaconCrystal", 0.26, 0.03, 0.95, 6, (-6.8, 1.7, 10.60), MATS["M_Arcane_Seal"], col, parent=g_sh, vcol=False)

    # East Flank: Harbor Master Pavilion (Kantor Syahbandar Armada Teknologi!)
    add_box("SH_PavBase", (5.4, 3.8, 0.36), (6.4, 1.6, 0.68), MATS["M_Marble_White"], col, parent=g_sh)
    for cx in (4.3, 8.5):
        for cy in (0.15, 3.05):
            add_classical_column(f"SH_PavCol_{cx:.1f}_{cy:.1f}", (cx, cy, 0.86), 2.9, 0.16, col, parent=g_sh)
    add_box("SH_PavDesk", (2.4, 1.4, 1.55), (6.4, 1.9, 1.62), MATS["M_Andesite"], col, parent=g_sh)
    add_box("SH_PavGlow", (1.2, 1.46, 1.0), (6.4, 1.9, 1.72), MATS["M_Sanctum_Warm"], col, bevel=0.0, parent=g_sh, vcol=False)
    add_curved_julang_roof("SH_PavRoof", 5.6, 4.0, 1.55, (6.4, 1.6, 3.82), MATS["M_Roof_TealBronze"], col, overhang=0.52, flare=0.60, parent=g_sh)

    # Ornaments: Stacked teak & brass cargo crates + rolled sail bundles + arrival braziers!
    for nm, loc, sz, rotz in (
        ("SH_Crate1", (-4.1, 2.3, 0.94), (1.15, 0.95, 0.85), 0.25),
        ("SH_Crate2", (-3.1, 2.5, 0.82), (0.85, 0.80, 0.62), -0.18),
        ("SH_Crate3", (3.6, 2.9, 0.90), (1.05, 0.85, 0.78), 0.42),
        ("SH_Crate4", (3.8, 2.7, 1.52), (0.68, 0.62, 0.52), -0.22),
    ):
        add_box(nm, sz, loc, MATS["M_Teak"], col, rot=(0, 0, rotz), bevel=0.03, parent=g_sh)
        add_box(f"{nm}_Strap", (sz[0] + 0.05, sz[1] + 0.05, 0.08), loc, MATS["M_Brass"], col, rot=(0, 0, rotz), bevel=0.01, parent=g_sh)
    add_brazier("SH_Braz_W", (-3.4, 75.8, 1.62), col, scale=0.72)
    add_brazier("SH_Braz_E", (3.4, 75.8, 1.62), col, scale=0.72)
    # Front arched welcoming harbor bollards framing North ocean horizon
    add_brazier("SH_Braz_FW", (-3.6, 85.4, 1.62), col, scale=0.72)
    add_brazier("SH_Braz_FE", (3.6, 85.4, 1.62), col, scale=0.72)


# ---------------------------------------------------------------------------
# 09. Distant Floating Sky Archipelago (Massive World Depth, 0 Extra Draw Calls!)
# ---------------------------------------------------------------------------

def build_distant_archipelago(col):
    """
    8 monumental distant floating sky-islands framing the horizon behind & flanking
    the Acropolis so the sanctuary feels like the capital of a vast living sky realm!
    """
    # (name, x, y, top_z, rx, ry, depth, seed, feature)
    isles = [
        # 2 Grand Towering Mountain Spires far behind Keraton (South-West & South-East)
        ("Arch_Peak_SW", -78.0, -118.0, 24.0, 24.0, 19.0, 56.0, 401, "beacon_tower"),
        ("Arch_Peak_SE",  84.0, -126.0, 28.0, 26.0, 21.0, 62.0, 409, "beacon_tower"),
        # 2 Mid-Distance Waterfall Sky Crags flanking the rear horizon
        ("Arch_Fall_W",  -96.0,  -66.0, 15.0, 17.5, 14.5, 42.0, 419, "waterfall_ruin"),
        ("Arch_Fall_E",  102.0,  -72.0, 17.0, 18.5, 15.0, 44.0, 431, "waterfall_ruin"),
        # 2 Flanking Ancient Sanctuary Ruins (West & East wings)
        ("Arch_Ruin_W", -108.0,   -8.0,  9.0, 16.0, 13.0, 34.0, 443, "ancient_gate"),
        ("Arch_Ruin_E",  112.0,  -12.0, 10.5, 16.5, 13.5, 36.0, 457, "ancient_gate"),
        # 2 Outer Foreground Horizon Sentinels (framing the misty expanse)
        ("Arch_Sent_W",  -86.0,   42.0, -1.5, 11.5,  9.5, 24.0, 463, "obelisk"),
        ("Arch_Sent_E",   88.0,   38.0, -1.0, 12.0, 10.0, 25.0, 479, "obelisk"),
    ]

    for nm, ix, iy, iz, rx, ry, dp, sd, feat in isles:
        add_sculpted_cliff_island(nm, rx, ry, iz, dp, (ix, iy, 0.0), MATS["M_Cliff_Obsidian"], col, seed=sd)

        if feat == "beacon_tower":
            # Tall silhouetted ancient Nusantara watchtower with warm beacon flame
            add_cyl(f"{nm}_Base", 6.2, 5.2, 3.2, 8, (ix, iy, iz + 1.5), MATS["M_Basalt_Cut"], col)
            add_cyl(f"{nm}_Shaft", 3.6, 2.4, 12.5, 8, (ix, iy, iz + 9.2), MATS["M_Basalt_Cut"], col)
            add_cyl(f"{nm}_Beacon", 1.8, 1.8, 2.8, 8, (ix, iy, iz + 16.6), MATS["M_Sanctum_Warm"], col, vcol=False)
            add_curved_julang_roof(f"{nm}_Roof", 6.8, 6.8, 3.6, (ix, iy, iz + 17.8), MATS["M_Roof_ObsidianSlate"], col, overhang=0.6, flare=0.7)
        elif feat == "waterfall_ruin":
            # Ruined classical colonnade + slender distant sky waterfall pouring into clouds!
            add_box(f"{nm}_Plinth", (10.5, 7.5, 1.6), (ix, iy, iz + 0.8), MATS["M_Basalt_Cut"], col)
            for cx in (-3.6, -1.2, 1.2, 3.6):
                add_cyl(f"{nm}_Col_{cx:.1f}", 0.52, 0.44, 5.6, 8, (ix + cx, iy + 1.8, iz + 4.4), MATS["M_Marble_Warm"], col)
            add_box(f"{nm}_Lintel", (8.8, 1.6, 0.9), (ix, iy + 1.8, iz + 7.5), MATS["M_Marble_White"], col)
            add_box(f"{nm}_Glow", (2.4, 2.4, 1.6), (ix, iy - 0.8, iz + 2.4), MATS["M_Sanctum_Warm"], col, vcol=False)
            # Distant slender waterfall plunging toward the main sanctuary side
            side_in = 1 if ix < 0 else -1
            bm_dw = bmesh.new()
            rows = []
            for k in range(12):
                t = k / 11.0
                px = ix + side_in * (rx * 0.88 + t * 4.5)
                pz = iz + 0.2 - (t ** 1.65) * 42.0
                w = 1.45 * (1.0 + t * 0.85)
                rows.append((bm_dw.verts.new((px, iy - w, pz)), bm_dw.verts.new((px, iy + w, pz))))
            for k in range(len(rows) - 1):
                bm_dw.faces.new([rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0]])
            bmesh.ops.solidify(bm_dw, geom=list(bm_dw.faces), thickness=0.22)
            odw = finish(f"Distant_Waterfall_{nm}", bm_dw, MATS["M_Waterfall"], col, smooth=True, vcol=False)
            odw.visible_shadow = False
        elif feat == "ancient_gate":
            add_candi_bentar(f"{nm}_Gate", (ix, iy, iz + 0.1), 1.35, col)
            add_cyl(f"{nm}_Orb", 0.95, 0.05, 3.2, 6, (ix, iy, iz + 4.8), MATS["M_Crystal_Pearl"], col, vcol=False)
        else:
            add_cyl(f"{nm}_Ob", 1.35, 0.35, 7.2, 4, (ix, iy, iz + 3.5), MATS["M_Basalt_Cut"], col)
            add_cyl(f"{nm}_Cry", 0.55, 0.05, 2.2, 6, (ix, iy, iz + 8.1), MATS["M_Crystal_Pearl"], col, vcol=False)


def configure_render():
    scene = bpy.context.scene
    for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            scene.render.engine = eng
            break
        except TypeError:
            continue
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "PNG"
    avail = [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
    for vt in ("AgX", "Filmic", "Standard"):
        if vt in avail:
            try:
                scene.view_settings.view_transform = vt
                break
            except TypeError:
                continue
    scene.view_settings.exposure = 0.18


def build_concept():
    clear_scene()
    init_materials()

    c_world = make_col("01_Floating_Acropolis_Cliffs")
    c_mon = make_col("02_Sanctuary_Monuments")
    c_lit = make_col("03_Foliage_Lighting_Cameras")
    c_arch = make_col("04_Distant_Archipelago")

    build_floating_sanctuary_world(c_world)
    build_oracle_mirror_sanctuary(c_mon)
    build_summit_keraton(c_mon)
    build_stoa_web_gallery(c_mon)
    build_agora_kegiatan(c_mon)
    build_spartan_games_keep(c_mon)
    build_forecourt_team_cloister(c_mon)
    build_stage2_satellite_monuments(c_mon)
    build_distant_archipelago(c_arch)
    build_foliage_and_lighting(c_lit)
    configure_render()

    total_tris = sum(
        sum(max(0, len(p.vertices) - 2) for p in o.data.polygons)
        for o in bpy.data.objects if o.type == "MESH"
    )

    if bpy.context.screen:
        for area in bpy.context.screen.areas:
            if area.type == "VIEW_3D":
                for sp in area.spaces:
                    if sp.type == "VIEW_3D":
                        sp.shading.type = "MATERIAL"
                        sp.region_3d.view_perspective = "CAMERA"
                        sp.clip_end = 500.0
                        break

    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=OUTPUT_BLEND)

    scene = bpy.context.scene
    previews = {}
    if os.environ.get("MAJASTIC_SKIP_RENDER") != "1":
        for cam_nm, fname in [
            ("CAM_Concept_Hero", "concept_hero_v4.png"),
            ("CAM_Concept_BridgeClose", "concept_bridge_v4.png"),
            ("CAM_Concept_WaterfallClose", "concept_waterfall_v4.png"),
        ]:
            cam = bpy.data.objects.get(cam_nm)
            if cam:
                scene.camera = cam
                out = os.path.join(PREVIEW_DIR, fname)
                scene.render.filepath = out
                bpy.ops.render.render(write_still=True)
                previews[cam_nm] = out

    scene.camera = bpy.data.objects.get("CAM_Concept_Hero")
    bpy.ops.wm.save_as_mainfile(filepath=OUTPUT_BLEND)

    return {
        "blend_path": OUTPUT_BLEND,
        "total_objects": len(bpy.data.objects),
        "total_triangles": total_tris,
        "previews": previews,
    }


result = build_concept()
