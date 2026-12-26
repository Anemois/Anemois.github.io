extends RefCounted
const Homeward := preload("homeward.gd")
const Forms := preload("forms.gd")
const Aviary := preload("aviary.gd")
const Bindery := preload("bindery.gd")
const Page := preload("canvas.gd")
const DuetView := preload("duet_view.gd")
const Book := preload("book.gd")
const Duel := preload("duel.gd")
const Village := preload("village.gd")
const Greenhouse := preload("greenhouse.gd")
const Post := preload("post.gd")
const Familiar := preload("familiar.gd")
const Orchard := preload("orchard.gd")


static func toolbar(p: Page, r: Dictionary, record: Dictionary) -> void:
	p.draw_rect(Rect2(0, 0, 1280, 62), Color("090d1af5"))
	p.text("D%d   /   %02d F" % [r.tier, r.floor], 24, 40, 22, p.GOLD)
	if r.screen == "battle" and r.has("partner"):
		DuetView.banner(p, r)
	elif r.screen == "battle" and r.has("errand"):
		Homeward.trail(p, r)
	else:
		p.text("%s    %d HP    ·    %d gold" % [r.hero.capitalize(), maxi(0, r.hp), r.gold], 180, 40, 21)
	p.button(Rect2(600, 10, 122, 42), "Deck  D", "deck", p.AQUA, false, 18)
	p.button(Rect2(735, 10, 122, 42), "Rules", "help", p.AQUA, false, 18)
	p.button(Rect2(870, 10, 122, 42), "Sound on" if record.sound else "Muted", "sound", p.DIM, false, 18)
	p.button(Rect2(1005, 10, 90, 42), "2x" if record.fast else "1x", "fast", p.DIM, false, 18)
	p.button(Rect2(1108, 10, 148, 42), "Save & exit", "home", p.GOLD, false, 18)


static func show(p: Page, panel: String, r: Dictionary, page: int, id: String, marked: int) -> void:
	p.zones.clear()
	if panel == "bird":
		Aviary.choose(p, r)
		return
	if panel == "bindery":
		Bindery.shop(p, r, page, marked)
		return
	if panel == "pocket":
		Bindery.choose(p, r)
		return
	if panel == "lamps":
		Village.show(p, r)
		return
	p.draw_rect(Rect2(0, 0, 1280, 720), Color("030613c8"))
	p.box(Rect2(85, 54, 1110, 612), p.PANEL, p.GOLD)
	p.button(Rect2(520, 589, 240, 54), "Back", "back", p.AQUA)
	match panel:
		"letter": Post.choose(p, r.fight)
		"sow": Greenhouse.select_card(p, r)
		"confirm":
			p.center("Start over?", 640, 216, 45)
			p.center("Your active Godot climb will be replaced. Your clears are safe.", 640, 293, 24)
			p.button(Rect2(469, 376, 342, 65), "Begin a new climb", "replace", p.RED)
		"help":
			p.center("A reader’s guide", 640, 132, 41, p.GOLD)
			var lines := [
				"Take the dawn back from the three wardens on floors 10, 20 and 30.",
				"Play cards with a tap or 1–5. The diamond shows the energy cost.",
				"Strike deals damage. Ward adds block for this turn. E ends the turn.",
				"Follow the seal in order. Other cards do not break your sequence.",
				"A complete seal cuts 6 damage and stops the curse. Block absorbs the rest.",
				"Q triggers your free skill once per turn. D opens your deck and keepsakes.",
				Book.HEROES[id].skill + "   /   " + Book.HEROES[id].description,
				"Poison strikes before the foe moves, then fades by 1. Combo resets each turn.",
				"For peace, offer a gift with F once per turn. Light all lanterns to win a warden over."
			]
			for i in range(lines.size()):
				p.center(lines[i], 640, 188 + i * 45, 22, p.AQUA if i == 6 else p.IVORY)
		"deck", "edit":
			var study: bool = r.screen == "camp"
			var title := "Deck   /   %d cards" % r.deck.size()
			if panel == "deck" and r.has("pockets"):
				title += "      ·      Pocket   /   " + Bindery.names(r)
			if panel == "edit":
				title = "Study   /   +3 damage or block" if study else "Remove one card   /   25 gold"
			var lessons: PackedStringArray = []
			if r.get("pear") == "seeds":
				lessons.append("Ren’s seeds    /    %d starting poison" % Orchard.SEEDS)
			elif r.get("pear") == "breakfast" and Orchard.fruit(r.deck):
				lessons.append("Pear    /    Every opening hand")
			elif r.get("pear") == "picked" and Orchard.fruit(r.deck):
				lessons.append("Bring the pear to Ren on %dF" % Orchard.DOOR)
			if r.has("style"):
				lessons.append(Forms.lesson(r.style))
			if r.has("cat_suit"):
				lessons.append("Index    /    " + Familiar.lesson(r.cat_suit))
			p.center(title, 640, 110 if lessons.is_empty() else 93, 30, p.GOLD)
			p.center("      ·      ".join(lessons), 640, 122, 18, p.AQUA)
			for i in range(page * 12, mini(r.deck.size(), page * 12 + 12)):
				var c := Duel.card_stats(r, r.deck[i])
				var pos := Vector2(124 + i % 3 * 349, 138 + int(i % 12 / 3) * 80)
				var rect := Rect2(pos, Vector2(333, 70))
				var enabled: bool = panel == "edit" and (not study or not r.deck[i].ends_with("+"))
				p.deck_row(rect, c, "modify:%d" % i if enabled else "")
				if r.get("cat_suit") == c.suit and (study or r.deck[i].ends_with("+")):
					p.paw(pos + Vector2(18, 20))
			if r.has("errand"):
				Homeward.parcel(p, r)
			for i in range(r.charms.size()):
				var name: String = r.charms[i]
				var paired: bool = r.charms.size() > 3
				var x := 390 + (i % 2) * 500 if paired else 640
				var y := 498 + int(i / 2) * 39 if paired else 483 + i * 33
				p.center(name + "    /    " + Book.CHARMS[name], x, y, 19, p.GOLD)
			if not r.gifts.is_empty():
				p.center("Dawn    /    +%d starting block    ·    +%d on first Strike" % [Book.SHELTER_BLOCK * r.gifts.count("Shelter"), Book.FLAME_DAMAGE * r.gifts.count("Flame")], 640, 578, 17, p.AQUA)
			if page > 0:
				p.button(Rect2(123, 589, 210, 54), "Previous", "prev")
			if (page + 1) * 12 < r.deck.size():
				p.button(Rect2(945, 589, 210, 54), "Next", "next")
