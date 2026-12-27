class_name Hues
extends RefCounted
# The colours the flame burns in after what it ate: outside the older feed, inside the newer one. Everything that shows the
# flame or its light asks here.

const FIRE: Array[Color] = [Color(0.85, 0.25, 0.07), Color(1.0, 0.56, 0.2), Color(1.0, 0.86, 0.5), Color(1.0, 0.98, 0.88)]
const RIM := Color(1.0, 0.68, 0.36)

static var outer := Color(1.0, 0.56, 0.2)
static var inner := Color(1.0, 0.56, 0.2)
# 0 a plain flame, 1 a fed one
static var on := 0.0
# how far the whole room has taken the colour, just after the flame has fed
static var all := 0.0


static func follow(flame: Flame, dt: float) -> void:
	on = move_toward(on, 0.0 if flame.fed.is_empty() else 1.0, dt * 3.0)
	all = maxf(0.0, all - dt * 0.4)
	if flame.fed.is_empty():
		return
	outer = outer.lerp(Feeds.COLORS[flame.fed[0]], minf(1.0, dt * 6.0))
	inner = inner.lerp(Feeds.COLORS[flame.fed[-1]], minf(1.0, dt * 6.0))


# At once, for a world that is shown for the first time.
static func jump(flame: Flame) -> void:
	on = 0.0
	all = 0.0
	follow(flame, 1.0)


# The four layers of its fire.
static func fire() -> Array[Color]:
	var fed: Array[Color] = [Color(outer * 0.62, 1.0), outer, inner.lerp(Color.WHITE, 0.3), inner.lerp(Color.WHITE, 0.82)]
	for i in 4:
		fed[i] = FIRE[i].lerp(fed[i], on)
	return fed


# For a glow, a rim and sparks: what the flame lends to other things.
static func glow(plain: Color, part := 0.0) -> Color:
	return Color(plain.lerp(outer.lerp(inner, part), on), plain.a)


# Sparks add up to white, so they start darker.
static func spark(plain := Art.HOT) -> Color:
	return plain.lerp((outer if randf() < 0.5 else inner) * 0.85, on)


static func paint(floor_paint: ShaderMaterial) -> void:
	floor_paint.set_shader_parameter("feed_out", Vector3(outer.r, outer.g, outer.b))
	floor_paint.set_shader_parameter("feed_in", Vector3(inner.r, inner.g, inner.b))
	floor_paint.set_shader_parameter("feed_on", on)
	floor_paint.set_shader_parameter("feed_all", minf(1.0, all * 1.6) * on)
