class_name Status
extends Control
## Top left: the light, what comes in, how deep the pool is and what waits further down.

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
	var font := Style.bold()
	var wide := Style.text(self, font, Vector2(60, 53), Format.number(shown), 46, Style.IVORY.lerp(Color.WHITE, bump * 0.6))
	Style.text(self, Style.plain(), Vector2(70 + wide, 53), "light", 20, Color(Style.IVORY, 0.75))
	if pool.rate() > 0.0:
		Style.text(self, Style.plain(), Vector2(62, 81), "+%s a second" % Format.number(pool.rate()), 20, Style.IVORY)

	var stage := pool.stage()
	var i := int(stage)
	Style.text(self, Style.plain(), Vector2(24, 116), "%s, %s deep" % [Balance.STAGES[i], Format.depth(pool.depth())], 17, Style.DIM)
	if i < Balance.SPECIES.size() - 1:
		draw_rect(Rect2(24, 125, 190, 3), Color(Style.IVORY, 0.16))
		draw_rect(Rect2(24, 125, 190 * (stage - i), 3), Color(Style.IVORY, 0.8))
		Style.text(self, Style.plain(), Vector2(24, 148), "Something stirs at %s" % Format.depth(Balance.SPECIES[i + 1].depth), 17, Style.FAINT)
