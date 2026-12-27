extends Node
## Original paintings stay in the site's art folder. Stream only the current
## wing and cast instead of copying every sprite into every web build.
var cache: Dictionary = {}
var pending: Dictionary = {}
var root := ""


func _ready() -> void:
	if OS.has_feature("web"):
		root = JavaScriptBridge.eval("new URL('../art/', window.location.href).href", true)
	else:
		root = ProjectSettings.globalize_path("res://").path_join("../art/")


func get_art(id: String) -> Texture2D:
	if cache.has(id):
		return cache[id]
	if pending.has(id):
		return null
	var path := root + id + ".webp"
	if not OS.has_feature("web"):
		store(id, FileAccess.get_file_as_bytes(path))
		return cache.get(id)
	var request := HTTPRequest.new()
	add_child(request)
	pending[id] = request
	request.request_completed.connect(downloaded.bind(id))
	if request.request(path) != OK:
		downloaded(-1, 0, [], PackedByteArray(), id)
	return null


func downloaded(_result: int, _code: int, _headers: PackedStringArray, data: PackedByteArray, id: String) -> void:
	pending[id].queue_free()
	pending.erase(id)
	store(id, data)


func store(id: String, data: PackedByteArray) -> void:
	var image := Image.new()
	if cache.size() >= 12:
		cache.erase(cache.keys()[0])
	if data.is_empty() or image.load_webp_from_buffer(data) != OK:
		cache[id] = null
		push_warning("Could not open painting " + id)
		return
	cache[id] = ImageTexture.create_from_image(image)
