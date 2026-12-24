class_name Beam
extends Control
## The balance between the two species of a place: whose share of the light is how large, who leads the water, and
## what the buy under the pointer would do to it.

const SIZE := Vector2(350, 32)
const WARN := Color("ff9c7a")

var pool: Pool
var where := 0
## the first species' share on screen: slides after the real one
var shown := 0.5
## what Pool.outlook says about the tile under the pointer, or empty
var ahead := {}
var pulse := 0.0


func _init(with: Pool) -> void:
	pool = with
	size = SIZE
	mouse_filter = MOUSE_FILTER_IGNORE


func go_to(place: int) -> void:
	where = place
	shown = pool.share_of(place * Balance.PER_PLACE)


## Two lives have to be known before there is anything to weigh.
func matters() -> bool:
	var kinds := Pool.kinds_in(where)
	return pool.known(kinds[1]) and (pool.molts[kinds[0]] > 0 or pool.molts[kinds[1]] > 0)


func look_at(kind: int, amount: int) -> void:
	ahead = pool.outlook(kind, amount) if kind >= 0 and matters() else {}


func _process(delta: float) -> void:
	visible = matters()
	shown = lerpf(shown, pool.share_of(where * Balance.PER_PLACE), 1.0 - exp(-5.0 * delta))
	pulse = maxf(0.0, pulse - delta * 0.7)
	queue_redraw()


static func names(kind: int) -> String:
	return "Jellies" if kind == 2 else Balance.SPECIES[kind].name + "s"


## What to say: {text, color}.
func words() -> Dictionary:
	var now := pool.leader(where)
	if ahead and ahead.leader != now:
		if now >= 0 and ahead.leader < 0:
			return {"text": "Ends the %s' lead: %s%s a second" % [names(now), "" if ahead.rate < 0.0 else "+", signed(ahead.rate)], "color": WARN}
		return {"text": "The %s would lead: %s" % [names(ahead.leader), Lead.SAYS[ahead.leader]], "color": Looks.HUES[ahead.leader].lerp(Color.WHITE, 0.3)}
	if ahead and ahead.rate < 0.0:
		return {"text": "Weakens %s lead: %s a second" % ["the " + names(now) + "'" if now >= 0 else "the", signed(ahead.rate)], "color": WARN}
	if now >= 0:
		return {"text": "%s lead: %s" % [names(now), Lead.SAYS[now]], "color": Looks.HUES[now].lerp(Color.WHITE, 0.35)}
	return {"text": "Nobody leads: two thirds of the light would do it", "color": Style.DIM}


static func signed(value: float) -> String:
	return ("-" if value < 0.0 else "") + Format.number(absf(value))


func _draw() -> void:
	var said := words()
	Style.text(self, Style.bold(), Vector2(size.x * 0.5, 16), said.text, 16, said.color, HORIZONTAL_ALIGNMENT_CENTER)
	var kinds := Pool.kinds_in(where)
	var bar := Rect2(4, 23, size.x - 8, 6)
	var now := pool.leader(where)
	draw_rect(bar.grow(1.5), Color(Style.INK, 0.65))
	for side in 2:
		var leads := kinds[side] == now
		var from := bar.position.x + (0.0 if side == 0 else bar.size.x * shown)
		var wide := bar.size.x * (shown if side == 0 else 1.0 - shown)
		var hue := Looks.HUES[kinds[side]]
		draw_rect(Rect2(from, bar.position.y, wide, bar.size.y), Color(hue, 0.95 if leads else 0.42))
		if leads:
			draw_texture_rect(Textures.glow, Rect2(from - 12.0, bar.position.y - 13.0, wide + 24.0, 32.0), false, Color(hue, 0.30 + 0.5 * pulse))
	# from here on, on either side, a species leads fully
	for mark: float in [1.0 - Balance.LEAD_FULL, Balance.LEAD_FULL]:
		draw_rect(Rect2(bar.position.x + bar.size.x * mark - 1.0, bar.position.y - 3.0, 2.0, bar.size.y + 6.0), Color(Style.IVORY, 0.65))
	draw_circle(Vector2(bar.position.x + bar.size.x * shown, bar.get_center().y), 6.0, Style.IVORY, true, -1.0, true)
	if ahead:
		var beat := 0.55 + 0.35 * sin(Time.get_ticks_msec() * 0.008)
		var to := Vector2(bar.position.x + bar.size.x * float(ahead.share), bar.get_center().y)
		draw_line(Vector2(bar.position.x + bar.size.x * shown, to.y), to, Color(Style.IVORY, beat), 3.0)
		draw_arc(to, 6.0, 0.0, TAU, 24, Color(said.color.lerp(Color.WHITE, 0.3), beat + 0.1), 2.0, true)
