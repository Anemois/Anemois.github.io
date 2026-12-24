extends RefCounted
## A silvered copy of the heroine steps out of the Vault mirror.
const Reader := preload("reader.gd")
const Page := preload("canvas.gd")
const SILVER := Color("93cfff")
const GLASS := Color("85caffed")


static func mirror(p: Page, at: Vector2, radius: float) -> void:
	p.draw_circle(at, radius, Color("112341c4"))
	p.draw_arc(at, radius, 0, TAU, 96, SILVER, 2, true)
	for i in 4:
		var angle := i * PI / 2 + p.clock * .17
		p.draw_arc(at, radius + 8, angle + .08, angle + PI / 2 - .08, 28, p.GOLD, 1.5, true)
		p.diamond(at + Vector2.from_angle(angle) * (radius + 8), 6, p.GOLD)
	for i in 18:
		var a := i * 2.4
		var pos := at + Vector2.from_angle(a) * radius * (.75 + .13 * sin(p.clock + i))
		p.diamond(pos, 1 + i % 3, Color(SILVER, .6))


static func meeting(p: Page, r: Dictionary) -> void:
	p.backdrop("vault", .36)
	mirror(p, Vector2(248, 348), 198)
	var portrait: String = "heroines/" + r.hero
	p.picture(portrait, Rect2(-42, 172, 361, 452))
	p.draw_set_transform(Vector2(496, 0), 0, Vector2(-1, 1))
	p.picture(portrait, Rect2(-42, 172 + 5 * sin(p.clock * 1.8), 361, 452), GLASS)
	p.draw_set_transform(Vector2.ZERO)
	p.draw_texture_rect(p.shade, Rect2(0, 449, 500, 180), false)
	p.draw_line(Vector2(248, 113), Vector2(248, 603), SILVER, 1.5, true)
	for y in [113, 580, 603]:
		p.diamond(Vector2(248, y), 7, SILVER)
	p.center("THE GIRL WHO STAYED", 248, 657, 19, SILVER)
	p.box(Rect2(497, 91, 746, 590), Color("0a1021f2"), p.GOLD)
	p.center("THE LUNAR VAULT     /     %d F" % Reader.FLOOR, 870, 133, 18, p.GOLD)
	p.center("The empty chair", 870, 188, 40)
	p.center("Someone kept reading to Kaguya after you left.", 870, 232, 22)
	p.center("In the mirror, she has your face.", 870, 263, 22)
	p.center(Reader.VOICES[r.hero], 870, 311, 23, SILVER)
	p.rule(592, 344, 556)
	p.center("Defeat your reflection to write the last page.", 870, 387, 21)
	for i in r.options.size():
		var elite: bool = r.options[i] == "elite"
		var path: Dictionary = Reader.PAGES[Reader.page(elite)]
		var y: int = 418 + i * 122
		var tint := p.RED if elite else p.AQUA
		var road := "Elite" if elite else "Duel"
		p.button(Rect2(554, y, 632, 53), "%s    /    %s" % [road, path.name], "pick:%d" % i, tint)
		p.center("At Kaguya    /    " + path.gift, 870, y + 86, 19, tint)


static func response(p: Page, f: Dictionary) -> void:
	var suit: String = f.get("last_suit", "")
	p.box(Rect2(429, 292, 422, 169), Color("0a0f20f0"), SILVER)
	p.center("YOUR LAST CARD    /    END TURN", 640, 323, 18, SILVER)
	var lines := ["Strike     She takes %d and hits %d harder" % [Reader.CUT, Reader.CUT],
		"Ward     She heals %d and hits %d softer" % [Reader.MEND, Reader.MEND]]
	for i in 2:
		var selected: bool = suit == ["Strike", "Ward"][i]
		var tint := p.RED if i == 0 else p.AQUA
		var y := 358 + 35 * i
		if selected:
			p.draw_rect(Rect2(438, y - 24, 404, 33), Color(tint, .15))
			p.diamond(Vector2(452, y - 7), 5, tint)
		p.center(lines[i], 640, y, 18, tint if selected or not suit else p.DIM)
	var hp := Reader.after_turn(f)
	var result := "Reader after poison    /    %d HP" % hp if f.poison else "Reader    /    %d HP left" % hp
	p.center("She falls before she can hit" if hp <= 0 else result, 640, 438, 20, p.GOLD)
