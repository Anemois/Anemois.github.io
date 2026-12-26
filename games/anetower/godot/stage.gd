extends RefCounted
## Whole drawings for anticipation, release and recovery. Timing belongs here,
## independent of turn resolution. Numbers change on contact, never on wind-up.
const Page := preload("canvas.gd")
const Glass := preload("looking_glass.gd")
const Birthday := preload("birthday.gd")
const Aviary := preload("aviary.gd")
const Book := preload("book.gd")
const Duet := preload("duet.gd")
const Reader := preload("reader.gd")
const Duel := preload("duel.gd")
const Pact := preload("pact.gd")
const Familiar := preload("familiar.gd")
const Crossing := preload("crossing.gd")
const Lake := preload("lake.gd")
const Clockflower := preload("clockflower.gd")
const Greenhouse := preload("greenhouse.gd")
const Lamps := preload("lamps.gd")
const Street := preload("street.gd")
const Village := preload("village.gd")
const Forms := preload("forms.gd")
const Dojo := preload("dojo.gd")
const Rounds := preload("rounds.gd")
const Ink := preload("ink.gd")
const Folio := preload("folio.gd")
const Bindery := preload("bindery.gd")
const Post := preload("post.gd")
const OrchardView := preload("orchard_view.gd")
const Snare := preload("snare.gd")
const SnareView := preload("snare_view.gd")
const Chorus := preload("chorus.gd")
const ChorusView := preload("chorus_view.gd")
const Watch := preload("watch.gd")
const WatchView := preload("watch_view.gd")
const CONTACT := .56
const FOE_MOVES := ["enemy", "intercept", "erase", "save"]
const GROUND := 448.0


static func actor(p: Page, path: String, cols: int, frame: int, at: Vector2, size: float, flash: float, tint := Color.WHITE) -> void:
	var tex := p.art.get_art(path)
	if not tex:
		return
	var cell := tex.get_width() / cols
	var from := Rect2((frame % cols) * cell, int(frame / cols) * cell, cell, cell)
	var body := Rect2(at.x - size * .5, at.y - size * .965, size, size)
	p.draw_texture_rect_region(tex, body, from, tint * Color(1 + flash, 1 + flash, 1 + flash))


static func halo(p: Page, x: float, tint: Color) -> void:
	p.draw_set_transform(Vector2(x, GROUND), 0, Vector2(1, .17))
	p.draw_circle(Vector2.ZERO, 144, Color(p.DARK, .56))
	for i in 3:
		var a := p.clock * .35 + i * TAU / 3
		p.draw_arc(Vector2.ZERO, 147, a, a + 1.8, 32, tint, 4, true)
	p.draw_set_transform(Vector2.ZERO)


static func sparks(p: Page, at: Vector2, t: float, color: Color) -> void:
	var fade := Color(color, 1.0 - t)
	p.draw_circle(at, 65 * (1 - t), Color(color, .4 * (1 - t)))
	p.draw_arc(at, 32 + 85 * t, 0, TAU, 40, fade, 3, true)
	for i in 17:
		var d := Vector2.from_angle(2.4 * i)
		var tip := at + d * (35 + t * (80 + i % 5 * 25))
		p.draw_line(tip - d * (1 - t) * 36, tip, fade, 3, true)
		p.diamond(tip, (1 - t) * 5, fade)


static func companion(p: Page, r: Dictionary, suit: String, active: bool, t: float) -> void:
	var trick: Dictionary = Familiar.TRICKS[suit]
	var attack := suit == "Ward"
	var captive := not r.has("cat_suit")
	var home := Vector2(640, 422) if captive else Vector2(92, 419)
	if captive:
		var center := Vector2(640, 355)
		var freed: bool = r.fight.assisted
		var ink := p.GOLD if freed else p.AQUA
		p.draw_circle(center, 69, Color(p.DARK, .84))
		for i in 4:
			var a := p.clock * .55 + i * PI / 2
			p.draw_arc(center, 69, a, a + 1.36, 24, ink, 2, true)
			p.diamond(center + Vector2.from_angle(a) * 69, 4, ink)
		var line := "Break the seal for %s    /    +%d %s" % [trick.name, trick.bonus, trick.stat]
		p.box(Rect2(425, 430, 430, 37), p.PANEL, ink)
		p.center("“Now get me out of this book!”" if freed else line, 640, 455, 18, ink)
	var step := smoothstep(.15, CONTACT, t) - smoothstep(.67, 1.0, t) if active else 0.0
	var pos := home.lerp(Vector2(862 if attack else 346, 370), step)
	pos.y += 6 * sin(p.clock * 2.4) - 52 * sin(PI * step)
	var frame := mini(15, int(16 * t)) if active else 0
	p.draw_set_transform(pos, 0, Vector2(1 if captive and not attack else -1, 1))
	actor(p, "foes/cat-battle", 4, frame, Vector2.ZERO, 151, .35 * step)
	p.draw_set_transform(Vector2.ZERO)
	if active and t >= CONTACT:
		var hit := (t - CONTACT) / (1.0 - CONTACT)
		var target := Vector2(962 if attack else 263, 319)
		sparks(p, target, hit, p.GOLD)
		var line := "%s   %s%d" % [trick.name, "-" if attack else "+", trick.bonus]
		p.center(line, target.x, 285 - hit * 72, 32, p.GOLD)


static func reflection(p: Page, sheet: String, at: Vector2, enemy: bool, struck: bool, t: float, hit: float) -> void:
	var frame := 0
	if enemy:
		frame = mini(17, int(18 * t))
	elif struck and hit > 0:
		frame = 24 + mini(11, int(12 * hit))
	Glass.mirror(p, at + Vector2(0, -120), 111)
	p.draw_set_transform(at, 0, Vector2(-1, 1))
	actor(p, sheet, 6, frame, Vector2.ZERO, 255, sin(PI * sqrt(hit)) if struck else 0.0, Glass.GLASS)
	p.draw_set_transform(Vector2.ZERO)


static func partner(p: Page, r: Dictionary, active: bool, guard: bool, t: float) -> void:
	var step := smoothstep(.1, CONTACT, t) - smoothstep(.65, 1.0, t) if active else 0.0
	var pos := Vector2(107, GROUND - 39).lerp(Vector2(340, GROUND), step)
	pos.y += 3 * sin(p.clock * 2.3) - 46 * sin(PI * step)
	var frame := 0
	if active:
		frame = 18 + mini(5, int(t * 6)) if guard else mini(17, int(t * 18))
	var tint := Color.WHITE
	if not active and not Duet.ready(r):
		tint = Color("837e93") if r.fight.get("called", false) else Color("cdc5d9")
	actor(p, "heroines/" + r.partner + "-battle", 6, frame, pos, 214 + 76 * step, .34 * step, tint)


static func exchange(p: Page, r: Dictionary, motion: String, t: float, damage: int, echo: bool) -> void:
	var f: Dictionary = r.fight
	var enemy := motion in FOE_MOVES
	var intercept := motion == "intercept"
	var giving := motion == "give"
	var freeing := motion == "free_hound"
	var cutting := freeing or motion == "cut"
	var calling := motion == "partner"
	var guarding: bool = calling and Duet.PARTNERS[r.partner].effects.has("block")
	var assisting := motion == "assist"
	var suit := Familiar.suit_for(r)
	var mailing := motion in ["stamp", "deliver"]
	var reunion := motion == "reunite"
	var signaling := mailing or reunion or motion in ["shelter", "relight", "borrow", "tend", "escort"]
	var defending := guarding or signaling or motion == "ward" or (assisting and suit == "Ward")
	var active := not motion.is_empty()
	var hero_color := Color(Book.HEROES[r.hero].color)
	var hit := clampf((t - CONTACT) / (1 - CONTACT), 0, 1)
	var kick := sin(PI * sqrt(hit))
	var thrust := smoothstep(.24, .54, t) - smoothstep(.66, 1.0, t)
	var recoil := smoothstep(.0, .22, t) - smoothstep(.22, .4, t)
	var step := thrust * (158 if r.hero == "akane" else 50) - 22 * recoil
	var hx := 263.0 + (-kick * 29 if enemy else step)
	if calling:
		hx = 263.0 - 88 * (smoothstep(0, .4, t) - smoothstep(.71, 1.0, t))
	if intercept:
		hx = 263.0
	var fx := 983.0 + (-103 * thrust + 21 * recoil if enemy else kick * 28)
	var leap := 0.0
	if cutting:
		fx = 983 - 22 * thrust
		if freeing:
			fx += 490 * hit * hit
			leap = 83 * sin(PI * hit)
	if signaling or guarding or (f.foe == Reader.FOE and defending):
		fx = 983.0
	if reunion:
		var flight := smoothstep(.34, 1, t)
		fx += 490 * flight * flight
		leap = 184 * flight + 37 * sin(flight * TAU)
	if giving:
		hx = 263.0 + 47 * thrust - 12 * recoil
		fx = 983.0 - 25 * kick
	var frame := 0
	var foe_frame := 0
	if active:
		if enemy:
			foe_frame = mini(15, int(16 * t))
			frame = 24 + mini(11, int(hit * 12)) if damage > 0 and hit > 0 else 0
		else:
			var strike: bool = motion == "strike" or cutting or (assisting and not defending)
			if motion == "skill" and r.hero == "akane":
				strike = true
			frame = mini(17, int(18 * t)) if strike else 18 + mini(5, int(6 * t))
	halo(p, hx, hero_color)
	halo(p, fx, p.GOLD if giving or cutting else p.RED)
	if r.has("partner") and not calling:
		partner(p, r, false, false, t)
	var sheet: String = "heroines/" + r.hero + "-battle"
	if echo:
		var glow := sin(PI * t)
		actor(p, sheet, 6, frame, Vector2(hx - 102 * glow, GROUND - 20 * glow), 320, .35, Color(Glass.SILVER, .85 * glow))
	actor(p, sheet, 6, frame, Vector2(hx, GROUND + sin(p.clock * 2) * 2), 320, kick * .58 if enemy and not intercept else 0)
	if calling:
		partner(p, r, true, guarding, t)
	if f.foe == Reader.FOE:
		reflection(p, sheet, Vector2(fx + 26, GROUND), enemy, not enemy and not defending and damage > 0, t, hit)
	else:
		var folder := "bosses/" if f.boss and not Watch.active(f) else "foes/"
		var flash := kick if not enemy and not signaling and not cutting else 0.0
		actor(p, folder + f.foe + "-battle", 4, foe_frame,
			Vector2(fx - 40, GROUND + 25 + sin(p.clock * 2.8) * 4 - leap), 357 if f.boss else 322, flash)
	if suit:
		companion(p, r, suit, assisting, t)
	if f.has("snare"):
		SnareView.show(p, f, cutting, freeing, hit)
	if reunion:
		for i in 2:
			var u := smoothstep(.18 + .1 * i, CONTACT, t)
			var path := Vector2(946, 291).lerp(Vector2(525 + i * 230, 359), u)
			p.diamond(path + Vector2.UP * sin(u * PI) * 87, 12 * sin(PI * u), p.GOLD)
		return
	if Duel.sheltered(f) or intercept:
		var opacity := 1.0 - hit if intercept else 1.0
		p.draw_arc(Vector2(hx, 313), 137, -1.25, 1.17, 46, Color(p.AQUA, opacity), 4, true)
	if not active or mailing or motion in ["borrow", "escort"]:
		return
	if motion == "tend":
		Street.fly(p, r, Vector2(hx + 76, 299), t, CONTACT)
		return
	if signaling:
		Village.answer(p, Vector2(hx, 302), motion == "shelter", t, CONTACT)
		return
	var source := Vector2(fx - 80, 308) if enemy else Vector2(hx + 76, 299)
	var target := Vector2(hx, 305) if enemy or defending else Vector2(fx, 300)
	var tone := p.RED if enemy else (p.AQUA if defending else hero_color)
	if cutting:
		target = SnareView.CENTER
		tone = p.GOLD
	if calling:
		source = Vector2(352, 288)
		tone = Color(Book.HEROES[r.partner].color)
	if intercept:
		target = Vector2(hx + 137, 313)
		if t >= CONTACT:
			tone = p.AQUA
	if motion in ["save", "erase"]:
		target = Folio.PORTRAIT
		tone = p.GOLD if motion == "save" else p.RED
	if motion == "plant":
		target = Greenhouse.DIAL
		tone = Greenhouse.LILAC
	if giving or motion == "bell":
		tone = p.GOLD
	if motion == "skill" and r.hero == "akane":
		var willow: bool = r.get("style") == "Willow" and f.get("form_hit", false)
		tone = p.AQUA if willow else hero_color
		Dojo.cut(p, target, t, CONTACT, willow, tone)
		if t < CONTACT:
			return
	if t < CONTACT:
		var u := smoothstep(.23, CONTACT, t)
		var tip := source.lerp(target, u) + Vector2(0, -75 * sin(u * PI))
		for i in 11:
			var k := maxf(0, u - .019 * i)
			var trail := source.lerp(target, k) + Vector2(0, -75 * sin(k * PI))
			p.draw_circle(trail, 16 - i, Color(tone, .5 - i * .04))
		p.diamond(tip, 16, p.IVORY)
	else:
		sparks(p, target, hit, tone)
		if cutting:
			return
		if motion in ["save", "erase"]:
			p.center("SAFE" if motion == "save" else "LOST", target.x, 360 - hit * 48, 32, tone)
			return
		if calling:
			p.center(Duet.description(r.partner), target.x, 292 - hit * 57, 27, p.IVORY)
			return
		if motion == "bell":
			for i in 3:
				p.draw_arc(target, (90 + 43 * i) * sqrt(hit), 0, TAU, 64, Color(p.GOLD, 1.0 - hit), 3, true)
			p.center("TOLL", target.x, target.y - 35 - hit * 68, 38, p.GOLD)
			return
		if giving or motion == "plant":
			return
		var number := "-%d" % damage if damage > 0 and not defending else "GUARD"
		p.center(number, target.x, target.y - 35 - hit * 68, 44, p.IVORY)


static func peace(p: Page, r: Dictionary) -> void:
	var f: Dictionary = r.fight
	var count: int = f.get("offerings", 0)
	var total := Pact.goal(f.foe)
	var ready := Pact.available(r)
	p.box(Rect2(448, 291, 384, 171), Color("0a0f20f0"), p.GOLD if ready else p.EDGE)
	p.center("PEACE    %d / %d" % [count, total], 555, 324, 20, p.GOLD)
	for i in total:
		var at := Vector2(724 + (i - (total - 1) * .5) * 36, 316)
		var lit := i < count
		var ink := p.GOLD if lit else p.EDGE
		if lit:
			p.draw_circle(at, 19 + 2 * sin(p.clock * 4 + i), Color(ink, .2))
		p.draw_line(at + Vector2.UP * 14, at + Vector2.DOWN * 15, ink, 2)
		p.box(Rect2(at - Vector2(9, 10), Vector2(18, 20)), ink if lit else p.DARK, ink)
		p.diamond(at, 6, p.IVORY if lit else ink)
	var voices: Array = Book.PEACE[f.foe].voices
	if f.foe == "archivist" and r.has("bird"):
		voices = Birthday.story(r).voices
	p.center(voices[count], 640, 362, 18)
	var label := "Offered this turn" if Pact.given(f) else "F    " + Pact.price(f.foe, r.hero)
	p.button(Rect2(462, 376, 356, 48), label, "give" if ready else "", p.GOLD, ready, 19)
	p.center("Once per turn    /    Light all to win", 640, 449, 17, p.DIM)


static func draw(p: Page, r: Dictionary, motion: String, t: float, damage: int, echo: bool) -> void:
	var f: Dictionary = r.fight
	var h: Dictionary = Book.HEROES[r.hero]
	var tone := Color(h.color)
	p.backdrop(Book.BACKS[r.wing], .14)
	var pages: bool = f.foe == Ink.FOE
	if pages:
		Folio.defend(p, r)
	elif Watch.active(f):
		var escort := motion == "escort"
		WatchView.convoy(p, r, escort, t)
		if escort or not Pact.given(f):
			var u := smoothstep(.1, .96, t) if escort else 0.0
			var fox := Vector2(681 - 247 * u, 390 - 13 * sin(u * PI))
			actor(p, "bosses/kitsune-battle", 4, mini(15, int(t * 16)) if escort else 0, fox, 98, 0)
	elif f.boss:
		peace(p, r)
	elif f.foe == Reader.FOE:
		Glass.response(p, f)
	elif f.foe == Chorus.FOE:
		var reunion := smoothstep(CONTACT, 1, t) if motion == "reunite" else 0.0
		ChorusView.show(p, r, reunion)
	elif f.foe in Crossing.ROADS:
		Lake.progress(p, f)
	elif Clockflower.active(r):
		Greenhouse.bed(p, r)
	if Rounds.on_duty(r):
		Street.stop(p, r)
	exchange(p, r, motion, t, damage, echo)
	p.box(Rect2(40, 81, 354, 75), p.PANEL, tone)
	p.text(h.name, 60, 114, 24, tone)
	p.center("%d / %d HP" % [r.hp, r.max_hp], 287, 113, 21)
	p.bar(Rect2(59, 127, 316, 10), float(r.hp) / r.max_hp, tone)
	if r.has("style"):
		Dojo.status(p, r)
	if r.has("cat_suit"):
		var trick: Dictionary = Familiar.TRICKS[r.cat_suit]
		var used: bool = f.get("assisted", false)
		var status: String = "Resting" if used else "First " + r.cat_suit + "+"
		p.box(Rect2(40, 161, 354, 35), p.PANEL, p.EDGE)
		p.paw(Vector2(58, 178), p.DIM if used else p.GOLD)
		p.center("Index   /   %s   /   %s" % [trick.name, status], 228, 185, 18, p.DIM if used else p.GOLD)
	p.box(Rect2(886, 81, 354, 75), p.PANEL, p.RED)
	p.text(Book.ENEMIES[f.foe][0], 904, 114, 22)
	var remaining: int = Ink.pressure(f) if pages else maxi(0, f.hp)
	p.center("%d ink" % remaining if pages else "%d / %d" % [remaining, f.max_hp], 1160, 113, 20, p.RED)
	p.bar(Rect2(904, 127, 317, 10), float(remaining) / f.max_hp, p.RED)
	if f.has("pear"):
		OrchardView.status(p, f.pear)
	elif f.has("stamps"):
		Post.shortcut(p, f)
	elif Lamps.available(r):
		Village.shortcut(p, r)
	elif Birthday.available(r):
		p.button(Rect2(886, 161, 354, 42), "B    The brass bird    /    +%d energy" % Birthday.ENERGY, "bird", p.GOLD, false, 19)
	elif Snare.guards(r):
		p.box(Rect2(886, 161, 354, 43), p.PANEL, p.GOLD)
		p.paw(Vector2(911, 182))
		p.center("Bramble   /   +%d opening block" % Snare.GUARD, 1080, 189, 19, p.GOLD)
	var move: Array = Book.MOVES[f.move]
	var broken := Duel.sealed(f)
	p.box(Rect2(415, 81, 450, 192), Color("0a0f20f0"), p.AQUA if broken else p.GOLD)
	if pages:
		Folio.intent(p, f)
	else:
		p.center("TURN %d   /   %s%s" % [f.turn, move[0].to_upper(), "   II" if f.phase_two else ""], 640, 110, 19, p.GOLD)
		var debuff: String = "   +   " + move[2] if Duel.cursed(f) else ""
		p.center("%d damage%s" % [Duel.incoming(f), debuff], 640, 146, 25, p.RED)
	var count: int = f.seal.size()
	for i in count:
		var x := 640 - (count - 1) * 65 + i * 130
		var tint := p.RED if f.seal[i] == "Strike" else p.AQUA
		var done: bool = i < f.matched
		p.box(Rect2(x - 59, 162, 118, 39), tint if done else p.DARK, tint)
		p.center(f.seal[i], x + (8 if done else 0), 189, 20, p.DARK if done else tint)
		if done:
			p.draw_polyline(PackedVector2Array([Vector2(x - 46, 182), Vector2(x - 41, 187), Vector2(x - 33, 175)]), p.DARK, 3, true)
	var hint_line := "Seal broken   /   -6 damage, curse stopped" if broken else "Play in order to cut 6 damage and stop curses"
	if pages:
		hint_line = "Damage clears ink. Block absorbs the rest."
	p.center("Shelter stops this attack and curse" if Duel.sheltered(f) else hint_line, 640, 229, 18, p.AQUA)
	var totals := "%d block    /    %d through" % [f.block, Duel.through(f)]
	if pages:
		totals = "%d ink after seal   /   %d block" % [Duel.incoming(f), f.block]
	p.center(totals, 640, 256, 18)
	p.box(Rect2(0, 476, 1280, 244), Color("080e1cf5"), p.EDGE)
	var free: int = f.get("free_strikes", 0)
	if free:
		var label := "Next paid Strike costs 0" if free == 1 else "Next %d paid Strikes cost 0" % free
		p.center(label, 640, 494, 16, p.GOLD)
	p.center("ENERGY   %d" % f.energy, 115, 529, 24, p.GOLD)
	if r.get("chorus", false):
		ChorusView.energy(p, f)
	var meter: String = Duel.METER[r.hero]
	p.center("%s  %d/%d" % [meter.capitalize(), f[meter], Duel.NEED[r.hero]], 115, 571, 21, tone)
	var ring := Duel.rings(f)
	var hint := "Ring the bell" if ring else "Free skill"
	if f.foe == Crossing.ICE and not f.get("cracked", false):
		hint = "Breaks the ice"
	p.button(Rect2(22, 593, 186, 60), "Q  " + h.skill, "skill" if Duel.ready(r) else "", p.GOLD if ring else tone, Duel.ready(r))
	p.center("Used" if f.used else hint, 115, 684, 17, p.DIM)
	for i in range(f.hand.size()):
		var rect := Rect2(228 + 175 * i, 504, 163, 185)
		if f.hand[i] == "":
			p.box(rect, p.DARK, Color("222940"))
			continue
		var c := Duel.card_stats(r, f.hand[i])
		p.card(rect, c, "card:%d" % i if c.cost <= f.energy else "", str(i + 1))
		var tags: PackedStringArray = []
		if c.echo:
			tags.append("Echo")
		if Forms.lands(r, c):
			tags.append("%d combo" % Forms.COMBO if pages else "%s  /  %d combo" % [r.style, Forms.COMBO])
		if Ink.feeds(f, c.suit):
			tags.append("+%d ink" % Ink.FEED)
		if not tags.is_empty():
			p.center("  /  ".join(tags), rect.get_center().x, 710, 16, p.GOLD)
	if r.has("pockets"):
		Bindery.shortcut(p, r)
	else:
		p.center("Draw   %d" % f.draw.size(), 1180, 538, 20, p.DIM)
		p.center("Spent   %d" % f.discard.size(), 1180, 572, 20, p.DIM)
	var end := "End turn"
	if pages:
		end = "Lose page" if Duel.through(f) else "Save " + Ink.target(f)
	if r.has("pockets"):
		end += "   E"
	p.button(Rect2(1105, 593, 150, 60), end, "end", p.GOLD, f.energy == 0)
	if not r.has("pockets"):
		p.center("[ E ]", 1180, 684, 18, p.DIM)
	if motion == "borrow":
		Aviary.flight(p, t, CONTACT)
	elif motion in ["stamp", "deliver"]:
		Post.flight(p, t, motion == "deliver")
