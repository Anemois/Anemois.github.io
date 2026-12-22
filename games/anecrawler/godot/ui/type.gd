class_name Type
extends RefCounted
# Text, made to look carved out of the one built-in font.

static var plain: Font
static var bold: FontVariation
static var wide: FontVariation


static func prepare() -> void:
	if plain != null:
		return
	plain = ThemeDB.fallback_font
	bold = FontVariation.new()
	bold.base_font = plain
	bold.variation_embolden = 0.6
	bold.spacing_glyph = 1
	wide = FontVariation.new()
	wide.base_font = plain
	wide.variation_embolden = 1.1
	wide.spacing_glyph = 9


# align: 0 starts at p, 0.5 is centred on it, 1 ends there. p.y is the baseline.
static func write(on: CanvasItem, text: String, p: Vector2, size: int, color: Color, align := 0.5, font: Font = bold) -> void:
	var from := p - Vector2(font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x * align, 0)
	on.draw_string_outline(font, from, text, HORIZONTAL_ALIGNMENT_LEFT, -1, size, maxi(6, size / 5), Color(0.02, 0.015, 0.02, color.a))
	on.draw_string(font, from, text, HORIZONTAL_ALIGNMENT_LEFT, -1, size, color)


static func clock(seconds: float) -> String:
	return "%d:%02d" % [int(seconds) / 60, int(seconds) % 60]


static func roman(n: int) -> String:
	return ["0", "I", "II", "III", "IV", "V"][clampi(n, 0, 5)]
