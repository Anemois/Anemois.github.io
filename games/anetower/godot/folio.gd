extends RefCounted
## Illustrations and controls for the two loose pages in the Fable Stacks.
const Page := preload("canvas.gd")
const Ink := preload("ink.gd")
const Book := preload("book.gd")
const Duel := preload("duel.gd")
const PORTRAIT := Vector2(499, 376)


static func portrait(p: Page, who: String, center: Vector2, radius: float, danger: float) -> void:
	var tone := p.GOLD if who == "Lumi" else p.RED
	p.draw_circle(center, radius, Color("0a0c19"))
	for i in 2:
		var a := p.clock * .31 + i * PI
		p.draw_arc(center, radius + 3, a, a + 2.98, 56, tone, 2, true)
		p.diamond(center + Vector2.from_angle(a) * (radius + 3), 5, tone)
	var side := radius * 1.96
	var offset := Vector2(-side / 2, -side / 2 + sin(p.clock * 2) * radius * .04)
	p.picture("foes/" + Ink.PAGES[who].art, Rect2(center + offset, Vector2.ONE * side))
	# The tide recedes as the player clears the page.
	for i in 15:
		var x := (i - 7) / 8.0
		var depth := sqrt(1.0 - x * x)
		var bottom := center + Vector2(x, depth * .89) * radius
		var crest := bottom - Vector2(0, radius * depth * danger * (.52 + .15 * sin(i + p.clock * 3)))
		if danger > 0:
			p.draw_line(bottom, crest, Color("101733ee"), radius * .145, true)
			p.draw_circle(crest, radius * .072, Color("101733"))
			p.diamond(crest - Vector2(0, 5 + 4 * sin(i + p.clock * 2)), 2.4, p.AQUA)


static func fork(p: Page, market: Array) -> void:
	p.backdrop("stacks", .58)
	p.center("07 F     /     THE FABLE STACKS", 640, 111, 19, p.GOLD)
	p.center("The last two pages", 640, 169, 45)
	p.center("Every ending has been crossed out. Two sisters are still fighting the ink.", 640, 208, 22)
	portrait(p, "Nyx", Vector2(220, 372), 128, .83)
	portrait(p, "Lumi", Vector2(1060, 372), 128, .83)
	p.center("Nyx    /    The bad ending", 220, 544, 20, p.RED)
	p.center("Lumi    /    The happy ending", 1060, 544, 20, p.GOLD)
	p.box(Rect2(378, 254, 524, 255), Color("090f20ed"), p.GOLD)
	p.center("“Leave me. I’m how the story ends badly.”", 640, 302, 22, p.RED)
	p.center("“You’re my sister. Give me your hand.”", 640, 341, 22, p.GOLD)
	p.rule(422, 369, 436)
	p.center("The Ink Wraith attacks one sister each turn.", 640, 410, 21)
	p.center("Fight off the ink or take the hit yourself.", 640, 444, 20, p.AQUA)
	p.center("Save both to draft Ever after.", 640, 478, 20, p.GOLD)
	p.button(Rect2(65, 578, 551, 59), "Defend the pages    /    Two turns", "pick:0")
	p.center("Draft a card. Earn %d gold per sister saved." % Ink.GOLD, 340, 672, 19, p.DIM)
	p.button(Rect2(664, 578, 551, 59), market[0], "pick:1", p.AQUA)
	p.center(market[1], 940, 672, 19, p.DIM)


static func defend(p: Page, r: Dictionary) -> void:
	var f: Dictionary = r.fight
	var who := Ink.target(f)
	var risk := Duel.through(f)
	var safe := risk == 0
	var tint := p.AQUA if safe else p.RED
	p.box(Rect2(415, 289, 450, 173), Color("080f1ef5"), tint)
	portrait(p, who, PORTRAIT, 66, clampf(float(risk) / f.max_hp, 0, 1))
	p.center("%s   /   %s" % [who, "Safe" if safe else "%d through" % risk], 710, 327, 23, tint)
	p.center("E   Save " + who if safe else "E   Lose this page", 710, 361, 19)
	if safe:
		p.button(Rect2(582, 384, 262, 50), "Save and end turn", "save_page", tint, true, 19)
	else:
		var able := Duel.can_cover(r)
		var label := "F   Save & end   /   %d HP" % (risk + Duel.heat_cost(f)) if able else "Too little HP to cover"
		p.button(Rect2(582, 384, 262, 50), label, "cover" if able else "", p.GOLD, false, 19)
	var status := "Next    /    " + str(f.pages.back())
	if f.turn == 2:
		status = str(f.pages.front()) + (" escaped" if f.saved else " was erased")
	p.box(Rect2(886, 161, 354, 35), p.PANEL, p.EDGE)
	p.center(status, 1063, 185, 18, p.GOLD)


static func intent(p: Page, f: Dictionary) -> void:
	var suit: String = Ink.PAGES[Ink.target(f)].feed
	p.center("PAGE %d / 2    ·    TARGET   %s" % [f.turn, Ink.target(f).to_upper()], 640, 111, 20, p.GOLD)
	p.center("Each %s adds %d ink" % [suit, Ink.FEED], 640, 146, 23, p.AQUA if suit == "Ward" else p.RED)


static func aftermath(p: Page, saved: Array) -> String:
	if saved.is_empty():
		p.center("Two blank pages. The ink has even taken their names.", 640, 542, 22, p.DIM)
		return "An unfinished story"
	var card := Book.card(Ink.prize(saved))
	var both := saved.size() == Ink.PAGES.size()
	var line := "“We’ll write the rest together.”" if both else "“I’ll keep her name in my copy.”"
	p.center(line, 640, 531, 21, p.GOLD)
	p.center("%d gold   /   %s joins the draft" % [saved.size() * Ink.GOLD, card.name], 640, 562, 19, p.AQUA)
	return "Two sisters, one ending" if both else str(saved.front()) + " escapes the ink"
