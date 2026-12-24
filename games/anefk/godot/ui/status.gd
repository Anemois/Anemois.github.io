class_name Status
extends Control
## Top left: the light, what comes in, where you are, and what waits further down.

var pool: Pool
## the number on screen runs after the real one
var shown := -1.0
var bump := 0.0


func _init(with: Pool) -> void:
	pool = with
	mouse_filter = MOUSE_FILTER_IGNORE


func _process(delta: float) -> void:
	if shown < 0.0:
		shown = pool.light
	if pool.light > shown + maxf(pool.rate(), 1.0) * 0.5:
		bump = minf(1.0, bump + delta * 6.0)
	else:
		bump = maxf(0.0, bump - delta * 3.0)
	shown = lerpf(shown, pool.light, 1.0 - exp(-12.0 * delta))
	if absf(shown - pool.light) < 0.05:
		shown = pool.light
	queue_redraw()


func _draw() -> void:
	draw_texture_rect(Textures.glow, Rect2(2, 5, 64, 64), false, Color(Style.GOLD, 0.75 + 0.25 * bump))
	draw_circle(Vector2(34, 37), 9.0 + bump * 2.0, Style.IVORY, true, -1.0, true)
	# a golden spark for every golden catch that waits in the lantern
	for i in pool.charges:
		for n in 5:
			var spot := Vector2(34, 37) + Vector2.from_angle(Time.get_ticks_msec() * 0.0016 + TAU * i / pool.charges - n * 0.13) * 27.0
			var small := 13.0 - 2.0 * n
			draw_texture_rect(Textures.glow, Rect2(spot.x - small, spot.y - small, small * 2.0, small * 2.0), false, Color(1.0, 0.80, 0.38, 1.0 - 0.18 * n))
			if n == 0:
				draw_circle(spot, 3.2, Color("fff0c0"), true, -1.0, true)
	if pool.shine > 0.0:
		# the afterglow of a catch runs out around the light
		draw_texture_rect(Textures.glow, Rect2(-14, -11, 96, 96), false, Color(Style.GOLD, 0.30))
		draw_arc(Vector2(34, 37), 19.0, 0.0, TAU, 40, Color(Style.GOLD, 0.18), 3.0, true)
		draw_arc(Vector2(34, 37), 19.0, -PI * 0.5, -PI * 0.5 + TAU * pool.shine / Balance.SHINE_MOST, 40, Style.GOLD, 3.0, true)
	var font := Style.bold()
	var wide := Style.text(self, font, Vector2(60, 53), Format.number(shown), 46, Style.IVORY.lerp(Color.WHITE, bump * 0.6))
	Style.text(self, Style.plain(), Vector2(70 + wide, 53), "light", 20, Color(Style.IVORY, 0.75))
	if pool.income() > 0.0:
		Style.text(self, Style.plain(), Vector2(62, 81), "+%s a second%s" % [Format.number(pool.income()), ", shining" if pool.shine > 0.0 else ""], 20,
			Style.GOLD if pool.shine > 0.0 else Style.IVORY)

	var here: String = Balance.PLACES[pool.place].name
	var down := Format.depth(Balance.SPECIES[pool.place * Balance.PER_PLACE].depth)
	Style.text(self, Style.bold(), Vector2(24, 117), "%s, %s down" % [here, down], 18, Color(Style.IVORY, 0.85))
	var next := pool.next_kind()
	if pool.season >= 0:
		var kindly := Balance.SPECIES[pool.season]
		var where: String = "" if Pool.place_of(pool.season) == pool.place else " in " + Balance.PLACES[Pool.place_of(pool.season)].name.replace("The", "the")
		Style.text(self, Style.bold(), Vector2(24, 149 if next < 0 else 199), "%s season%s: x%d for %d s" % [kindly.name, where, int(Balance.SEASON_GAIN), ceili(pool.season_in)],
			18, Looks.HUES[pool.season].lerp(Color.WHITE, 0.3))
	if next < 0:
		return
	draw_rect(Rect2(24, 126, 190, 3), Color(Style.IVORY, 0.16))
	var depth: float = Balance.SPECIES[next].depth
	var what := "Another place" if next % Balance.PER_PLACE == 0 else "Something stirs"
	var way := pool.way()
	var wish := Stirs.wish(pool)
	if wish:
		# the Pool itself wakes first
		depth = wish.depth
		what = "Something stirs"
		way = wish.way
	draw_rect(Rect2(24, 126, 190 * way, 3), Color(Style.IVORY, 0.8))
	Style.text(self, Style.plain(), Vector2(24, 149), "%s at %s" % [what, Format.depth(depth)], 17, Style.DIM)
	Style.text(self, Style.plain(), Vector2(24, 171), "Your light reaches %s" % Format.depth(pool.depth()), 17, Style.FAINT)
