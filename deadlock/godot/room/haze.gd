extends MeshInstance3D
## The smoke that shows the light: one mesh, one draw call (look/haze.gdshader).

## the street lamp and the window's opening, as in dev/deadlock/office3d/ (lights.py, things.py)
const STREET := Vector3(-8.2, 2.9, 2.36)
const WALL := -3.92
const SIDES := Vector2(-2.75, -1.05)
const SLATS := 17
const TOP := 2.5
const DROP := 0.09
const BACK := -2.98
## where a bare lamp glows, how wide and how strongly
const LAMPS: Array[Array] = [
	[Vector3(-0.46, 1.11, 1.27), Vector2(0.55, 0.45), 0.16],
	[Vector3(-0.98, 2.79, -2.34), Vector2(0.7, 0.6), 0.16],
	[Vector3(0, 2.79, -2.34), Vector2(0.7, 0.6), 0.16],
	[Vector3(0.98, 2.79, -2.34), Vector2(0.7, 0.6), 0.16],
	[Vector3(-1.75, 2.25, 4.0), Vector2(0.6, 0.6), 0.16],
	[Vector3(3.06, 1.48, -2.96), Vector2(0.85, 1.0), 0.06],
]


func _ready() -> void:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in SLATS - 1:
		_sheet(tool, TOP - (i + 0.5) * DROP)
	for lamp in LAMPS:
		_glow(tool, lamp[0], lamp[1], lamp[2])
	mesh = tool.commit()
	material_override = ShaderMaterial.new()
	material_override.shader = load("res://look/haze.gdshader")


# the light that comes through one gap, as far as the back wall or the floor
func _sheet(tool: SurfaceTool, y: float) -> void:
	var near: Array[Vector3] = []
	var far: Array[Vector3] = []
	for z: float in [SIDES.x, SIDES.y]:
		var gap := Vector3(WALL, y, z)
		var ray := gap - STREET
		var reach := (BACK - STREET.z) / ray.z
		if ray.y < 0.0:
			reach = minf(reach, -STREET.y / ray.y)
		near.append(gap)
		far.append(STREET + ray * maxf(reach, 1.0))
	for corner: Vector2 in [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 0), Vector2(1, 1), Vector2(0, 1)]:
		var side := int(corner.y)
		tool.set_uv(corner)
		tool.set_uv2(Vector2.ZERO)
		tool.set_color(Color(0.05, 0, 0))
		tool.add_vertex(near[side] if corner.x == 0.0 else far[side])


func _glow(tool: SurfaceTool, at: Vector3, size: Vector2, strength: float) -> void:
	for corner: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, -1), Vector2(1, 1), Vector2(-1, 1)]:
		tool.set_uv(corner)
		tool.set_uv2(corner * size)
		tool.set_color(Color(strength, 1, 0))
		tool.add_vertex(at)
