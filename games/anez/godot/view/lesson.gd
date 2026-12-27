class_name Lesson
extends RefCounted
## What would have saved whoever has just died, read off the World as it is at that moment, so that it is true: the can
## that lay nearest, or the generator with petrol still in it. When petrol could not have helped, it says nothing and
## Words.lost gives the reason.

const JUST := 2.5  # seconds of dark: whoever died sooner was caught in the light


## out: when it went dark for the last time, died, cans (seconds of light each, the nearest first), steps to the nearest,
## kind ("can", "arms" when it was in theirs, "broken") and text, two lines. Empty when petrol would not have helped.
static func of(world: World, me: int, died: float) -> Dictionary:
	var i := world.player(me)
	if not i or world.last_run or world.out_at < 0.0 or world.kind == Kinds.STORM or died >= World.NIGHT_TIME or died - world.out_at < JUST:
		return {}
	var out := {"out": world.out_at, "died": died, "cans": [], "steps": 0}
	# with friends the block falls for everybody, also for who is on their feet or went down long before
	out.fell = world.phase == World.LOST and world.players.size() > 1
	var first := "IT WENT DARK, AND %s LATER %s." % [Words.seconds(died - world.out_at), "THE BLOCK FELL" if out.fell else "YOU WERE DEAD"]
	if not world.power and world.fuel > 1.0:
		out.kind = "broken"
		out.cans = [roundi(world.fuel)]
		out.text = [first, "THE TANK STILL HELD %d SECONDS OF LIGHT: HOLD E AT THE GENERATOR." % roundi(world.fuel)]
		return out
	if world.cans.is_empty():
		return {}
	var rows: Array[Array] = []
	for c in world.cans:
		rows.append([Steps.between(i.pos, Vector2(c.x, c.y)), int(c.z)])
	rows.sort()
	for r in rows:
		(out.cans as Array).append(r[1])
	out.steps = maxi(1, roundi(rows[0][0] as float))
	var light := "%d SECONDS OF LIGHT" % rows[0][1]
	if rows[0][0] < 1.2:
		out.kind = "arms"
		out.text = [first, "THE CAN IN YOUR ARMS WAS %s, %d STEPS FROM THE TANK." % [light, roundi(Steps.between(i.pos, Block.GENERATOR))]]
	else:
		out.kind = "can"
		out.text = [first, "THE CAN %d STEPS AWAY WAS %s." % [out.steps, light]]
	return out


## One line for a friend who has bled out while the others go on.
static func short(lesson: Dictionary) -> String:
	match lesson.get("kind", ""):
		"can": return "DARK FOR %s. A CAN LAY %d STEPS AWAY: +%d" % [Words.seconds(lesson.died - lesson.out), lesson.steps, lesson.cans[0]]
		"arms": return "DARK FOR %s, AND +%d IN YOUR ARMS" % [Words.seconds(lesson.died - lesson.out), lesson.cans[0]]
		"broken": return "THE TANK STILL HELD %d SECONDS: HOLD E THERE" % lesson.cans[0]
	return ""


# --- the night as a bar ---

## Amber while the light was on, dark after it, the cans that were left as the light they would have been, the place
## where you died, and the sun.
static func bar(hud: Hud, world: World, lesson: Dictionary, box: Rect2, strong: float) -> void:
	hud.draw_rect(box.grow(4), Color(Hud.INK, strong))
	var per := box.size.x / World.NIGHT_TIME
	var died := minf(lesson.get("died", world.lost_at) as float, World.NIGHT_TIME)
	hud.draw_rect(box, Color(Petrol.DEEP_BLUE, strong))
	hud.draw_rect(Rect2(box.position, Vector2(died * per, box.size.y)), Color(Hud.AMBER, strong))
	for b in world.blackouts:
		hud.draw_rect(Rect2(box.position.x + b.x * per, box.position.y, maxf(0.0, minf(b.y, died) - b.x) * per, box.size.y), Color(0.02, 0.02, 0.06, strong))
	if lesson:
		# one can after the other, from the moment it went dark: they come in while one reads
		var from: float = box.position.x + lesson.out * per
		for k in lesson.cans.size():
			var come := clampf(hud.age * 1.6 - 1.2 - k * 0.6, 0.0, 1.0)
			var wide := minf(lesson.cans[k] * per, box.end.x - from)
			if wide < 3.0:
				break
			var beat := 0.38 + 0.14 * sin(hud.age * 5.0) if k == 0 else 0.16
			var ghost := Rect2(from + 1, box.position.y + 1, (wide - 2) * come, box.size.y - 2)
			hud.draw_rect(ghost, Color(Hud.AMBER, beat * strong * come))
			hud.draw_rect(ghost, Color(Hud.AMBER, strong * come), false, 3.0 if k == 0 else 1.5)
			if wide > 44.0 and come >= 1.0:
				var middle := from + wide * 0.5
				var line := box.position.x + died * per
				if absf(middle - line) < 28.0:  # beside the line where you died, on the side with more room
					middle = line + (28.0 if from + wide - line > line - from else -28.0)
				hud.write("+%d" % lesson.cans[k], Vector2(middle, box.get_center().y + 8), 24, Color(Hud.PAPER, strong), 0.5)
			from += wide
	var x := box.position.x + died * per
	hud.draw_rect(Rect2(x - 2, box.position.y - 8, 4, box.size.y + 16), Color(Hud.RED, strong))
	hud.write("THE BLOCK FELL" if lesson.get("fell", false) else "YOU DIED", Vector2(clampf(x, box.position.x + 40, box.end.x - 40), box.end.y + 26), 19, Color(Hud.RED.lightened(0.25), strong), 0.5)
	if lesson and lesson.out * per > 130.0 and (died - lesson.out) * per > 0.0:
		hud.write("LIGHT", Vector2(box.position.x + 10, box.get_center().y + 7), 20, Color(Hud.DARK, strong), 0.0, false)
	var sun := Vector2(box.end.x + 26, box.get_center().y)
	hud.draw_circle(sun, 9.0, Color(Hud.AMBER, strong))
	for k in 8:
		var way := Vector2.from_angle(k * TAU / 8.0)
		hud.draw_line(sun + way * 12.0, sun + way * 17.0, Color(Hud.AMBER, strong), 3.0)
