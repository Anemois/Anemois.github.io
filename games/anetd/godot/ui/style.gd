class_name Style
extends RefCounted
## Boxes, labels and buttons that all look the same.


static func box(color: Color, corner := 14, edge := Color(1, 1, 1, 0.10), margin := 14) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.set_corner_radius_all(corner)
	style.set_border_width_all(1)
	style.border_color = edge
	style.content_margin_left = margin
	style.content_margin_right = margin
	style.content_margin_top = margin * 0.6
	style.content_margin_bottom = margin * 0.6
	return style


static func label(text: String, size := 18, color := Look.CREAM) -> Label:
	var made := Label.new()
	made.text = text
	made.add_theme_font_size_override("font_size", size)
	made.add_theme_color_override("font_color", color)
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return made


static func button(text: String, size := 18) -> Button:
	var made := Button.new()
	made.text = text
	made.focus_mode = Control.FOCUS_NONE
	made.add_theme_font_size_override("font_size", size)
	dress(made)
	return made


static func dress(made: Button, corner := 12) -> void:
	made.add_theme_stylebox_override("normal", box(Look.PANEL, corner))
	made.add_theme_stylebox_override("hover", box(Look.PANEL.lightened(0.12), corner, Color(1, 1, 1, 0.3)))
	made.add_theme_stylebox_override("pressed", box(Look.PANEL.darkened(0.3), corner, Look.ACCENT))
	made.add_theme_stylebox_override("disabled", box(Color(Look.PANEL, 0.7), corner, Color(1, 1, 1, 0.05)))
	for state: String in ["font_color", "font_hover_color", "font_pressed_color"]:
		made.add_theme_color_override(state, Look.CREAM)
	made.add_theme_color_override("font_disabled_color", Color(Look.SOFT, 0.55))
