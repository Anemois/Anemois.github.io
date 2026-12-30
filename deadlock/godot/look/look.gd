class_name Look
## The room's two pictures: the light on everything that stands still, and the skins (dev/deadlock/office3d/).
## The page unpacks them (next/engine.js), as our small engine can't read .webp and the browser is quicker at it;
## it leaves them as plain grey bytes. Without a page they come from the files the page would have fetched.

const SKIN := 512


## `material`: of what stands still; `loose`: of things that only need the skins
static func dress(material: ShaderMaterial, loose: Array[ShaderMaterial]) -> void:
	material.set_shader_parameter("light", ImageTexture.create_from_image(squares("light")[0]))
	var skins := Texture2DArray.new()
	skins.create_from_images(squares("skins", SKIN))
	for each in [material] + loose:
		each.set_shader_parameter("skins", skins)


## A picture that is one square, or squares of `side` points under each other, each with its smaller and smaller copies: the page has
## made those too (seven million points of work, the engine's one thread is needed for the rest)
static func squares(name: String, side := 0) -> Array[Image]:
	var web := OS.has_feature("web")
	var bytes := grey(name)
	if not side:
		side = roundi(sqrt(bytes.size() * (0.75 if web else 1.0)))
	var one := side * side
	if web:
		one = (4 * one - 1) / 3
	var each: Array[Image] = []
	for i in bytes.size() / one:
		each.append(Image.create_from_data(side, side, web, Image.FORMAT_L8, bytes.slice(i * one, (i + 1) * one)))
		if not web:
			each[-1].generate_mipmaps()
	return each


## A picture of the page's as plain grey bytes, once
static func grey(name: String) -> PackedByteArray:
	if OS.has_feature("web"):
		var path := "/%s.grey" % name
		var bytes := FileAccess.get_file_as_bytes(path)
		DirAccess.remove_absolute(path)
		return bytes
	var picture := Image.load_from_file(ProjectSettings.globalize_path("res://").path_join("../web/%s.webp" % name))
	picture.convert(Image.FORMAT_L8)
	return picture.get_data()
