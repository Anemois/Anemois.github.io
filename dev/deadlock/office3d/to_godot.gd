extends SceneTree
## Makes room/still.scn from what bake.py wrote. Run by dev/deadlock/room.py:
##   godot --headless --path deadlock/godot --script dev/deadlock/office3d/to_godot.gd -- <folder>

const TALLEST_GLOW := 10.0


func _initialize() -> void:
	var folder: String = OS.get_cmdline_user_args()[0]
	var data := FileAccess.get_file_as_bytes(folder.path_join("mesh.bin"))
	var material: Material = load("res://look/still.tres")
	var root := Node3D.new()
	root.name = "Still"
	for part: Dictionary in JSON.parse_string(FileAccess.get_file_as_string(folder.path_join("mesh.json"))):
		var n: int = part.vertices
		var numbers := data.slice(int(part.at), int(part.at) + n * 56).to_float32_array()
		var index := data.slice(int(part.at) + n * 56, int(part.at) + n * 56 + int(part.corners) * 4).to_int32_array()
		var points := PackedVector3Array()
		var normals := PackedVector3Array()
		var skins := PackedVector2Array()
		var light := PackedVector2Array()
		var looks := PackedColorArray()
		var origin := Vector3.ZERO
		if part.has("pivot"):
			origin = Vector3(part.pivot.at[0], part.pivot.at[1], part.pivot.at[2])
		for i in n:
			var a := i * 14
			points.append(Vector3(numbers[a], numbers[a + 1], numbers[a + 2]) - origin)
			normals.append(Vector3(numbers[a + 3], numbers[a + 4], numbers[a + 5]))
			skins.append(Vector2(numbers[a + 6], numbers[a + 7]))
			light.append(Vector2(numbers[a + 8], numbers[a + 9]))
			# dark tones and faint glows need the steps of a byte most. Bytes are cut, not rounded: the skin's number
			# stands in the middle of its step
			looks.append(Color(sqrt(numbers[a + 10]), numbers[a + 11], numbers[a + 12] + 0.5 / 255, sqrt(numbers[a + 13] / TALLEST_GLOW)))
		var arrays := []
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX] = points
		arrays[Mesh.ARRAY_NORMAL] = normals
		arrays[Mesh.ARRAY_TEX_UV] = skins
		arrays[Mesh.ARRAY_TEX_UV2] = light
		arrays[Mesh.ARRAY_COLOR] = looks
		arrays[Mesh.ARRAY_INDEX] = index
		var mesh := ArrayMesh.new()
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays, [], {}, Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES)
		mesh.surface_set_material(0, material)
		var thing := MeshInstance3D.new()
		# wide/heroes: the thing `heroes` of a group `Wide`
		var name_ := String(part.piece).split("/")
		thing.name = name_[1] if name_.size() > 1 else name_[0].capitalize()
		thing.position = origin
		if part.has("pivot"):
			thing.set_meta("tilt", part.pivot.tilt)
		thing.mesh = mesh
		thing.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var under: Node3D = root
		if name_.size() > 1:
			under = root.get_node_or_null(name_[0].capitalize())
			if not under:
				under = Node3D.new()
				under.name = name_[0].capitalize()
				root.add_child(under)
				under.owner = root
		under.add_child(thing)
		thing.owner = root
	var scene := PackedScene.new()
	scene.pack(root)
	var failed := ResourceSaver.save(scene, "res://room/still.scn", ResourceSaver.FLAG_COMPRESS)
	print("still.scn: %d things" % root.find_children("*", "MeshInstance3D").size())
	root.free()
	quit(failed)
