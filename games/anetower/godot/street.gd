extends RefCounted
## The lamplighter sees the same stretch of street from the tower and in her hand.
const Page := preload("canvas.gd")
const Village := preload("village.gd")
const Rounds := preload("rounds.gd")
const Pact := preload("pact.gd")
const Ink := preload("ink.gd")
const Familiar := preload("familiar.gd")
const HONEY := Color("ffb560")
const SLATE := Color("292d50")
const SPACING := 208
const MAP_SCALE := .44
const MAP_ORIGIN := Vector2(640, 363)


static func post(i: int) -> Vector2:
	return Vector2((i - 1) * SPACING, -71 if i == 1 else 0)


static func streetlamp(p: Page, at: Vector2, lit: bool) -> void:
	var light := at + Vector2.UP * 66
	var ink := p.GOLD if lit else p.DIM
	p.draw_line(at, light, ink, 3)
	p.draw_line(at + Vector2.LEFT * 8, at + Vector2.RIGHT * 8, ink, 4)
	if lit:
		for i in 5:
			p.draw_circle(light, 16 + i * 8 + 2 * sin(p.clock * 3 + at.x), Color(HONEY, .09))
	p.box(Rect2(light - Vector2(10, 14), Vector2(20, 28)), HONEY if lit else p.DARK, ink)
	p.diamond(light, 8 if lit else 4, p.IVORY if lit else p.EDGE)
	p.draw_line(light + Vector2(-15, -14), light + Vector2(15, -14), ink, 4)
	p.diamond(light + Vector2.UP * 20, 6, ink)


static func street(p: Page, mid: Vector2, lights: int, scale: float) -> void:
	p.draw_set_transform(mid, 0, Vector2.ONE * scale)
	for i in Rounds.STOPS.size():
		var x := post(i).x
		var lit := i < lights
		var ink := p.GOLD if lit else p.EDGE
		if i == 1:
			p.draw_arc(Vector2(0, 14), 82, PI, TAU, 40, SLATE, 18, true)
			p.draw_arc(Vector2(0, 14), 92, PI, TAU, 40, ink, 2, true)
			for j in 4:
				var y := -29 + j * 10
				var dx := 13 + j * 6 + sin(p.clock * 2 + j) * 6
				p.draw_line(Vector2(-dx, y), Vector2(dx, y), Color(ink, .55), 3)
		else:
			p.draw_rect(Rect2(x - 71, -84, 142, 84), SLATE)
			var roof := PackedVector2Array([Vector2(x - 83, -84), Vector2(x, -127), Vector2(x + 83, -84)])
			p.draw_colored_polygon(roof, SLATE)
			p.draw_polyline(roof, ink, 2, true)
			if i == 0:
				p.draw_circle(Vector2(x, -100), 12, ink)
				p.draw_line(Vector2(x, -108), Vector2(x, -100), p.DARK, 3)
				p.draw_line(Vector2(x, -100), Vector2(x + 6, -97), p.DARK, 3)
			else:
				p.draw_rect(Rect2(x + 36, -127, 19, 27), SLATE)
				for j in 4:
					var u := fposmod(p.clock * .45 + j * .25, 1.0)
					p.draw_circle(Vector2(x + 45 + u * 22, -129 - u * 32), 5 + u * 7, Color(p.DIM, .25 * (1 - u)))
			for side in [-1, 1]:
				var pane := Vector2(x + side * 44, -47)
				p.box(Rect2(pane - Vector2(12, 18), Vector2(24, 36)), ink if lit else p.DARK, ink)
				p.draw_line(pane + Vector2.UP * 18, pane + Vector2.DOWN * 18, SLATE, 3)
				p.draw_line(pane + Vector2.LEFT * 12, pane + Vector2.RIGHT * 12, SLATE, 3)
		streetlamp(p, post(i), lit)
	p.rule(-291, 3, 582, p.EDGE)
	p.draw_set_transform(Vector2.ZERO)


static func meeting(p: Page, r: Dictionary) -> void:
	var first := Rounds.opening(r)
	var n := Rounds.count(r)
	Village.rooftops(p, mini(n, 2))
	p.picture("heroines/homura", Rect2(-14, 96 + 4 * sin(p.clock), 497, 622))
	p.box(Rect2(468, 85, 778, 603), Color("0a1021ec"), p.GOLD)
	p.center("The last street" if first else "A spark in the window", 857, 146, 40, p.GOLD)
	var line := "Nao waits at the school gate, a satchel twice her size on her back."
	var words := "“Miss Homura, how will I find Mum’s bakery without the sun?”"
	if not first:
		line = "Nao’s mother met her with a candle. They watch you from the bakery."
		words = "“I’ll keep a bun warm for you.”"
		if Rounds.complete(r):
			line = "Nao made it all the way home. She holds a match to the glass."
			words = "“You missed one lamp, Miss Homura. Yours.”"
	p.center(line, 857, 191, 20)
	p.center(words, 857, 228, 21, HONEY)
	street(p, Vector2(857, 401), n, .95)
	for i in Rounds.STOPS.size():
		p.center(Rounds.STOPS[i].name, 857 + post(i).x * .95, 438, 19, p.GOLD if i < n else p.DIM)
	if first:
		p.center("Once per fight, L spends %d heat to light a lamp and gain %d block." % [Rounds.COST, Rounds.BLOCK], 857, 495, 21)
		p.center("Light all three before %dF and Nao will help you face Tamamo." % Rounds.GATE, 857, 532, 20, p.AQUA)
		p.button(Rect2(555, 575, 604, 66), "Start the climb", "pick:0", p.GOLD, true)
	elif Rounds.complete(r):
		p.center("Where should Nao send her spark?", 857, 489, 22)
		p.button(Rect2(520, 515, 674, 60), "Light Tamamo’s first lantern    /    Peace starts at 1 of %d" % Pact.goal("kitsune"), "pick:0", p.AQUA)
		p.button(Rect2(520, 593, 674, 60), "Warm Homura’s hands    /    Start with %d heat" % Rounds.COST, "pick:1", HONEY)
	else:
		p.center("Peace with Tamamo    /    " + Pact.requirement(r, "kitsune"), 857, 510, 22, p.AQUA)
		p.button(Rect2(555, 565, 604, 66), "Face Tamamo", "pick:0", p.GOLD, true)


static func compact(r: Dictionary) -> bool:
	return r.fight.has("snare") or r.fight.foe in [Ink.FOE, Familiar.CAPTOR]


static func stop(p: Page, r: Dictionary) -> void:
	var lit := Rounds.lit_here(r)
	var n := Rounds.count(r)
	var name: String = Rounds.STOPS[n - 1 if lit else n].name
	var action := "tend" if Rounds.ready(r) else ""
	var label := "L    Light for %d heat    /    +%d block" % [Rounds.COST, Rounds.BLOCK]
	if lit:
		label = "Nao is home" if Rounds.complete(r) else "Lit    /    Next lamp in another fight"
	if compact(r):
		var y := 202 if r.fight.foe == Ink.FOE else 162
		if lit:
			label = "%s lit    /    %d of %d" % [name, n, Rounds.STOPS.size()]
		p.button(Rect2(886, y, 354, 43), label, action, HONEY, false, 18)
		return
	p.box(Rect2(431, 289, 418, 173), Color("0a1021ea"), HONEY if lit or action else p.EDGE)
	street(p, MAP_ORIGIN, n, MAP_SCALE)
	p.center("%s    /    %d of %d lit" % [name, n, Rounds.STOPS.size()], 640, 391, 20, p.GOLD)
	if lit:
		p.center(label, 640, 434, 20, p.AQUA)
	else:
		p.button(Rect2(453, 402, 374, 48), label, action, HONEY, not action.is_empty(), 20)


static func fly(p: Page, r: Dictionary, from: Vector2, t: float, contact: float) -> void:
	var i := Rounds.count(r) - int(Rounds.lit_here(r))
	var target := MAP_ORIGIN + (post(i) + Vector2.UP * 66) * MAP_SCALE
	if compact(r):
		target = Vector2(923, 223 if r.fight.foe == Ink.FOE else 183)
	var u := smoothstep(.08, contact, t)
	var pos := from.lerp(target, u) + Vector2.UP * sin(PI * u) * 94
	var fade := smoothstep(contact, 1.0, t)
	p.draw_circle(pos, 23, Color(HONEY, .25 * (1 - fade)))
	p.diamond(pos, 14 * (1 - fade), p.GOLD)
	if t >= contact:
		p.draw_arc(pos, 10 + fade * 65, 0, TAU, 40, Color(HONEY, 1 - fade), 4, true)
