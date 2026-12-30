class_name Look
## The room's two pictures: the light on everything that stands still, and the skins (dev/deadlock/office3d/).
## The page unpacks them (next/engine.js), as our small engine can't read .webp and the browser is quicker at it;
## it leaves them as plain grey bytes. Without a page they come from the files the page would have fetched.

const SKIN := 512


## `material`: of what stands still; `loose`: of things that only need the skins
static func dress(material: ShaderMaterial, loose: Array[ShaderMaterial]) -> void:
	var bytes := grey("light")
	var wide := roundi(sqrt(bytes.size()))
	var light := Image.create_from_data(wide, wide, false, Image.FORMAT_L8, bytes)
	light.generate_mipmaps()
	material.set_shader_parameter("light", ImageTexture.create_from_image(light))

	var all := grey("skins")
	var each: Array[Image] = []
	for i in all.size() / (SKIN * SKIN):
		var skin := Image.create_from_data(SKIN, SKIN, false, Image.FORMAT_L8, all.slice(i * SKIN * SKIN, (i + 1) * SKIN * SKIN))
		skin.generate_mipmaps()
		each.append(skin)
	var skins := Texture2DArray.new()
	skins.create_from_images(each)
	for each_ in [material] + loose:
		each_.set_shader_parameter("skins", skins)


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
