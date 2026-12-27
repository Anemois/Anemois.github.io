extends RefCounted
## The iron links are the target. Keep the Hound out of the hit flash.
const Page := preload("canvas.gd")
const Book := preload("book.gd")
const Snare := preload("snare.gd")
const CENTER := Vector2(640, 340)


static func link(p: Page, at: Vector2, angle: float, ink: Color, split: float) -> void:
	p.draw_set_transform(at, angle)
	for side: int in [-1, 1]:
		var x := (9 + split * 20) * side
		var start := PI / 2 if side == -1 else -PI / 2
		p.draw_arc(Vector2(x, 0), 9, start, start + PI, 18, ink, 4, true)
		for y: int in [-9, 9]:
			p.draw_line(Vector2(x, y), Vector2(x - 9 * side, y), ink, 4, true)
	p.draw_set_transform(Vector2.ZERO)


static func show(p: Page, f: Dictionary, cutting: bool, freeing: bool, hit: float) -> void:
	var s: Dictionary = f.snare
	var ready: bool = s.stance == "close"
	# A finishing motion plays from the last snapshot, including after contact.
	var done: int = s.cuts.size() + int(freeing and hit > 0)
	var tint := p.GOLD if ready or cutting else p.EDGE
	p.box(Rect2(436, 286, 408, 181), Color("090e1ef2"), tint)
	p.center("IRON SNARE     /     %d of %d cut" % [done, s.links], 640, 311, 18, p.GOLD)
	for i in s.links:
		var at := CENTER + Vector2((i - (s.links - 1) * .5) * 36, 0)
		if cutting and hit > 0 and i == done - 1:
			link(p, at, -.28 + hit, Color(p.GOLD, 1 - hit), sqrt(hit))
		elif i < done:
			p.paw(at, p.AQUA)
		else:
			link(p, at, -.28 if i % 2 == 0 else .28, p.GOLD if ready else p.DIM, 0)
	var line := "Open with Ward, then Strike"
	var hint := "Cut a link instead of HP  /  -%d attack" % Snare.CALM
	match s.stance:
		"away":
			line = "He pulls away"
			hint = "Try a Ward first next turn"
		"close":
			line = "He holds still. Strike the chain."
			hint = "No direct damage  /  -%d attack" % Snare.CALM
		"cut":
			line = "One link per turn"
			hint = "Open with Ward again next turn"
	if freeing and hit > 0:
		line = "Free at last"
		hint = "A name on his collar. Bramble."
	p.center(line, 640, 387, 22, p.AQUA if ready else p.IVORY)
	p.center(hint, 640, 416, 18, p.DIM)
	var prize := "Free him to upgrade the first cutting Strike"
	if not s.cuts.is_empty():
		var id: String = s.cuts.front()
		prize = "Rescue   /   " + Book.card(id).name + (" already upgraded" if id.ends_with("+") else " gets +")
	p.center(prize, 640, 450, 17, p.GOLD)


static func farewell(p: Page, hound: Dictionary) -> void:
	var card: String = Book.card(hound.card).name + "    /    " if hound.card else ""
	p.box(Rect2(144, 659, 992, 48), p.PANEL, p.GOLD)
	p.paw(Vector2(176, 683))
	p.center("%sHis tag reads Bramble. He’ll guard you at Tamamo’s gate  /  +%d block" % [card, Snare.GUARD], 640, 690, 19, p.GOLD)
