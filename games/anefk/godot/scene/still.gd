class_name Still
extends SubViewport
## A picture that is drawn once and kept, for things that rarely change but cost a lot to draw.
## Call refresh() after changing what is in it.


## detail: 0.5 paints it at half size
func fit(area: Vector2, detail := 1.0) -> void:
	# as many pixels as the window really has, in the game's own coordinates
	var window := Vector2(DisplayServer.window_get_size())
	size = Vector2i(window.clamp(Vector2(64, 64), Vector2(2560, 1600)) * detail)
	size_2d_override = Vector2i(area)
	size_2d_override_stretch = true
	refresh()


func refresh() -> void:
	render_target_update_mode = SubViewport.UPDATE_ONCE
