extends RefCounted
## Above the roofs. The windows below and the lights in the sky remember
## which hours went home, even after the player has used both signals.
const Page := preload("canvas.gd")
const Lamps := preload("lamps.gd")
const Chorus := preload("chorus.gd")
const EMBER := Color("ffb36d")


static func rooftops(p: Page, lights: int) -> void:
	p.backdrop("vault", .75)
	var moon := Vector2(232, 232)
	for i in range(6, 0, -1):
		p.draw_circle(moon, 136 + 16 * i, Color("adcfff", .043))
	p.draw_circle(moon, 136, Color("ffeaca"))
	p.draw_arc(moon, 150, 0, TAU, 96, p.GOLD, 1.5, true)
	for layer in 2:
		var tile := 54 + 39 * layer
		var ink := Color("2f3253") if layer == 0 else Color("15192d")
		for i in range(1 + 1280 / tile):
			var x := tile * i
			var y := 304 + (i * 43 + layer * 17) % 81 + layer * 23
			var peak := Vector2(x + tile * .5, y - tile * (.89 if i % 5 == 1 else .41))
			var eaves := PackedVector2Array([Vector2(x - 5, y), peak, Vector2(x + tile + 5, y)])
			p.draw_rect(Rect2(x, y, tile, 720 - y), ink)
			p.draw_colored_polygon(eaves, ink)
			p.draw_polyline(eaves, Color("917794"), 1.5, true)
			for j in 3:
				var window := Vector2(x + tile * (.19 + j * .24), y + 10)
				if (7 * i + 2 * j + layer) % 5 < lights * 2:
					p.draw_circle(window + Vector2(4, 8), 16, Color(EMBER, .12))
					p.draw_rect(Rect2(window, Vector2(7, 14)), p.GOLD)
				else:
					p.draw_rect(Rect2(window, Vector2(7, 14)), p.DARK)
	p.draw_texture_rect(p.shade, Rect2(0, 346, 1280, 374), false)
	for i in 28:
		var t := fposmod(i * .357 + p.clock * .077, 1)
		var at := Vector2(18 + fposmod(i * 151.4, 1250) + sin(t * TAU + i) * 24, 419 - t * 307)
		p.diamond(at, 4 * sin(t * PI), Color(p.GOLD, .7))


static func lantern(p: Page, at: Vector2, tint: Color, lit: bool) -> void:
	if lit:
		at.y += sin(p.clock * 1.8 + at.x) * 4
		for i in 4:
			p.draw_circle(at, 28 + i * 11, Color(tint, .09))
	var rim := p.GOLD if lit else p.EDGE
	p.draw_arc(at + Vector2.UP * 24, 12, PI, TAU, 24, rim, 2, true)
	p.box(Rect2(at - Vector2(17, 23), Vector2(34, 46)), tint if lit else p.DARK, rim)
	p.diamond(at, 12, p.IVORY if lit else p.EDGE)
	for direction in [-1, 1]:
		var edge: Vector2 = at + Vector2.DOWN * 24 * direction
		p.draw_line(edge + Vector2.LEFT * 23, edge + Vector2.RIGHT * 23, rim, 5)
	p.draw_line(at + Vector2.DOWN * 25, at + Vector2.DOWN * 43, rim, 2)
	p.diamond(at + Vector2.DOWN * 43, 5, rim)


static func show(p: Page, r: Dictionary) -> void:
	var intro: bool = r.screen == "route"
	var lights: int = r.gifts.count("Shelter")
	rooftops(p, lights)
	p.picture("heroines/" + r.hero, Rect2(-28, 132 + 3 * sin(p.clock), 507, 634))
	p.center("21 F    /    THE LUNAR VAULT" if intro else "THE LUNAR VAULT    /    %d F" % r.floor, 836, 111, 19, p.GOLD)
	if intro:
		p.picture("foes/moth", Rect2(332 + 9 * cos(p.clock), 77 + 10 * sin(p.clock * 1.8), 156, 156))
	p.center("The moth of lost names" if intro else "The road of lights", 836, 166, 43)
	p.center(Lamps.SKY[lights], 836, 208, 20)
	var line := "It stole two names. A mother walks past her own boy in the street."
	if not intro:
		line = "“All those nights I lit their way. Who’s lighting mine?”" if r.hero == "homura" else "Each hour you saved has one last gift."
		var source := Lamps.last_answer(r)
		if not source.is_empty():
			line = source.reply if r.hero == "homura" else source.name + " answered your call."
	p.center(line, 836, 243, 21, p.GOLD)
	for i in r.gifts.size():
		var gift: String = r.gifts[i]
		var sender := Lamps.source(r, i)
		var tint := p.AQUA if gift == "Shelter" else EMBER
		var spent: bool = r.get("signals", {}).has(i)
		var x: int = 637 + 404 * i
		var status := "" if intro else Lamps.status(r, i)
		var rect := Rect2(x - 193, 369, 386, 159)
		var hot := not intro and not status and p.zone(rect, "signal:%d" % i)
		p.box(rect, p.DARK.lerp(tint, .19 if hot else .06), p.EDGE if spent else tint)
		lantern(p, Vector2(x, 309), tint, not spent)
		p.center(sender.name, x, 412, 26, p.DIM if spent else tint)
		p.center(Lamps.effect(gift, r.hero), x, 449, 20)
		var hint: String = sender.sign if intro else status
		if not hint:
			hint = "%d    Light now" % (i + 1)
			p.draw_rect(Rect2(x - 163, 467, 326, 44), tint.lightened(.2) if hot else tint)
		p.center(hint, x, 496, 18, p.DARK if not intro and not status else p.DIM)
	if intro:
		p.center("Each lantern burns once. Save both for Kaguya or spend one to guide them home.", 836, 557, 18)
		p.center("Light a lantern (L) and break two seals    /    +%d energy on each fight’s first break" % Chorus.ENERGY, 836, 590, 18, p.GOLD)
		p.button(Rect2(444, 609, 304, 59), "Take the usual duel", "pick:0", p.AQUA)
		p.button(Rect2(766, 609, 468, 59), "Follow the moth", "moth", p.GOLD, true)
	else:
		p.center("One use per lantern for the whole Vault. One per turn. You can save them for Kaguya.", 838, 569, 18)
		p.button(Rect2(654, 601, 368, 62), "Back to battle    /    L", "back", p.AQUA)


static func shortcut(p: Page, r: Dictionary) -> void:
	var left := Lamps.remaining(r)
	var line := "L    Lanterns    %d / %d" % [left, r.gifts.size()]
	var tint := p.GOLD if left > 0 else p.DIM
	if r.fight.has("signal"):
		line = "L    " + ("Sheltered this turn" if r.fight.signal == "Shelter" else "Flame called this turn")
		tint = p.AQUA if r.fight.signal == "Shelter" else EMBER
	p.button(Rect2(886, 161, 354, 42), line, "lamps", tint, false, 19)


static func answer(p: Page, target: Vector2, shelter: bool, t: float, contact: float) -> void:
	var tint := p.AQUA if shelter else EMBER
	if t < contact:
		var u := smoothstep(0, contact, t)
		var start := Vector2(535, 416)
		var at := start.lerp(target, u) + Vector2.UP * 99 * sin(PI * u)
		lantern(p, at, tint, true)
	else:
		var fade := (t - contact) / (1 - contact)
		var ink := Color(tint, 1.0 - fade)
		for i in 12:
			var angle := i * TAU / 12 + fade * .4
			p.diamond(target + Vector2.from_angle(angle) * (48 + fade * 114), 10 - fade * 9, ink)
		p.draw_arc(target, 70 + fade * 92, 0, TAU, 48, ink, 4, true)
		p.center("SHELTER" if shelter else "REKINDLED", target.x, 261 - 35 * fade, 28, p.IVORY)
