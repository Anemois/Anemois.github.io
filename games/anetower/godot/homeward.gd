extends RefCounted
## The same doorway frames the request and the answer.
const Page := preload("canvas.gd")
const Book := preload("book.gd")
const Climb := preload("climb.gd")
const VISITS := {
	"akane": {
		"ask": ["“My sister still sets two bowls out every night.", "Just once, I want to be there when the rice is hot.”"],
		"reply": ["Akane slips a warm parcel into your hands.", "“She made enough for you, too.”"],
		"dawn": "At breakfast, Akane’s sister sets out a third bowl."
	},
	"veria": {
		"ask": ["“The flood took my mother’s garden in one night.", "I’ve still got a cutting from her pear tree.”"],
		"reply": ["There’s mud on Veria’s boots and a smile on her face.", "“She made me dig the hole twice. Too shallow.”"],
		"dawn": "Veria’s mother ties a ribbon around the first green shoot."
	},
	"shiro": {
		"ask": ["“My father winds the clock each night by himself.", "I used to sit on his shoulders to reach the key.”"],
		"reply": ["A brass key hangs from Shiro’s neck.", "“I had to lift him up this time.”"],
		"dawn": "Shiro rings the hour. Her father’s clock answers."
	},
	"homura": {
		"ask": ["“A boy at the last lamp waits up for me every night.", "I promised to teach him how to strike a spark.”"],
		"reply": ["Homura opens a matchbox. One match remains.", "“He kept the rest. He’s doing my rounds tonight.”"],
		"dawn": "Homura finds the boy asleep beside a row of glowing lamps."
	}
}


static func arch(p: Page, id: String, tint: Color, back: bool) -> void:
	var top := Vector2(266, 304)
	var glow := p.GOLD if back else tint
	for radius in [221, 210, 192]:
		var ink := Color(glow, .95 if radius == 210 else .38)
		p.draw_arc(top, radius, PI, TAU, 80, ink, 2, true)
		for side in [-1, 1]:
			var foot := top + Vector2(radius * side, 0)
			p.draw_line(foot, foot + Vector2(0, 416), ink, 2, true)
	for i in 13:
		var pos := top + Vector2.from_angle(PI + i * PI / 12) * 210
		p.diamond(pos, 9 if i == 6 else 4, glow)
	for i in 18:
		var phase := fposmod(i * .618 + p.clock * .13, 1.0)
		var x := 266 + (143 + i * 3) * (-1 if i % 2 else 1) + sin(p.clock + i) * 10
		var y := lerpf(236, 680, 1 - phase if back else phase)
		p.diamond(Vector2(x, y), 6 * sin(PI * phase), glow)
	p.picture("heroines/" + id, Rect2(32, 137 + 4 * sin(p.clock * 1.5), 468, 585))
	p.draw_texture_rect(p.shade, Rect2(32, 488, 468, 232), false)
	p.center(Book.HEROES[id].name, 266, 662, 37, tint)
	p.rule(146, 687, 240, tint)


static func door(p: Page, r: Dictionary) -> void:
	var back: bool = r.screen == "reunion"
	var id: String = r.errand.hero if back else r.partner
	var charms: Array = r.errand.charms if back else r.options
	var words: Array = VISITS[id].reply if back else VISITS[id].ask
	var tint := Color(Book.HEROES[id].color)
	p.backdrop("bonfire" if back else "stacks", .52)
	arch(p, id, tint, back)
	p.box(Rect2(501, 88, 744, 605), Color("0b1020ef"), p.GOLD)
	p.draw_rect(Rect2(508, 95, 730, 591), Color(p.GOLD, .24), false)
	p.center("A knock from below" if back else "The door home", 873, 154, 40, p.GOLD)
	for i in 2:
		p.center(words[i], 873, 201 + i * 32, 22, tint if i == 1 or not back else p.IVORY)
	p.rule(570, 266, 606)
	if back:
		p.center("%s returns with both keepsakes." % id.capitalize(), 873, 320, 24)
		for i in charms.size():
			p.center(label(charms[i]), 873, 389 + i * 53, 23, p.GOLD)
		p.center("Her call is yours again from the next fight.", 873, 529, 20, tint)
		p.button(Rect2(551, 565, 644, 67), "Bind both and climb together", "pick:0", p.GOLD, true)
		return
	p.center("Stay together    /    Bind one keepsake now", 873, 309, 22)
	for i in charms.size():
		p.button(Rect2(551, 329 + i * 69, 644, 56), label(charms[i]), "pick:%d" % i)
	p.rule(570, 483, 606, tint)
	p.center("The way home takes both memories.", 873, 526, 22)
	p.center("No keepsake or partner until you clear Tamamo on %dF." % Climb.REUNION, 873, 560, 20, p.DIM)
	p.button(Rect2(551, 589, 644, 62), "Let %s go    /    Bind both when she returns" % id.capitalize(), "lend", tint)


static func label(charm: String) -> String:
	return charm + "    /    " + Book.CHARMS[charm]


static func trail(p: Page, r: Dictionary) -> void:
	var id: String = r.errand.hero
	var tint := Color(Book.HEROES[id].color)
	p.center("%s is away    /    Clear %dF to reunite" % [id.capitalize(), Climb.REUNION], 372, 28, 18, tint)
	for floor_no in range(Climb.DOOR, Climb.REUNION + 1):
		var x := 212 + 64 * (floor_no - Climb.DOOR)
		if floor_no < Climb.REUNION:
			p.rule(x, 46, 64, p.EDGE)
		p.diamond(Vector2(x, 46), 7 if floor_no == r.floor else 4, tint if floor_no <= r.floor else p.EDGE)


static func parcel(p: Page, r: Dictionary) -> void:
	var id: String = r.errand.hero
	p.center("%s carries both memories until you clear %dF." % [id.capitalize(), Climb.REUNION], 640, 492, 20, Color(Book.HEROES[id].color))
	for i in r.errand.charms.size():
		p.center(label(r.errand.charms[i]), 640, 526 + i * 30, 19, p.DIM)
