class_name Style
## Colours, fonts and the few drawing helpers that the whole interface shares.

const IVORY := Color("f3e6c4")
const DIM := Color("a9b3a8")
const FAINT := Color("8b9a96")
const INK := Color("06131a")
const PANEL := Color(0.022, 0.066, 0.088, 0.80)
const GOLD := Color("ffd98a")

static var heavy: FontVariation


static func plain() -> Font:
	return ThemeDB.fallback_font


static func bold() -> Font:
	if heavy == null:
		heavy = FontVariation.new()
		heavy.base_font = ThemeDB.fallback_font
		heavy.variation_embolden = 0.55
	return heavy


## Text with a dark edge, so it reads on bright water too. at is the baseline: its start, middle or end.
static func text(on: CanvasItem, font: Font, at: Vector2, words: String, size: int, color: Color,
		align := HORIZONTAL_ALIGNMENT_LEFT, edge := true) -> float:
	var wide := font.get_string_size(words, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x
	if align == HORIZONTAL_ALIGNMENT_CENTER:
		at.x -= wide * 0.5
	elif align == HORIZONTAL_ALIGNMENT_RIGHT:
		at.x -= wide
	if edge:
		on.draw_string_outline(font, at, words, HORIZONTAL_ALIGNMENT_LEFT, -1, size, 6, Color(INK, 0.55 * color.a))
	on.draw_string(font, at, words, HORIZONTAL_ALIGNMENT_LEFT, -1, size, color)
	return wide


static func box(fill: Color, line := Color.TRANSPARENT, corner := 14, thick := 1) -> StyleBoxFlat:
	var made := StyleBoxFlat.new()
	made.bg_color = fill
	made.border_color = line
	made.set_border_width_all(thick if line.a > 0.0 else 0)
	made.set_corner_radius_all(corner)
	made.anti_aliasing_size = 0.8
	return made
