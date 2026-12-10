"""Render PADTracker's Shiba in Blender 4.5 and pack the frames with Pillow.

Usage: python scripts/render-shiba.py --blender /path/to/blender [--preview preview.png]
"""

import argparse
import json
import subprocess
import sys
from math import cos, pi, sin, sqrt, tau
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
CLIPS = json.loads((ROOT / "src/components/petClips.json").read_text())
WIDTH, HEIGHT = 256, 196


def render(output, preview):
    import bpy
    from mathutils import Vector

    bpy.ops.wm.read_factory_settings(use_empty=True)

    def rgb(hex_color):
        values = (int(hex_color[i:i + 2], 16) / 255 for i in (0, 2, 4))
        return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in values)

    def clay(name, swatch=None, roughness=0.54):
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        nodes = material.node_tree.nodes
        link = material.node_tree.links.new
        surface = nodes.get("Principled BSDF")
        surface.inputs["Roughness"].default_value = roughness
        if swatch:
            surface.inputs["Base Color"].default_value = (*rgb(swatch), 1)
        else:
            color = nodes.new("ShaderNodeVertexColor")
            color.layer_name = "Clay"
            link(color.outputs["Color"], surface.inputs["Base Color"])
            surface.inputs["Subsurface Weight"].default_value = 0.055
            grain = nodes.new("ShaderNodeTexNoise")
            grain.inputs["Scale"].default_value = 125
            bump = nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = 0.12
            bump.inputs["Distance"].default_value = 0.008
            link(grain.outputs["Fac"], bump.inputs["Height"])
            link(bump.outputs["Normal"], surface.inputs["Normal"])
        return material

    coat = clay("Shiba coat")
    cocoa = clay("Espresso", "392017", 0.58)
    nose_clay = clay("Nose", "302320", 0.35)
    gold, cream = rgb("F9A724"), rgb("FFF0CF")
    ear_cream = rgb("F5C797")

    def blend(a, b, amount):
        t = max(0, min(1, amount))
        t = t * t * (3 - 2 * t)
        return (*(x + (y - x) * t for x, y in zip(a, b)), 1)

    def finish(obj, name, parent, material, paint=None):
        obj.name = name
        obj.parent = parent
        obj.data.materials.append(material)
        if obj.type == "MESH":
            for face in obj.data.polygons:
                face.use_smooth = True
            if paint:
                colors = obj.data.color_attributes.new(name="Clay", type="FLOAT_COLOR", domain="POINT")
                for vertex in obj.data.vertices:
                    colors.data[vertex.index].color = paint(*vertex.co)
        return obj

    def pivot(name, parent=None, at=(0, 0, 0)):
        obj = bpy.data.objects.new(name, None)
        bpy.context.collection.objects.link(obj)
        obj.parent = parent
        obj.location = at
        return obj

    def sphere(name, parent, at, dimensions, material=coat, paint=None, shape=None):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=96)
        obj = bpy.context.object
        if shape:
            for vertex in obj.data.vertices:
                vertex.co = shape(*vertex.co)
        obj.location = at
        obj.scale = dimensions
        return finish(obj, name, parent, material, paint)

    def tube(name, parent, points, thickness, material, paint=None):
        vertices, faces = [], []
        sides = 16
        path = [Vector(point) for point, _ in points]
        for i, (center, (_, radius)) in enumerate(zip(path, points)):
            tangent = (path[min(i + 1, len(path) - 1)] - path[max(0, i - 1)]).normalized()
            normal = tangent.cross(Vector((0, 1, 0))).normalized()
            if normal.length < 0.1:
                normal = tangent.cross(Vector((1, 0, 0))).normalized()
            across = tangent.cross(normal)
            for j in range(sides):
                angle = tau * j / sides
                vertices.append(center + thickness * radius * (cos(angle) * normal + sin(angle) * across))
                if i:
                    a = (i - 1) * sides + j
                    b = (i - 1) * sides + (j + 1) % sides
                    faces.append((a, b, b + sides, a + sides))
        faces.extend([tuple(reversed(range(sides))), tuple(range(len(vertices) - sides, len(vertices)))])
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return finish(obj, name, parent, material, paint)

    root = pivot("Whole body")
    sphere(
        "Round body", root, (0, 0.34, 0.72), (1.04, 1.15, 0.72),
        paint=lambda x, y, z: blend(gold, cream, (-0.44 - z) / 0.13),
        shape=lambda x, y, z: (x * (1 - 0.08 * z), y, max(-0.86, z)),
    )

    paws = []
    for front, y in ((True, -0.77), (False, 0.79)):
        for sign in (-1, 1):
            paw = pivot("Forepaw" if front else "Hind paw", root, (sign * 0.69, y, 0.34))
            paws.append(paw)
            sphere(
                "Paw", paw, (0, -0.14 if front else 0, -0.095), (0.23, 0.31, 0.22),
                paint=lambda x, y, z: blend(gold, cream, (-y - 0.40 - z * 0.32) / 0.45),
            )

    tail = pivot("Curled tail", root, (0.20, 1.10, 0.77))
    tail.scale = (0.78, 0.90, 0.77)
    tail_points = []
    for i in range(65):
        t = i / 64
        angle = -0.92 + t * 5.05
        radius = 0.48 - 0.20 * t
        position = (0.04 + radius * cos(angle), 0.15 + 0.28 * sin(pi * t) - 0.43 * t, 0.48 + radius * sin(angle))
        taper = (0.01 + 0.99 * sqrt(max(0, 1 - max(0, (t - 0.77) / 0.23) ** 2))) * (1 - 0.34 * t)
        tail_points.append((position, taper))
    tube("Tail", tail, tail_points, 0.255, coat, lambda x, y, z: blend(gold, cream, (-y - 0.11) / 0.12))

    head_position = (0, -0.64, 0.82)
    head = pivot("Head", root, head_position)
    head_size = (1.0, 0.73, 0.69)

    def cheek(x, y, z):
        divide = -0.25 + 0.21 * sin(pi * min(1, abs(x)) ** 0.75)
        return blend(gold, cream, min((divide - z) / 0.088, (0.24 - y) / 0.20))

    sphere("Rounded head", head, (0, 0, 0), head_size, paint=cheek)

    ears = []
    for sign in (-1, 1):
        ear = pivot("Ear", head, (sign * 0.63, -0.03, 0.44))
        ears.append(ear)
        rings = ((-0.14, 0.225, 0.15), (0.02, 0.25, 0.159), (0.18, 0.20, 0.13),
                 (0.36, 0.13, 0.088), (0.46, 0.079, 0.059), (0.50, 0.037, 0.029),
                 (0.512, 0.004, 0.004))
        vertices, faces = [], []
        for layer, (z, width, depth) in enumerate(rings):
            for i in range(32):
                angle = tau * i / 32
                vertices.append((sign * 0.15 * z + width * cos(angle), depth * sin(angle) + 0.15 * z, z))
                if layer:
                    a = (layer - 1) * 32 + i
                    b = (layer - 1) * 32 + (i + 1) % 32
                    faces.append((a, b, b + 32, a + 32))
        faces.extend([tuple(reversed(range(32))), tuple(range(len(vertices) - 32, len(vertices)))])
        mesh = bpy.data.meshes.new("Ear")
        mesh.from_pydata(vertices, [], faces)
        obj = bpy.data.objects.new("Ear", mesh)
        bpy.context.collection.objects.link(obj)
        finish(
            obj, "Ear", ear, coat,
            lambda x, y, z: blend(gold, ear_cream, min((0.14 - abs(x - sign * 0.15 * z)) / 0.065,
                                                      (0.015 - y) / 0.038, z / 0.075,
                                                      (0.435 - z) / 0.065)),
        )
        obj.modifiers.new("Round the ear", "SUBSURF").levels = 2

    def face_y(x, z, raised=0):
        return -head_size[1] * sqrt(max(0, 1 - (x / head_size[0]) ** 2 - (z / head_size[2]) ** 2)) - raised

    eyes = []
    for sign in (-1, 1):
        x, z = sign * 0.43, 0.015
        eye = pivot("Smiling eye", head, (x, face_y(x, z), z))
        eyes.append(eye)
        points = []
        for i in range(21):
            t = i / 20
            dx, dz = 0.215 * (t - 0.5), 0.078 * sin(pi * t) - 0.012 * (t - 0.5) * sign
            points.append(((dx, face_y(x + dx, z + dz, 0.015) - eye.location.y, dz), 0.13 + 0.87 * sin(pi * t) ** 0.55))
        tube("Smile line", eye, points, 0.026, cocoa)
        x, z = sign * 0.40, 0.245
        brow = sphere("Cream brow", head, (x, face_y(x, z, -0.006), z), (0.069, 0.021, 0.043),
                      paint=lambda x, y, z: (*cream, 1))
        brow.rotation_euler.z = sign * 0.43

    sphere(
        "Soft triangle nose", head, (0, -0.689, -0.232), (0.137, 0.089, 0.083), nose_clay,
        shape=lambda x, y, z: (x * (0.81 + 0.46 * z), y, z),
    )
    for sign in (-1, 1):
        points = []
        for i in range(21):
            t = i / 20
            x, z = sign * 0.226 * t, -0.274 - 0.067 * sin(pi * t * 0.89) - 0.017 * t
            points.append(((x, face_y(x, z, 0.014), z), 0.15 + 0.85 * cos(t * pi / 2) ** 0.55))
        tube("Curved mouth", head, points, 0.017, cocoa)

    def pose(clip, t):
        # The feet meet the same ground plane and every gesture returns to the resting pose.
        arc = sin(pi * t)
        beat = sin(tau * t)
        breath = 0.5 - 0.5 * cos(tau * t) if clip == "idle" else 0
        bounce = sway = twist = crouch = reach = nod = wave = 0
        wag = 0.13 * beat if clip == "idle" else 0
        eyes_squeeze = breath * 0.09
        if clip == "greet":
            sway, nod, wave = -0.17 * arc, -0.15 * arc, arc ** 1.4
            twist, wag = -0.13 * arc, 0.38 * sin(tau * 2 * t) * arc
        elif clip == "dance":
            step = sin(tau * 2 * t)
            sway, twist = 0.33 * step * arc, 0.40 * step * arc
            bounce = 0.18 * abs(step) * arc
            wag = 0.42 * sin(tau * 2 * t - 0.6) * arc
            wave, eyes_squeeze = step * arc * 0.76, 0.32 * abs(step) * arc
        elif clip == "stretch":
            reach = arc ** 1.8
            crouch, nod, wag = 0.17 * reach, 0.21 * reach, 0.20 * beat
            eyes_squeeze = 0.62 * reach
        elif clip == "cheer":
            takeoff = max(0, min(1, (t - 0.21) / 0.58))
            bounce = 0.34 * sin(pi * takeoff)
            crouch = 0.14 * max(0, 1 - abs(t - 0.16) / 0.16) + 0.09 * max(0, 1 - abs(t - 0.81) / 0.18)
            twist, wag = 0.31 * sin(pi * takeoff), 0.48 * beat * arc
            wave, nod = 0.66 * sin(pi * takeoff), -0.13 * sin(pi * takeoff)

        root.location = (sway, 0, bounce)
        root.rotation_euler = (0, sway * -0.32, twist)
        root.scale = (1 + crouch * 0.49, 1 + reach * 0.14, 1 - crouch + breath * 0.021)
        head.location = (0, head_position[1] - 0.13 * reach, head_position[2] - 0.14 * reach)
        head.rotation_euler = (nod, sway * 0.46 - wave * 0.09, twist * 0.44)
        tail.rotation_euler = (0.09 * reach + bounce * 0.32, -wag * 0.39, wag)
        for i, paw in enumerate(paws):
            sign = -1 if i % 2 == 0 else 1
            lift = max(0, sign * wave) if i < 2 else 0
            paw.location.z = 0.34 + 0.23 * lift
            paw.location.y = (-0.77 - 0.16 * reach - 0.15 * lift) if i < 2 else 0.79
            paw.rotation_euler.x = -0.77 * lift + 0.20 * reach if i < 2 else 0
        for i, ear in enumerate(ears):
            sign = -1 if i == 0 else 1
            ear.rotation_euler = (0.08 + 0.11 * beat * (arc if clip != "idle" else 0.14), sign * (0.09 + 0.11 * reach + 0.20 * abs(sway)), 0)
        for eye in eyes:
            eye.scale.z = 1 - eyes_squeeze

    def aim(obj, target):
        obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()

    def softbox(name, position, power, size, tint):
        lamp = bpy.data.lights.new(name, "AREA")
        lamp.energy, lamp.shape, lamp.size = power, "DISK", size
        lamp.color = tint
        obj = bpy.data.objects.new(name, lamp)
        bpy.context.collection.objects.link(obj)
        obj.location = position
        aim(obj, (0, 0, 0.7))

    scene = bpy.context.scene
    bpy.ops.object.camera_add(location=(2.55, -8.2, 3.03))
    scene.camera = bpy.context.object
    scene.camera.data.type = "ORTHO"
    scene.camera.data.ortho_scale = 3.60
    aim(scene.camera, (0, -0.01, 0.99))
    softbox("Warm key", (-3.5, -4.5, 6.0), 480, 4.0, (1, 0.84, 0.67))
    softbox("Cool fill", (4.3, -4.3, 3.0), 270, 4.5, (0.76, 0.87, 1))
    softbox("Soft bounce", (0, -4.4, 0.0), 56, 4.5, (1, 0.91, 0.80))
    softbox("Warm rim", (1.7, 3.7, 5.0), 560, 3.4, (1, 0.9, 0.78))
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.37
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 32 if preview else 16
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.film_transparent = True
    scene.render.resolution_x = WIDTH
    scene.render.resolution_y = HEIGHT
    scene.render.resolution_percentage = 200 if preview else 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"

    def frame(clip, t, path):
        pose(clip, t)
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)

    if preview:
        frame("idle", 0, output / "preview.png")
    else:
        for clip, config in CLIPS.items():
            count = config["frames"]
            for index in range(count):
                frame(clip, index / (count if clip == "idle" else count - 1),
                      output / f"{clip}-{index:02}.png")


def pack(blender, preview):
    from PIL import Image

    with TemporaryDirectory(prefix="padtracker-shiba-") as temp:
        frames = Path(temp)
        command = [
            blender, "-b", "-t", "12", "--python-exit-code", "1",
            "--python", str(Path(__file__).resolve()), "--", str(frames),
        ]
        if preview:
            command.append("preview")
        subprocess.run(command, check=True)
        if preview:
            preview.write_bytes((frames / "preview.png").read_bytes())
            return
        assets = ROOT / "public/art/shiba"
        assets.mkdir(exist_ok=True)
        for clip, config in CLIPS.items():
            count = config["frames"]
            atlas = Image.new("RGBA", (WIDTH * count, HEIGHT))
            for index in range(count):
                with Image.open(frames / f"{clip}-{index:02}.png") as frame:
                    atlas.paste(frame, (WIDTH * index, 0))
                    if clip == "idle" and index == 0:
                        frame.save(assets / "rest.webp", quality=92, method=6)
            atlas.save(assets / f"{clip}.webp", quality=87, method=6)


if __name__ == "__main__":
    if "--" in sys.argv:
        args = sys.argv[sys.argv.index("--") + 1:]
        render(Path(args[0]), "preview" in args[1:])
    else:
        parser = argparse.ArgumentParser(description=__doc__)
        parser.add_argument("--blender", default="blender")
        parser.add_argument("--preview", type=Path)
        options = parser.parse_args()
        pack(options.blender, options.preview)
