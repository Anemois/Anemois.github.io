class_name HandTile
extends Tile
## One of the three upgrades of the hand: a small moving sign, a dot per level, the price.

const SIZE := Vector2(92, 124)

var which := 0
var pool: Pool
var time := 0.0


func _init(of: int) -> void:
	super()
	which = of
	size = SIZE


func _process(delta: float) -> void:
	super(delta)
	time += delta * (1.0 + hover_speed())


func hover_speed() -> float:
	return warmth * 0.8


func full() -> bool:
	return pool.hand_price(which) == INF


func _draw() -> void:
	var kindly := Balance.HAND[which]
	var known := pool.hand_known(which)
	var price := pool.hand_price(which)
	var ready := known and price <= pool.light
	back(ready, Style.IVORY)
	var ink := Style.IVORY if ready or full() else (Style.DIM if known else Color(Style.FAINT, 0.45))
	sign_at(Vector2(46, 34), ink)
	Style.text(self, Style.bold(), Vector2(46, 80), kindly.name, 17, ink, HORIZONTAL_ALIGNMENT_CENTER, false)
	var price_text := "full" if full() else Format.number(price)
	Style.text(self, Style.bold(), Vector2(46, 101), price_text, 17, ink if known else Style.FAINT, HORIZONTAL_ALIGNMENT_CENTER, false)
	var most: int = kindly.prices.size()
	for i in most:
		var at := Vector2(46 + (i - (most - 1) * 0.5) * 13.0, 113)
		draw_circle(at, 3.2, Style.GOLD if i < pool.hand[which] else Color(Style.DIM, 0.35))


func sign_at(at: Vector2, ink: Color) -> void:
	match which:
		0:
			# motes that spiral into a ring
			draw_arc(at, 22.0, 0.0, TAU, 40, Color(ink, 0.8), 1.6, true)
			for i in 6:
				var t := fposmod(time * 0.35 + i / 6.0, 1.0)
				draw_circle(at + Vector2.from_angle(i * 1.05 + t * 3.0) * lerpf(20.0, 3.0, t), 2.4, Color(Motes.COLOR if ink == Style.IVORY else ink, minf(1.0, t * 4.0)))
		1:
			# a mote that shines
			var size_now := 6.5 + sin(time * 2.0)
			for i in 8:
				var way := Vector2.from_angle(i * PI / 4.0 + time * 0.2)
				draw_line(at + way * 11.0, at + way * (19.0 if i % 2 else 23.0), Color(ink, 0.7), 1.8, true)
			draw_circle(at, size_now, Motes.COLOR if ink == Style.IVORY else ink, true, -1.0, true)
		2:
			# one ring after another
			for i in 3:
				var t := fposmod(time * 0.4 + i / 3.0, 1.0)
				draw_arc(at, 4.0 + 20.0 * t, 0.0, TAU, 40, Color(ink, (1.0 - t) * 0.95), 2.0, true)
			draw_circle(at, 3.0, ink)


func tip() -> Dictionary:
	var kindly := Balance.HAND[which]
	var level := pool.hand[which]
	var now := ""
	match which:
		0:
			now = "Reach: %d" % int(pool.reach()) + ("" if full() else ", then %d." % int(pool.reach() + kindly.step))
		1:
			now = "Motes give +%d%%" % roundi(level * kindly.step * 100.0) + ("." if full() else ", then +%d%%." % roundi((level + 1) * kindly.step * 100.0))
		2:
			now = "It pays %d%% of the catch" % roundi(pool.echo_share() * 100.0) + ("." if full() else ", then %d%%." % roundi((pool.echo_share() + kindly.step) * 100.0))
	return {"title": kindly.name, "lines": ["For your hand: " + kindly.about.to_lower().left(1) + kindly.about.substr(1), now]}
