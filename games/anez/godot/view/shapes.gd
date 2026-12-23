class_name Shapes
extends RefCounted
## Builds meshes out of boxes and flat quads, coloured per corner.

# what a face is made of, for street.gdshader
enum {PLAIN, ASPHALT, WALL, LAMP, NEON, PAVING, ROOF, GLOWING}

var _points := PackedVector3Array()
var _normals := PackedVector3Array()
var _colors := PackedColorArray()
var _uvs := PackedVector2Array()


func face(a: Vector3, b: Vector3, c: Vector3, d: Vector3, color: Color, uv: Vector2) -> void:
	var n := (c - a).cross(b - a).normalized()
	for p: Vector3 in [a, b, c, a, c, d]:
		_points.append(p)
		_normals.append(n)
		_colors.append(color)
		_uvs.append(uv)


## A box standing with the middle of its floor at `at`.
func box(at: Vector3, size: Vector3, color: Color, kind := 0.0, seed_ := 0.0, top_kind := -1.0, top := Color.TRANSPARENT) -> void:
	var x := size.x * 0.5
	var z := size.z * 0.5
	var uv := Vector2(kind, seed_)
	var p: Array[Vector3] = []
	for y: float in [0.0, size.y]:
		p.append_array([at + Vector3(-x, y, -z), at + Vector3(x, y, -z), at + Vector3(x, y, z), at + Vector3(-x, y, z)])
	face(p[3], p[7], p[6], p[2], color, uv)
	face(p[2], p[6], p[5], p[1], color, uv)
	face(p[1], p[5], p[4], p[0], color, uv)
	face(p[0], p[4], p[7], p[3], color, uv)
	face(p[7], p[4], p[5], p[6], top if top.a > 0.0 else color, uv if top_kind < 0.0 else Vector2(top_kind, seed_))


## An upright drum with eight sides.
func drum(at: Vector3, radius: float, high: float, color: Color, kind := 0.0) -> void:
	var up := Vector3(0, high, 0)
	for k in 8:
		var a := at + Vector3(sin(k * TAU / 8.0), 0, cos(k * TAU / 8.0)) * radius
		var b := at + Vector3(sin((k + 1) * TAU / 8.0), 0, cos((k + 1) * TAU / 8.0)) * radius
		face(a, a + up, b + up, b, color, Vector2(kind, 0))
		face(at + up, a + up, b + up, at + up, color.lightened(0.1), Vector2(kind, 0))


## A flat piece of ground.
func flat(x: float, z: float, w: float, d: float, y: float, color: Color, kind := 0.0) -> void:
	face(Vector3(x, y, z + d), Vector3(x, y, z), Vector3(x + w, y, z), Vector3(x + w, y, z + d), color, Vector2(kind, 0.0))


func turned(from: int, by: Transform3D) -> void:
	for i in range(from, _points.size()):
		_points[i] = by * _points[i]
		_normals[i] = by.basis * _normals[i]


func size() -> int:
	return _points.size()


func mesh(material: Material) -> ArrayMesh:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = _points
	arrays[Mesh.ARRAY_NORMAL] = _normals
	arrays[Mesh.ARRAY_COLOR] = _colors
	arrays[Mesh.ARRAY_TEX_UV] = _uvs
	var out := ArrayMesh.new()
	out.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	out.surface_set_material(0, material)
	return out


static func paint(shader: String) -> ShaderMaterial:
	var out := ShaderMaterial.new()
	out.shader = load("res://shaders/%s.gdshader" % shader)
	return out


## A limb or trunk: uv holds which part it is and the height of its joint (see body.gdshader).
func _part(part: float, joint: float, at: Vector3, size_: Vector3, color: Color, cloth: float) -> void:
	color.a = cloth
	box(at, size_, color, part, joint)


static func zombie() -> Shapes:
	var s := Shapes.new()
	var skin := Color(0.77, 0.82, 0.70)
	s._part(0, 0, Vector3(0, 0.7, 0), Vector3(0.50, 0.62, 0.30), Color.WHITE, 1.0)
	s._part(1, 1.3, Vector3(0, 1.32, 0.02), Vector3(0.38, 0.40, 0.38), skin, 0.0)
	# hair only at the back: from above a crowd must read as pale heads
	s._part(1, 1.3, Vector3(0, 1.45, -0.15), Vector3(0.41, 0.29, 0.13), Color(0.24, 0.20, 0.18), 0.0)
	s._part(1, 1.3, Vector3(0, 1.38, 0.20), Vector3(0.22, 0.09, 0.03), Color(0.24, 0.05, 0.05), 0.0)
	for side: float in [-1.0, 1.0]:
		var arm := 2.5 + side * 0.5
		s._part(1, 1.3, Vector3(side * 0.09, 1.51, 0.20), Vector3(0.09, 0.07, 0.03), Color(0.07, 0.05, 0.06), 0.0)
		s._part(arm, 1.24, Vector3(side * 0.33, 0.86, 0), Vector3(0.15, 0.42, 0.17), Color.WHITE, 1.0)
		s._part(arm, 1.24, Vector3(side * 0.33, 0.60, 0), Vector3(0.14, 0.27, 0.15), skin, 0.0)
		s._part(4.5 + side * 0.5, 0.72, Vector3(side * 0.13, 0, 0), Vector3(0.20, 0.72, 0.24), Color(0.17, 0.17, 0.21), 0.0)
	return s


static func hero() -> Shapes:
	var s := Shapes.new()
	var coat := Color(1.0, 0.82, 0.10)
	s._part(0, 0, Vector3(0, 0.50, 0), Vector3(0.62, 0.40, 0.44), coat, 1.0)
	s._part(0, 0, Vector3(0, 0.86, 0), Vector3(0.52, 0.52, 0.34), coat, 1.0)
	s._part(0, 0, Vector3(0, 0.80, 0.18), Vector3(0.05, 0.5, 0.02), Color(0.35, 0.28, 0.05), 0.0)
	s._part(1, 1.4, Vector3(0, 1.36, 0), Vector3(0.46, 0.46, 0.44), coat, 1.0)
	s._part(1, 1.4, Vector3(0, 1.42, 0.20), Vector3(0.28, 0.26, 0.05), Color(0.93, 0.72, 0.58), 0.0)
	# the guns belong to the trunk, so they stay level: part 6 the shotgun, 7 the nail gun
	s._part(6, 0, Vector3(0.16, 1.02, 0.62), Vector3(0.08, 0.09, 0.95), Color(0.13, 0.13, 0.15), 0.0)
	s._part(6, 0, Vector3(0.16, 0.97, 0.72), Vector3(0.12, 0.09, 0.30), Color(0.45, 0.25, 0.12), 0.0)
	s._part(6, 0, Vector3(0.16, 0.95, 0.12), Vector3(0.10, 0.15, 0.34), Color(0.45, 0.25, 0.12), 0.0)
	s._part(7, 0, Vector3(0.16, 1.00, 0.42), Vector3(0.17, 0.20, 0.46), Color(0.10, 0.62, 0.62), 0.0)
	s._part(7, 0, Vector3(0.16, 0.72, 0.52), Vector3(0.10, 0.30, 0.16), Color(0.85, 0.85, 0.82), 0.0)
	s._part(7, 0, Vector3(0.16, 1.04, 0.72), Vector3(0.07, 0.08, 0.18), Color(0.80, 0.80, 0.80), 0.0)
	for side: float in [-1.0, 1.0]:
		s._part(2.5 + side * 0.5, 1.28, Vector3(side * 0.27, 0.66, 0), Vector3(0.17, 0.62, 0.19), coat, 1.0)
		s._part(4.5 + side * 0.5, 0.60, Vector3(side * 0.14, 0, 0.02), Vector3(0.22, 0.60, 0.28), Color(0.13, 0.20, 0.22), 0.0)
	return s


static func multi(mesh_: Mesh, count: int) -> MultiMeshInstance3D:
	var m := MultiMesh.new()
	m.transform_format = MultiMesh.TRANSFORM_3D
	# with custom data but no colours, the Compatibility renderer reads rubbish as the colour: always set both
	m.use_colors = true
	m.use_custom_data = true
	m.mesh = mesh_
	m.instance_count = count
	for i in count:
		m.set_instance_color(i, Color.WHITE)
	var node := MultiMeshInstance3D.new()
	node.multimesh = m
	# instances move in shaders and buffers: never cull them by a stale box
	node.custom_aabb = AABB(Vector3(-20, -5, -20), Vector3(100, 40, 90))
	return node


## Two triangles lying on the ground, one metre wide, uv 0..1.
static func ground_quad(material: Material) -> ArrayMesh:
	var s := Shapes.new()
	s.flat(-0.5, -0.5, 1, 1, 0, Color.WHITE)
	return s._with_uvs(material)


static func upright_quad(material: Material, w: float, h: float) -> ArrayMesh:
	var s := Shapes.new()
	s.face(Vector3(-w, -h, 0), Vector3(-w, h, 0), Vector3(w, h, 0), Vector3(w, -h, 0), Color.WHITE, Vector2.ZERO)
	return s._with_uvs(material)


func _with_uvs(material: Material) -> ArrayMesh:
	_uvs = PackedVector2Array([Vector2(0, 1), Vector2(0, 0), Vector2(1, 0), Vector2(0, 1), Vector2(1, 0), Vector2(1, 1)])
	return mesh(material)
