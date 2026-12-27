extends RefCounted
## The two seals stamped on the sisters' challenge also mark a live technique.
const Page := preload("canvas.gd")
const Book := preload("book.gd")
const Forms := preload("forms.gd")


static func seal(p: Page, at: Vector2, scale: float, swallow: bool, ink: Color) -> void:
	p.draw_set_transform(at, 0, Vector2.ONE * scale)
	p.draw_circle(Vector2.ZERO, 39, Color(ink, .09))
	p.draw_arc(Vector2.ZERO, 39, -.45, TAU - .65, 64, ink, 2, true)
	if swallow:
		p.draw_colored_polygon(PackedVector2Array([
			Vector2(-32, 10), Vector2(-8, 6), Vector2(-22, -24), Vector2(-4, -14),
			Vector2(4, -3), Vector2(22, -20), Vector2(14, -3), Vector2(29, 0),
			Vector2(19, 5), Vector2(5, 8), Vector2(-4, 21), Vector2(-20, 27),
			Vector2(-6, 11), Vector2(-29, 21), Vector2(-18, 12)
		]), ink)
	else:
		p.draw_arc(Vector2(19, 17), 42, 3.28, 4.92, 24, ink, 3, true)
		for i in 4:
			var root := Vector2(19, 17) + Vector2.from_angle(3.6 + .39 * i) * 42
			var end := root + Vector2(3 * sin(p.clock * 1.6 + i), 22 + 8 * (i % 3))
			p.draw_line(root, end, ink, 1.5, true)
			p.diamond(end, 4, ink)
	p.draw_set_transform(Vector2.ZERO)


static func invitation(p: Page) -> void:
	p.draw_rect(Rect2(0, 0, 1280, 720), p.DARK)
	p.picture("skills/iaido", Rect2(0, 62, 1280, 533))
	p.draw_texture_rect(p.shade, Rect2(0, 152, 1280, 443), false)
	for i in 20:
		var pos := Vector2(fposmod(i * 153 - p.clock * 41, 1280), fposmod(91 * i + p.clock * 28, 520))
		p.draw_set_transform(pos, p.clock * 1.9 + i, Vector2(1.8, .8))
		p.diamond(Vector2.ZERO, 2 + i % 4, Color(p.RED, .55))
	p.draw_set_transform(Vector2.ZERO)
	# Darken the lettering side of the painting without dimming Akane's face.
	p.draw_set_transform(Vector2(655, 62), PI / 2)
	p.draw_texture_rect(p.shade, Rect2(0, 0, 533, 655), false, Color(1, 1, 1, .83))
	p.draw_set_transform(Vector2.ZERO)
	p.text(Book.WINGS[0].to_upper(), 54, 118, 18, p.GOLD)
	p.rule(54, 133, 340)
	p.text("Before breakfast", 52, 191, 43)
	p.text("The sun is missing. On its library slip,", 55, 235, 21)
	p.text("a challenge in her sister’s handwriting.", 55, 264, 21)
	p.text("“Pick a move, Akane. I’ll learn the other.", 54, 334, 25, p.GOLD)
	p.text("Loser makes breakfast.”", 54, 370, 25, p.GOLD)
	p.center("Trade %s for a style this climb. Its card starts in your first hand." % Book.card(Forms.TWIN).name, 640, 428, 22)
	for i in Forms.STYLES.size():
		var style: String = Forms.STYLES.keys()[i]
		var form: Dictionary = Forms.STYLES[style]
		var c := Book.card(form.card)
		var swallow := style == "Swallow"
		var tint := p.RED if swallow else p.AQUA
		var box := Rect2(51 + 599 * i, 453, 579, 145)
		var hot := p.zone(box, "train:%d" % i)
		if hot:
			box.position.y -= 5
		var at := box.position
		p.box(box, p.DARK.lerp(tint, .22 if hot else .08), p.GOLD if hot else tint)
		seal(p, at + Vector2(63, 73), 1.0, swallow, tint)
		p.text(style, at.x + 121, at.y + 41, 28, tint)
		p.rule(at.x + 122, at.y + 55, 428, tint)
		p.center("%d combo total   /   Each turn" % Forms.COMBO, at.x + 416, at.y + 39, 18, p.GOLD)
		p.text(form.rule, at.x + 121, at.y + 87, 21)
		var effect := "%d damage" % c.damage if c.damage else "%d block" % c.block
		p.text("%s    /    %d energy    /    %s" % [c.name, c.cost, effect], at.x + 121, at.y + 121, 19, tint)
	p.button(Rect2(394, 632, 492, 52), "Keep %s    /    No style" % Book.card(Forms.TWIN).name, "pick:0", p.DIM)


# The leading edge crosses the target on contact. Willow rises from guard.
static func cut(p: Page, target: Vector2, t: float, contact: float, willow: bool, ink: Color) -> void:
	var axis := Vector2(1, -.24 if willow else .24)
	var tail := target - axis * lerpf(540, -172, smoothstep(contact, .94, t))
	var tip := target + axis * (172 * smoothstep(contact, .64, t) - 540 * (1 - smoothstep(.34, contact, t)))
	var strength := smoothstep(.34, contact, t) * (1 - smoothstep(.63, .94, t))
	if strength < .01:
		return
	var mid := tail.lerp(tip, .65)
	for i: int in [3, 1]:
		var width := axis.orthogonal() * strength * 7 * i
		p.draw_colored_polygon(PackedVector2Array([tail, mid + width, tip, mid - width]),
			Color(ink, strength * .36) if i == 3 else Color(p.IVORY, strength))


static func status(p: Page, r: Dictionary) -> void:
	var f: Dictionary = r.fight
	var swallow: bool = r.style == "Swallow"
	var tint := p.RED if swallow else p.AQUA
	var y := 201 if r.has("cat_suit") else 161
	var line: String = Forms.STYLES[r.style].rule
	if f.get("form_hit", false):
		line = "%s    /    %d combo earned" % [r.style, Forms.COMBO]
		tint = p.GOLD
	elif f.has("form_hit") or (not swallow and f.energy == 0):
		line = "%s    /    Try next turn" % r.style
		tint = p.DIM
	p.box(Rect2(40, y, 354, 35), p.PANEL, tint)
	seal(p, Vector2(60, y + 17), .35, swallow, tint)
	p.center(line, 230, y + 24, 18, tint)
