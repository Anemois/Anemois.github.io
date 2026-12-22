class_name WonderTile
extends Tile
## The wonder of one place: a moving sign, a dot per level, the price.

const SIZE := Vector2(120, 124)
const HUES: Array[Color] = [Color("8fe0cf"), Color("cfe6ee"), Color("8bd4ff")]

var which := 0
var pool: Pool
var time := 0.0


func _init(of: int) -> void:
	super()
	which = of
	size = SIZE


func _process(delta: float) -> void:
	super(delta)
	time += delta * (1.0 + warmth * 0.8)


func full() -> bool:
	return pool.wonder_price(which) == INF


func _draw() -> void:
	var hue := HUES[which]
	var known := pool.wonder_known(which)
	var price := pool.wonder_price(which)
	var ready := known and price <= pool.light
	back(ready, hue, (0.5 + 0.5 * sin(time * 5.0)) if ready else 0.0)
	var ink := hue if ready or pool.wonders[which] > 0 else Color(Style.DIM, 1.0 if known else 0.4)
	var middle := size.x * 0.5
	sign_at(Vector2(middle, 35), ink)
	Style.text(self, Style.bold(), Vector2(middle, 82), Balance.WONDERS[which].name, 19, ink.lerp(Color.WHITE, 0.3) if known else Color(Style.FAINT, 0.7), HORIZONTAL_ALIGNMENT_CENTER, false)
	Style.text(self, Style.bold(), Vector2(middle, 102), "full" if full() else Format.number(price), 17, Style.IVORY if ready else Style.FAINT, HORIZONTAL_ALIGNMENT_CENTER, false)
	var most: int = Balance.WONDERS[which].prices.size()
	for i in most:
		draw_circle(Vector2(middle + (i - (most - 1) * 0.5) * 14.0, 113), 3.4, Style.GOLD if i < pool.wonders[which] else Color(Style.DIM, 0.35), true, -1.0, true)


func sign_at(at: Vector2, ink: Color) -> void:
	match which:
		0:
			# arms that wind into the middle
			for arm in 3:
				var points := PackedVector2Array()
				for i in 14:
					var t := i / 13.0
					points.append(at + Vector2.from_angle(arm * TAU / 3.0 + t * 3.4 + time * 0.9) * lerpf(25.0, 3.0, t))
				draw_polyline(points, Color(ink, 0.85), 2.0, true)
		1:
			# a few fish that swim in place
			for i in 7:
				var spot := at + Vector2([22, 8, 9, -7, -6, -20, -24][i], [0, -10, 9, -2, 17, -13, 6][i]) + Vector2(sin(time * 1.3 + i) * 2.0, cos(time * 1.7 + i * 2.0) * 2.0)
				var wag := sin(time * 7.0 + i) * 2.0
				draw_colored_polygon(PackedVector2Array([spot + Vector2(7, 0), spot + Vector2(0, -3.4), spot + Vector2(-9, -3.0 + wag), spot + Vector2(-6, wag * 0.5), spot + Vector2(-9, 3.0 + wag), spot + Vector2(0, 3.4)]), ink)
		2:
			# a sweep with sparks behind it
			for i in 9:
				var t := i / 8.0
				var a := time * 1.6 - t * 2.6
				var spot := at + Vector2(cos(a) * 26.0, sin(a) * 17.0)
				draw_circle(spot, lerpf(5.0, 1.2, t), Color(ink, 1.0 - t * 0.75), true, -1.0, true)


func share(level: int) -> float:
	return Balance.SHOAL_SHARE[level] * (Balance.LOOSE_SHOAL if pool.has("loose") else 1.0)


func tip() -> Dictionary:
	var level := pool.wonders[which]
	var kindly := Balance.WONDERS[which]
	if not pool.wonder_known(which):
		return {"title": "Something in the water", "lines": ["A wonder of this place, for %s light." % Format.number(pool.wonder_price(which))]}
	var now := ""
	match which:
		0:
			now = "Long catches come together in it by themselves." if level == 0 else ("Next: a wider and stronger whirl." if level == 1 else "It can't get any wider.")
		1:
			now = "It brings %d%% of what your creatures give" % roundi(share(level) * 100.0)
			now += ", also while you are away." if full() else (", then %d%%, also while you are away." % roundi(share(level + 1) * 100.0))
			if level == 0:
				now = "+%d%% of what your creatures give, also while you are away." % roundi(share(1) * 100.0)
		2:
			now = "Up to %d wake in one sweep" % Balance.SPARK_MOST[maxi(level, 1)] + ("." if full() or level == 0 else ", then %d." % Balance.SPARK_MOST[level + 1])
	return {"title": kindly.name, "lines": [kindly.about, now]}
