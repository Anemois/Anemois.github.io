extends RefCounted
## The bookbinder offers one seam before each chapter gift. The cover
## opens again in combat without changing which five cards were dealt.
const Page := preload("canvas.gd")
const Book := preload("book.gd")
const Duel := preload("duel.gd")
const Forms := preload("forms.gd")
const Pocket := preload("pocket.gd")
const ROWS := 6
const LINES := {
	"akane": "“Your sister chose the red thread.”",
	"veria": "“I found a seed in the spine. Still green.”",
	"shiro": "“A strand from your old bell rope.”",
	"homura": "“I saved a little wick for the seam.”"
}


static func names(r: Dictionary) -> String:
	var cards: PackedStringArray = []
	for id in r.get("pockets", []):
		cards.append(Book.card(id).name)
	return "  ·  ".join(cards)


static func seam(p: Page, at: Vector2, width: float) -> void:
	for side in [-1, 1]:
		var start := at + Vector2(14 * side, 0)
		p.draw_dashed_line(start, at + Vector2(width * side, 0), p.GOLD, 1.5, 7)
	p.diamond(at, 10, p.GOLD)
	p.diamond(at, 6, p.DARK)
	p.diamond(at, 3 + 1.5 * sin(p.clock * 3), p.GOLD)


static func invitation(p: Page, r: Dictionary) -> void:
	var sewn := r.has("stitch_at")
	var tint := p.AQUA if sewn else p.GOLD
	p.box(Rect2(39, 490, 418, 188), Color("0a1021f5"), tint)
	seam(p, Vector2(248, 491), 181)
	if sewn:
		p.center(Book.card(r.pockets.back()).name + " sewn in", 248, 533, 24, tint)
		p.center("R opens the pocket in battle.", 248, 567, 19)
		p.center("Choose either gift to keep it.", 248, 593, 18, p.DIM)
		p.button(Rect2(58, 611, 380, 48), "Undo    /    Refund %d gold" % Pocket.PRICE, "undo", tint, false, 19)
		return
	p.center("The bookbinder’s offer", 248, 533, 24, tint)
	p.center("Set a card aside for any turn." if not r.has("pockets") else "Set a second card aside.", 248, 566, 20)
	var note := "One pocket play per battle."
	if r.deck.size() <= Book.MIN_DECK:
		note = "Keep at least %d cards in your deck." % Book.MIN_DECK
	elif r.gold < Pocket.PRICE:
		note = "You need %d more gold." % (Pocket.PRICE - r.gold)
	p.center(note, 248, 594, 18, p.DIM)
	p.button(Rect2(58, 611, 380, 48), "Choose a card    /    %d gold" % Pocket.PRICE,
		"bindery" if Pocket.can_sew(r) else "", tint, false, 19)


static func shop(p: Page, r: Dictionary, page: int, selected: int) -> void:
	p.draw_set_transform(Vector2(1280, 0), 0, Vector2(-1, 1))
	p.backdrop("shop", .09)
	p.draw_set_transform(Vector2.ZERO)
	p.box(Rect2(27, 315, 480, 375), Color("0b1020f2"), p.GOLD)
	p.center("The secret pocket", 267, 367, 35)
	p.center(LINES[r.hero], 267, 406, 20, p.GOLD)
	seam(p, Vector2(267, 431), 205)
	p.center("Move one card out of the draw pile.", 267, 470, 21)
	p.center("On any turn, play it at its usual cost.", 267, 501, 21)
	p.center("It stays in the cover for this climb.", 267, 532, 19, p.DIM)
	var note := "One pocket play per battle."
	if r.has("pockets"):
		note = "Use this or %s once per battle." % names(r)
	p.center(note, 267, 566, 20, p.AQUA)
	var label := "Choose a card first"
	if selected >= 0:
		label = "Sew in %s    /    %d gold" % [Book.card(r.deck[selected]).name, Pocket.PRICE]
	p.button(Rect2(47, 599, 440, 63), label, "sew" if selected >= 0 else "", p.GOLD, true, 20)

	p.box(Rect2(533, 31, 720, 659), Color("0b1020f2"), p.GOLD)
	p.text("Choose from your deck", 555, 84, 27)
	p.center("%d gold" % r.gold, 1161, 84, 23, p.GOLD)
	var start := page * 2 * ROWS
	for i in range(start, mini(start + 2 * ROWS, r.deck.size())):
		var y := 116 + int((i - start) / 2) * 79
		var rect := Rect2(553 + i % 2 * 347, y, 333, 70)
		p.deck_row(rect, Duel.card_stats(r, r.deck[i]), "mark:%d" % i, i == selected)
	if page > 0:
		p.button(Rect2(553, 608, 191, 48), "Previous", "prev")
	if start + 2 * ROWS < r.deck.size():
		p.button(Rect2(1042, 608, 191, 48), "Next", "next")
	p.button(Rect2(783, 608, 220, 48), "Back", "back", p.DIM)


static func shortcut(p: Page, r: Dictionary) -> void:
	var f: Dictionary = r.fight
	var used := f.has("pocket_used")
	var rect := Rect2(1105, 504, 150, 75)
	var hot := p.zone(rect, "" if used else "pocket")
	var tone := p.DIM if used else p.GOLD
	p.box(rect, p.DARK.lerp(tone, .24 if hot else .08), tone)
	p.center("Used" if used else "R   Pocket", 1180, 533, 19, tone)
	var label := names(r) if r.pockets.size() == 1 else "Choose one"
	if used:
		label = Book.card(f.pocket_used).name
	p.center(label, 1180, 563, 16)
	p.center("Draw %d   Spent %d" % [f.draw.size(), f.discard.size()], 1180, 685, 16, p.DIM)


static func choose(p: Page, r: Dictionary) -> void:
	p.draw_rect(Rect2(0, 0, 1280, 720), Color("030613bf"))
	p.box(Rect2(260, 93, 760, 540), p.PANEL, p.GOLD)
	seam(p, Vector2(640, 94), 350)
	p.center("The secret pocket", 640, 151, 36)
	p.center("Play one card this battle, now or on a later turn.", 640, 190, 22)
	p.center("%d energy left" % r.fight.energy, 640, 226, 20, p.GOLD)
	for i in r.pockets.size():
		var x: float = 640 + (i - (r.pockets.size() - 1) * .5) * 300
		var c := Duel.card_stats(r, r.pockets[i])
		var enough: bool = c.cost <= r.fight.energy
		p.card(Rect2(x - 130, 258, 260, 199), c, "reserve:%d" % i if enough else "", str(i + 1))
		var note := "Play    /    %d" % (i + 1)
		if Forms.lands(r, c):
			note = "%s    /    %d combo" % [r.style, Forms.COMBO]
		p.center(note if enough else "Need more energy", x, 491, 19, p.AQUA if enough else p.DIM)
	p.button(Rect2(481, 537, 318, 53), "Keep for later    /    R", "back", p.GOLD)
