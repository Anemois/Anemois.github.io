extends RefCounted
## Each broken seal opens a window. The lantern joins the two houses.
const Page := preload("canvas.gd")
const Chorus := preload("chorus.gd")
const Village := preload("village.gd")


static func window(p: Page, at: Vector2, name: String, lit: bool) -> void:
	var rim := p.GOLD if lit else p.EDGE
	if lit:
		p.draw_circle(at, 38 + 3 * sin(p.clock * 3), Color(rim, .12))
	var peak := at + Vector2.UP * 35
	for side: int in [-1, 1]:
		p.draw_line(peak, at + Vector2(side * 31, -13), rim, 3, true)
	p.box(Rect2(at - Vector2(20, 15), Vector2(40, 36)), rim if lit else p.DARK, rim)
	p.draw_line(at + Vector2.UP * 14, at + Vector2.DOWN * 20, p.DARK, 3)
	p.draw_line(at + Vector2.LEFT * 19, at + Vector2.RIGHT * 19, p.DARK, 3)
	p.center(name if lit else "?", at.x, at.y + 49, 20, p.IVORY if lit else p.DIM)


static func show(p: Page, r: Dictionary, reunion: float) -> void:
	# Victory plays over the last snapshot. Reveal the final light on contact.
	var lit := Chorus.lit(r) or reunion > 0
	var count: int = Chorus.NAMES.size() if reunion > 0 else r.fight.get("names", 0)
	p.box(Rect2(434, 284, 412, 182), Color("0a0f20f2"), p.GOLD if lit else p.EDGE)
	var label := "Break a seal on two turns    /    %d of %d" % [count, Chorus.NAMES.size()]
	p.center("Two voices find each other" if reunion > 0 else label, 640, 311, 19, p.GOLD)
	for i in Chorus.NAMES.size():
		var side := 2 * i - 1
		var at := Vector2(640 + side * (115 - 44 * smoothstep(0, 1, reunion)), 359)
		window(p, at, Chorus.NAMES[i], i < count)
		if lit:
			p.rule(minf(at.x, 640) + 24, 360, absf(at.x - 640) - 48)
	Village.lantern(p, Vector2(640, 360), p.AQUA, lit)
	var call := "Lantern lit" if lit else "L   Use a lantern"
	var hint := call + "   /   Keep the moth alive"
	p.center("Mio takes Sota’s hand" if reunion > 0 else hint, 640, 447, 18, p.AQUA)


static func energy(p: Page, f: Dictionary) -> void:
	if not f.has("sang"):
		p.center("First seal  +%d energy" % Chorus.ENERGY, 115, 497, 16, p.DIM)
	elif f.sang == f.turn:
		p.center("Village chorus  +%d" % Chorus.ENERGY, 115, 497, 17, p.AQUA)
