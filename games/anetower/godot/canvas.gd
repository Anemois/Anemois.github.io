extends Node2D
## A fixed 1280 x 720 page. A region has one action for both touch and mouse.
const Book := preload("book.gd")
const Duel := preload("duel.gd")
const Gallery := preload("gallery.gd")
const GOLD := Color("ffdb92")
const IVORY := Color("fff6dc")
const AQUA := Color("80e9d1")
const RED := Color("ff897a")
const DIM := Color("c3c5d5")
const DARK := Color("0b1020")
const PANEL := Color("12192df5")
const EDGE := Color("596075")
const CENTER := HORIZONTAL_ALIGNMENT_CENTER
var art := Gallery.new()
var zones: Dictionary = {}
var clock := 0.0
var pointer := Vector2(-1, -1)
var font: Font = ThemeDB.fallback_font
var shade := GradientTexture2D.new()


func setup() -> void:
	add_child(art)
	shade.gradient = Gradient.new()
	shade.gradient.colors = PackedColorArray([Color("05091900"), Color("050919ff")])
	shade.fill_from = Vector2(0, 0)
	shade.fill_to = Vector2(0, 1)
	shade.height = 128


func text(s: String, x: float, y: float, size: int, color := IVORY, width := -1.0) -> void:
	var alignment := CENTER if width > 0 else HORIZONTAL_ALIGNMENT_LEFT
	draw_string(font, Vector2(x, y), s, alignment, width, size, color)


func center(s: String, x: float, y: float, size: int, color := IVORY) -> void:
	text(s, x - 600, y, size, color, 1200)


func box(rect: Rect2, fill := PANEL, edge := EDGE) -> void:
	draw_rect(rect, fill)
	draw_rect(rect, edge, false, 1.5, true)


func diamond(at: Vector2, radius: float, color: Color) -> void:
	if radius < .5:
		return
	draw_colored_polygon(PackedVector2Array([at + Vector2.UP * radius, at + Vector2.RIGHT * radius,
		at + Vector2.DOWN * radius, at + Vector2.LEFT * radius]), color)


func paw(at: Vector2, color := GOLD) -> void:
	draw_circle(at + Vector2(0, 3), 5, color)
	for i in 4:
		var angle := -2.8 + .82 * i
		draw_circle(at + Vector2.from_angle(angle) * 8, 2.5, color)


func rule(x: float, y: float, width: float, tint := GOLD) -> void:
	draw_line(Vector2(x, y), Vector2(x + width, y), Color(tint, .55), 1.0, true)
	diamond(Vector2(x, y), 3, tint)
	diamond(Vector2(x + width, y), 3, tint)


func zone(rect: Rect2, action: String) -> bool:
	if action.is_empty():
		return false
	zones[action] = rect
	return rect.has_point(pointer)


func button(rect: Rect2, label: String, action: String, tint := GOLD, solid := false, size := 21) -> void:
	var hover := zone(rect, action)
	if action.is_empty():
		tint = Color("8591a6")
		solid = false
	var bright := hover or solid
	var fill := tint.lightened(.2 if hover else 0.0) if bright else DARK.lerp(tint, .08)
	box(rect, fill, tint)
	center(label, rect.get_center().x, rect.get_center().y + size * .34, size, DARK if bright else tint)


func picture(id: String, rect: Rect2, tint := Color.WHITE) -> void:
	var texture := art.get_art(id)
	if texture:
		draw_texture_rect(texture, rect, false, tint)


func backdrop(id: String, dim: float) -> void:
	var full := Rect2(0, 0, 1280, 720)
	draw_rect(full, DARK)
	picture("backdrops/" + id, full)
	draw_rect(full, Color(DARK, dim))
	draw_texture_rect(shade, Rect2(0, 252, 1280, 468), false)
	for i in 46:
		var x := fposmod(i * 173.7 + sin(clock + i) * 17, 1280)
		var y := fposmod(i * 61.0 - clock * (6 + i % 12), 720)
		diamond(Vector2(x, y), 1.0 + i % 3, Color(GOLD, .35 + .25 * sin(i + clock * 1.7)))


func bar(rect: Rect2, ratio: float, tint: Color) -> void:
	draw_rect(rect, Color("040612"))
	rect.size.x *= clampf(ratio, 0, 1)
	draw_rect(rect, tint)


func effect_text(c: Dictionary) -> String:
	match c.effect:
		"free_strikes": return "Next Strike free"
		"overprint": return "+%d per free card" % c.amount
	return "+%d %s" % [c.amount, c.effect] if c.amount else ""


func deck_row(rect: Rect2, c: Dictionary, action: String, marked := false) -> void:
	var hot := zone(rect, action)
	var tint := RED if c.suit == "Strike" else AQUA
	var fill := DARK.lerp(GOLD, .19) if marked else (EDGE if hot else DARK)
	box(rect, fill, GOLD if marked else (tint if action else EDGE))
	var x := rect.get_center().x
	var y := rect.position.y
	center("%s   /   %d energy" % [c.name, c.cost], x, y + 27, 20, tint)
	var stats: PackedStringArray = []
	if c.damage:
		stats.append("%d dmg" % c.damage)
	if c.block:
		stats.append("%d block" % c.block)
	if c.amount:
		stats.append(effect_text(c))
	center("   ".join(stats), x, y + 54, 18)


func card(rect: Rect2, data: Dictionary, action: String, key := "") -> void:
	var tint := RED if data.suit == "Strike" else AQUA
	var hot := zone(rect, action)
	if hot:
		rect.position.y -= 9
	var pos := rect.position
	var x := rect.get_center().x
	var y := pos.y
	box(rect, DARK.lerp(tint, .23 if hot else .09), GOLD if hot else tint)
	draw_rect(rect.grow(-5), Color(tint, .25), false)
	var gilt: bool = data.effect in ["free_strikes", "overprint"]
	if gilt:
		rule(pos.x + 14, y, rect.size.x - 28)
		diamond(Vector2(x, y), 8, GOLD)
		diamond(Vector2(x, y), 4, DARK)
	diamond(pos + Vector2(25, 26), 20, GOLD if data.get("discounted", false) else tint)
	center(str(data.cost), pos.x + 25, y + 33, 20, DARK)
	center(data.suit.to_upper(), x + 8, y + 31, 15, tint)
	if key:
		text(key, rect.end.x - 24, y + 31, 16, DIM)
	center(data.name, x, y + 66, 22, IVORY)
	rule(pos.x + 22, y + 82, rect.size.x - 44, Color(tint, .6))
	var lines: Array[String] = []
	if data.get("cut", false) and key:
		lines.append("Cut a link")
	elif data.damage:
		lines.append("%d damage" % data.damage)
	if data.block:
		lines.append("%d block" % data.block)
	if data.amount:
		lines.append(effect_text(data))
	for i in lines.size():
		center(lines[i], x, y + 115 + i * 28, 18 if gilt and i else 20, tint if i else IVORY)
	if not data.get("trick", {}).is_empty():
		paw(Vector2(x - 55, y + 164))
		center("+%d %s" % [data.trick.bonus, data.trick.stat], x + 12, y + 171, 18, GOLD)
	elif gilt:
		center("this turn", x, y + 168, 17, GOLD)
	if not action:
		draw_rect(rect, Color(DARK, .42))
