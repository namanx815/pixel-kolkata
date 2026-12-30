"""Run in Blender background mode to build the B.B.D. Bagh scene."""

import hashlib
import json
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt


ROOT = Path(__file__).resolve().parent
ORIGIN = (88.34925, 22.57245)
QUERY_BOUNDS = (88.34745, 22.57065, 88.35105, 22.57425)
SCENE_BOUNDS = (88.34685, 22.57005, 88.35125, 22.57485)
HEIGHT = 12
ATTRIBUTION = "© OpenStreetMap contributors"
LICENSE_URL = "https://www.openstreetmap.org/copyright"
SOURCE = "https://overpass-api.de/api/interpreter"


def xy(point):
    lon, lat = point
    return Vector(((lon - ORIGIN[0]) * 102850, (lat - ORIGIN[1]) * 110740))


def ring(geometry):
    points = [[p["lon"], p["lat"]] for p in geometry]
    assert len(points) >= 4 and points[0] == points[-1]
    return points


def material(name, rgb, roughness=0.7):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Roughness"].default_value = roughness
    return mat


def collection(name):
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    return group


def solid(name, rings, bottom, top, group, wall, roof):
    points, edges, polygons = [], [], []
    for coordinates in rings:
        start = len(points)
        contour = [xy(p) for p in coordinates[:-1]]
        area = sum(a.cross(b) for a, b in zip(contour, contour[1:] + contour[:1]))
        if area < 0:
            contour.reverse()
        points.extend(contour)
        face = list(range(start, len(points)))
        edges.extend(zip(face, face[1:] + face[:1]))
        polygons.append(face)

    vertices, _, triangles, _, _, covering_rings = delaunay_2d_cdt(
        points, edges, polygons, 0, 0.00001
    )
    # Keep triangles inside the exterior and outside every courtyard.
    caps = [tuple(face) for face, covered in zip(triangles, covering_rings) if set(covered) == {0}]
    assert caps, name
    count = len(vertices)
    boundary = {}
    for face in caps:
        for a, b in zip(face, face[1:] + face[:1]):
            key = tuple(sorted((a, b)))
            if key in boundary:
                del boundary[key]
            else:
                boundary[key] = (a, b)
    faces = [tuple(reversed(face)) for face in caps]
    faces.extend((a, b, b + count, a + count) for a, b in boundary.values())
    roof_start = len(faces)
    faces.extend(tuple(i + count for i in face) for face in caps)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(v.x, v.y, z) for z in (bottom, top) for v in vertices], [], faces)
    assert not mesh.validate(), name
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    assert all(edge.is_manifold for edge in bm.edges), name
    assert bm.calc_volume(signed=True) > 0, name
    bm.free()
    mesh.materials.append(wall)
    mesh.materials.append(roof)
    for face in list(mesh.polygons)[roof_start:]:
        face.material_index = 1
    obj = bpy.data.objects.new(name, mesh)
    group.objects.link(obj)
    return obj


def text(camera, name, body, x, y, size, mat):
    font = bpy.data.curves.new(name, "FONT")
    font.body = body
    font.size = size
    font.materials.append(mat)
    label = bpy.data.objects.new(name, font)
    camera.users_collection[0].objects.link(label)
    label.parent = camera
    label.location = (x, y, -30)
    label.visible_shadow = False


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene["attribution"] = ATTRIBUTION
scene["licence"] = LICENSE_URL
scene["origin_wgs84_lon_lat"] = ORIGIN
buildings = collection("Buildings | OpenStreetMap")
context = collection("Site and water")
studio = collection("Camera and lights")

brick = material("Terracotta walls", (0.42, 0.146, 0.092))
tile = material("Warm clay roofs", (0.72, 0.335, 0.21))
sand = material("Sandstone walls", (0.48, 0.32, 0.20))
cream = material("Sandstone roofs", (0.85, 0.64, 0.42))
water = material("Lal Dighi | deep teal", (0.028, 0.28, 0.28), 0.29)
ground = material("Site base | warm limestone", (0.52, 0.49, 0.40))
backdrop = material("Studio backdrop", (0.075, 0.105, 0.12))

raw = (ROOT / "bbd-bagh-osm.json").read_bytes()
osm = json.loads(raw)
assert not osm.get("remark"), osm.get("remark")
features = []
west, south, east, north = SCENE_BOUNDS
for element in osm["elements"]:
    kind, eid, tags = element["type"], element["id"], element["tags"]
    key = f"{kind}/{eid}"
    if kind == "relation":
        exterior = [ring(m["geometry"]) for m in element["members"] if m["role"] == "outer"]
        assert len(exterior) == 1, key
        coordinates = exterior + [ring(m["geometry"]) for m in element["members"] if m["role"] == "inner"]
    else:
        coordinates = [ring(element["geometry"])]
    assert all(west <= x <= east and south <= y <= north for r in coordinates for x, y in r), key
    is_building = "building" in tags
    name = tags.get("name", f"Building {eid}")
    label = f"{name} | {key}"
    props = {
        "osm_id": key,
        "source_url": f"https://www.openstreetmap.org/{key}",
        "evidence_ids": [f"osm:{key}"],
        "osm_tags": tags,
        "feature_type": "building" if is_building else "water",
    }
    if is_building:
        assert not tags.get("height") and not tags.get("building:levels"), key
        props.update(scene_height_m=HEIGHT, height_basis="estimate",
                     height_note="Uniform visualization assumption; source height and floor count are missing.")
        wall, roof = (brick, tile) if kind == "relation" else (sand, cream)
        obj = solid(label, coordinates, 0, HEIGHT, buildings, wall, roof)
    else:
        obj = solid(label, coordinates, -1, 0.15, context, water, water)
    for property_name, value in props.items():
        if property_name != "osm_tags":
            obj[property_name] = value
    features.append({"type": "Feature", "id": key, "properties": props,
                     "geometry": {"type": "Polygon", "coordinates": coordinates}})

assert len({f["id"] for f in features}) == len(features)
assert len(buildings.objects) == sum(f["properties"]["feature_type"] == "building" for f in features)
scene["osm_snapshot"] = osm["osm3s"]["timestamp_osm_base"]

site = [[west, south], [east, south], [east, north], [west, north], [west, south]]
base = solid("Schematic site base", [site], -11, -0.05, context, ground, ground)
bevel = base.modifiers.new("Rounded slab edge", "BEVEL")
bevel.width = 0.8
bevel.segments = 3
bevel.angle_limit = 0.3
bpy.ops.mesh.primitive_plane_add(size=4000, location=(0, 0, -11.1))
plane = bpy.context.object
plane.name = "Studio floor"
plane.data.materials.append(backdrop)

camera = bpy.data.objects.new("Orthographic camera", bpy.data.cameras.new("Orthographic camera"))
studio.objects.link(camera)
camera.location = (390, -570, 595)
camera.rotation_euler = (-camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.type = "ORTHO"
camera.data.ortho_scale = 790
camera.data.clip_end = 4000
scene.camera = camera

sun = bpy.data.objects.new("Afternoon key", bpy.data.lights.new("Afternoon key", "SUN"))
studio.objects.link(sun)
sun.rotation_euler = Vector((0.65, 0.48, -0.78)).to_track_quat("-Z", "Y").to_euler()
sun.data.energy = 2.3
sun.data.angle = math.radians(8)
scene.world = bpy.data.worlds.new("Studio world")
scene.world.use_nodes = True
scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.60, 0.72, 0.92, 1)
scene.world.node_tree.nodes.get("Background").inputs[1].default_value = 0.5

ink = bpy.data.materials.new("Warm white type")
ink.use_nodes = True
nodes = ink.node_tree.nodes
emission = nodes.new("ShaderNodeEmission")
emission.inputs["Color"].default_value = (0.94, 0.88, 0.74, 1)
ink.node_tree.links.new(emission.outputs[0], nodes.get("Material Output").inputs[0])
text(camera, "Project title", "PIXEL KOLKATA", -357, 266, 12, ink)
text(camera, "Site title", "B.B.D. Bagh", -357, 220, 40, ink)
text(camera, "Attribution", ATTRIBUTION, -357, -281, 10, ink)
text(camera, "Height note", "FOOTPRINT STUDY  /  12 M ESTIMATED HEIGHTS", 64, -281, 8, ink)

scene.render.engine = "CYCLES"
scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.render.resolution_x = 1400
scene.render.resolution_y = 1120
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = "//bbd-bagh.png"
bpy.context.preferences.filepaths.save_version = 0
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
            area.spaces.active.shading.color_type = "MATERIAL"

geojson = {
    "type": "FeatureCollection", "bbox": [
        op(point[axis] for f in features for r in f["geometry"]["coordinates"] for point in r)
        for op in (min, max) for axis in (0, 1)
    ], "features": features,
    "source": {"url": SOURCE, "attribution": ATTRIBUTION, "licence": LICENSE_URL,
               "snapshot_utc": scene["osm_snapshot"], "raw_sha256": hashlib.sha256(raw).hexdigest()},
    "query_bbox": QUERY_BOUNDS,
}
(ROOT / "bbd-bagh.geojson").write_text(json.dumps(geojson, ensure_ascii=False, indent=2), encoding="utf-8")
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "bbd-bagh.blend"))
print(f"Verified {len(buildings.objects)} manifold buildings.", flush=True)
bpy.ops.render.render(write_still=True)
