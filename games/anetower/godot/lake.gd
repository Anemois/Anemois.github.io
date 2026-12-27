extends RefCounted
## Illustrated fork and the live crossing. All distances are saved by the duel.
const Page := preload("canvas.gd")
const Crossing := preload("crossing.gd")
const FROST := Color("9ce6ff")


static func lantern(p: Page, at: Vector2, lit: bool) -> void:
	var ink := p.GOLD if lit else p.EDGE
	if lit:
		p.draw_circle(at, 21 + 3 * sin(p.clock * 3 + at.x), Color(ink, .12))
		p.draw_circle(at, 12, Color(ink, .25))
	p.draw_line(at + Vector2.UP * 13, at + Vector2.DOWN * 14, ink, 2)
	p.box(Rect2(at - Vector2(6, 8), Vector2(12, 16)), ink if lit else p.DARK, ink)
	p.diamond(at, 4, p.IVORY if lit else ink)


static func ferry(p: Page, x: float, y: float, lights: int) -> void:
	var at := Vector2(x, y + 2 * sin(p.clock * 2))
	p.draw_set_transform(at, .025 * sin(p.clock * 1.6))
	var hull := PackedVector2Array([Vector2(-64, -10), Vector2(-37, -4), Vector2(35, -4),
		Vector2(66, -15), Vector2(45, 6), Vector2(-46, 6), Vector2(-64, -10)])
	p.draw_colored_polygon(hull.slice(0, 6), p.DARK)
	p.draw_polyline(hull, FROST, 2, true)
	p.draw_polyline(PackedVector2Array([Vector2(-25, -5), Vector2(-25, -38),
		Vector2(24, -38), Vector2(24, -5)]), p.GOLD, 2, true)
	p.draw_polyline(PackedVector2Array([Vector2(-37, -36), Vector2(0, -47),
		Vector2(37, -36)]), FROST, 3, true)
	for i in Crossing.GOAL:
		lantern(p, Vector2(-11 + 22 * i, -23), i < lights)
	p.draw_set_transform(Vector2.ZERO)
	for i in 8:
		var wave := Vector2(x + 8 * sin(p.clock * 2 + i), y + 11 + 4 * i)
		var span := Vector2(45 - 5 * i, 0)
		p.draw_line(wave - span, wave + span, Color(FROST, .46 - i * .05), 2)


static func fork(p: Page) -> void:
	p.draw_rect(Rect2(0, 0, 1280, 720), p.DARK)
	p.picture("skills/crash", Rect2(0, 62, 1280, 533))
	p.draw_texture_rect(p.shade, Rect2(0, 175, 1280, 418), false)
	p.box(Rect2(52, 101, 623, 230), Color("080f22e8"), FROST)
	p.text("06 F    /    SHIRO’S PROMISE", 83, 144, 19, FROST)
	p.text("The last crossing", 80, 205, 46)
	p.text("Shiro silenced the bells to keep the ice from breaking.", 83, 248, 21)
	p.text("A hundred winters later, children wait on the shore.", 83, 281, 21)
	p.text("“You promised you’d get us home.”", 83, 311, 20, FROST)
	ferry(p, 920 + sin(p.clock * .6) * 32, 387, 2)
	for i in 2:
		var road: Dictionary = Crossing.ROADS[Crossing.ICE if i == 0 else Crossing.FERRY]
		var rect := Rect2(52 + 600 * i, 441, 576, 196)
		var x := rect.get_center().x
		var tint := FROST if i == 0 else p.GOLD
		var hot := p.zone(rect, "pick:%d" % i)
		p.box(rect, p.DARK.lerp(tint, .19 if hot else .07), tint)
		p.center("DUEL    /    Lake fire" if i == 0 else "ELITE    /    The Ferryman", x, 477, 18, tint)
		p.center(road.title, x, 522, 29)
		p.center(road.trial % Crossing.GOAL, x, 558, 21)
		p.rule(x - 135, 581, 270, tint)
		p.center(road.aid, x, 614, 20, tint)
	p.center("Keep your promise to win the fight and earn help. Defeating the foe first gives only the usual rewards.", 640, 682, 19, p.DIM)


static func progress(p: Page, f: Dictionary) -> void:
	var ice: bool = f.foe == Crossing.ICE
	var cracked: bool = f.get("cracked", false)
	var count: int = f.get("distance", 0)
	var tone := p.RED if cracked else (FROST if ice else p.GOLD)
	p.box(Rect2(433, 292, 414, 169), p.PANEL, tone)
	if ice:
		for i in Crossing.GOAL:
			lantern(p, Vector2(485 + i * 44, 334), i < count and not cracked)
	else:
		ferry(p, 510, 349, count)
	var step := "Escorts" if ice else "Bells"
	p.center("Ice broken" if cracked else "%s    %d / %d" % [step, count, Crossing.GOAL], 703, 342, 23, tone)
	var goal := "Block the whole hit, then end turn." if ice else "Break the seal, then use Crash."
	var cost := "Using Crash breaks the ice." if ice else "Crash then rings instead of dealing damage."
	p.center("The villagers turn back." if cracked else goal, 640, 401, 20)
	p.center("Defeat Lake fire to move on." if cracked else cost, 640, 435, 17, tone)
