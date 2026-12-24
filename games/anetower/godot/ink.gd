extends RefCounted
## The Wraith spends one turn on each page. Its HP is the ink on that
## page, so all sources of damage (even Mirror and poison) clean it.
const Luck := preload("luck.gd")
const FOE := "ink"
const FLOOR := 7
const FEED := 8
const GOLD := 8
const PAGES := {
	"Nyx": {"art": "twinb", "feed": "Ward", "card": "nightfall"},
	"Lumi": {"art": "twina", "feed": "Strike", "card": "sunrise"}
}
const BOTH := "everafter"


static func open(r: Dictionary) -> void:
	var f: Dictionary = r.fight
	f.pages = PAGES.keys()
	if Luck.roll(r, 2) == 1:
		f.pages.reverse()
	f.saved = []
	f.max_hp = 27 + 3 * (r.tier - 1)


static func target(f: Dictionary) -> String:
	return f.pages[f.turn - 1]


static func feeds(f: Dictionary, suit: String) -> bool:
	return f.foe == FOE and PAGES[target(f)].feed == suit


static func pressure(f: Dictionary) -> int:
	# The end-of-turn poison tick is already included in the preview.
	return maxi(0, f.hp + f.attack - f.poison)


static func settle(r: Dictionary, through: int, cover: bool) -> void:
	var f: Dictionary = r.fight
	if cover:
		r.hp -= through
	if through == 0 or cover:
		f.saved.append(target(f))
	f.poison = maxi(0, f.poison - 1)
	f.finished = f.turn == f.pages.size()


static func prize(saved: Array) -> String:
	if saved.is_empty():
		return ""
	return BOTH if saved.size() == PAGES.size() else PAGES[saved.front()].card
