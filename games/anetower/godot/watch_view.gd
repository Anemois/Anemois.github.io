extends RefCounted
## Lantern carts move from the Gate Eater on the right to the village on the left.
const Page := preload("canvas.gd")
const Watch := preload("watch.gd")
const Village := preload("village.gd")
const Rounds := preload("rounds.gd")
const Crossing := preload("crossing.gd")
const Duel := preload("duel.gd")
const Pact := preload("pact.gd")
const EMBER := Color("ffab60")


static func cart(p: Page, at: Vector2, size: float, rotation: float) -> void:
	p.draw_set_transform(at, 0, Vector2.ONE * size)
	p.draw_circle(Vector2(0, -24), 35, Color(EMBER, .13))
	p.box(Rect2(-24, -36, 48, 26), Color("472942"), p.GOLD)
	for x in [-15, 0, 15]:
		p.draw_rect(Rect2(x - 5, -32, 10, 13), EMBER if x else p.IVORY)
		var hub := Vector2(x, -7)
		if x:
			p.draw_circle(hub, 8, p.DARK)
			p.draw_arc(hub, 8, 0, TAU, 16, p.GOLD, 2, true)
			for i in 4:
				p.draw_line(hub, hub + 7 * Vector2.from_angle(rotation + i * PI / 2), p.GOLD, 1.5)
	var roof := PackedVector2Array([Vector2(-30, -35), Vector2(-19, -46), Vector2(19, -46), Vector2(30, -35)])
	p.draw_colored_polygon(roof, Color("983852"))
	p.draw_polyline(roof, p.GOLD, 2, true)
	p.draw_set_transform(Vector2.ZERO)


static func road(p: Page, r: Dictionary) -> void:
	var gate := Watch.at_gate(r)
	Village.rooftops(p, 1)
	var foe := Watch.FOE if gate else Watch.WARDEN
	p.picture("foes/" + foe, Rect2(0, 68 + sin(p.clock * 1.7) * 4, 483, 483))
	for i in Watch.CARTS:
		var x := 85 + 145 * i - 19 * sin(p.clock * .45)
		cart(p, Vector2(x, 595), 1.75, x / 14)
	p.rule(25, 598, 428)
	p.box(Rect2(469, 93, 769, 564), Color("0a1021f5"), p.GOLD)
	p.center("%02d F    /    THE FABLE STACKS    ·    D%d" % [r.floor, r.tier], 853, 144, 19, p.GOLD)
	p.rule(528, 168, 651)
	if gate:
		instructions(p, r)
		return
	p.center("The night watch", 853, 228, 43)
	p.center("A wheel turns in the dark. Then another. Tamamo is at your fire.", 853, 278, 21)
	p.center("“You brought back the sun once. Can you get my children home?”", 853, 316, 21, p.GOLD)
	p.button(Rect2(528, 369, 651, 58), "Keep the camp", "pick:0", p.AQUA)
	p.center("Rest or upgrade a card, then face Tamamo as usual.", 853, 462, 20, p.DIM)
	p.button(Rect2(528, 499, 651, 58), "Skip camp    /    Guard the road with Tamamo", "watch", p.GOLD, true)
	p.center("Face the Gate Eater instead. Earn %d extra gold per cart escorted." % Watch.GOLD, 853, 597, 20)
	p.center("Escort all %d for Tamamo’s friendship." % Watch.CARTS, 853, 629, 19, p.GOLD)


static func instructions(p: Page, r: Dictionary) -> void:
	p.center("Hold the bridge", 853, 226, 43)
	p.center("“I’ll lead the carts. Keep those jaws away from the wheels.”", 853, 271, 21, p.GOLD)
	p.center("Match the first suit. Press F to send one cart for %d energy each turn." % Watch.COST, 853, 321, 20)
	p.center("Ram the gate    /    Sending a cart cuts the attack by %d." % -Watch.SHIFT.ram, 853, 361, 20, p.AQUA)
	p.center("Hunt the fox    /    Sending a cart adds %d to the attack." % Watch.SHIFT.hunt, 853, 393, 20, p.RED)
	p.center("Defeat the beast or survive the turn you send the last cart.", 853, 445, 21)
	if Rounds.at_gate(r) and Rounds.complete(r):
		p.center("Nao offers a spark from the bakery.", 853, 488, 19, p.GOLD)
		p.button(Rect2(520, 517, 665, 52), "Send the first cart ahead", "pick:0", p.AQUA)
		p.button(Rect2(520, 582, 665, 52), "Start with %d heat" % Rounds.COST, "pick:1", p.GOLD)
	else:
		var aid := "All %d carts are waiting." % Watch.CARTS
		if r.get("crossing") == Crossing.ICE:
			aid = "The children across the ice have led the first cart home."
		elif r.get("crossing") == Crossing.FERRY:
			aid = "The ferryman breaks the first seal."
		if r.has("hound"):
			aid += " Bramble stands guard."
		p.center(aid, 853, 509, 18, p.GOLD)
		p.button(Rect2(537, 548, 632, 64), "Stand with Tamamo", "pick:0", p.GOLD, true)


static func convoy(p: Page, r: Dictionary, escort: bool, t: float) -> void:
	var f: Dictionary = r.fight
	var n: int = f.get("offerings", 0)
	var sent := Pact.given(f)
	var shift := Watch.shift(f)
	var tint := p.AQUA if shift < 0 else p.RED
	p.box(Rect2(422, 283, 436, 185), Color("0b1123f5"), p.GOLD)
	p.center("CARTS    %d / %d      ·      +%d gold each" % [n, Watch.CARTS, Watch.GOLD], 640, 311, 19, p.GOLD)
	p.rule(449, 377, 382, p.EDGE)
	var moving := smoothstep(.1, .96, t) if escort else float(sent)
	var x := 782 - 247 * moving
	if not sent or escort:
		cart(p, Vector2(x, 375), 1.05, x / 8)
	for i in Watch.CARTS:
		p.diamond(Vector2(478 + 29 * i, 344), 8, p.GOLD if i < n else p.EDGE)
	var label := "F    Send a cart    /    %d energy" % Watch.COST
	if f.matched == 0:
		label = "Play %s to open the road" % f.seal[0]
	elif f.energy < Watch.COST:
		label = "Need %d energy to send a cart" % Watch.COST
	var note := "Send now    /    %d to %d damage" % [Duel.incoming(f), Duel.incoming(f, shift)]
	if sent:
		label = "Cart away    /    %+d attack" % shift
		note = "Survive this turn to win" if Watch.all_sent(f) else "Tamamo returns next turn"
		p.center(label, 640, 414, 21, tint)
	else:
		p.button(Rect2(452, 386, 376, 42), label, "give" if Pact.available(r) else "", p.GOLD, false, 19)
	p.center(note, 640, 454, 19, tint if not sent else p.IVORY)
