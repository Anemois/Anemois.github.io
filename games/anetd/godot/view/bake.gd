class_name Bake
extends RefCounted
## Paints vector shapes once, 4 times too big, and shrinks them into a smooth texture.
## The result holds premultiplied colours: draw it with a BLEND_MODE_PREMULT_ALPHA material.

const PAINT := 4
## Texture pixels per unit in the finished texture.
const KEEP := 2


## painter: a Node2D whose _draw fills (0, 0) to size. Await this.
static func paint(owner: Node, painter: Node2D, size: Vector2i) -> Texture2D:
	if DisplayServer.get_name() == "headless":
		painter.free()
		return ImageTexture.create_from_image(Image.create_empty(size.x * KEEP, size.y * KEEP, false, Image.FORMAT_RGBA8))
	var viewport := SubViewport.new()
	viewport.size = size * PAINT
	viewport.transparent_bg = true
	viewport.disable_3d = true
	viewport.render_target_update_mode = SubViewport.UPDATE_ONCE
	painter.scale = Vector2.ONE * PAINT
	viewport.add_child(painter)
	owner.add_child(viewport)
	await RenderingServer.frame_post_draw
	var image := viewport.get_texture().get_image()
	viewport.queue_free()
	image.shrink_x2()
	image.generate_mipmaps()
	return ImageTexture.create_from_image(image)


static func premult() -> CanvasItemMaterial:
	var material := CanvasItemMaterial.new()
	material.blend_mode = CanvasItemMaterial.BLEND_MODE_PREMULT_ALPHA
	return material


## A colour for drawing something see-through with the premultiplied material.
static func fade(color: Color, alpha: float) -> Color:
	return Color(color.r * alpha, color.g * alpha, color.b * alpha, alpha)


## The same, but added to what is behind it (light).
static func glow(color: Color, strength: float) -> Color:
	return Color(color.r * strength, color.g * strength, color.b * strength, 0.0)
