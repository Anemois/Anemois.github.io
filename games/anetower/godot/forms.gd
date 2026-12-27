extends RefCounted
## Akane trades Twin moons for a different way to reach two combo.
## The promise lasts for the climb. The opportunity lasts one turn.
const TWIN := "twin"
const COMBO := 2
const STYLES := {
	"Swallow": {
		"card": "quill", "rule": "Play a free card first",
		"dawn": "Her sister catches the first cut. “You always lead with that one.”"
	},
	"Willow": {
		"card": "wall", "rule": "Spend your last energy on a Ward",
		"dawn": "Akane blocks the last cut. Her sister grins and draws a spoon."
	}
}


static func invited(r: Dictionary) -> bool:
	return r.hero == "akane" and r.floor == 1 and r.screen == "route" \
		and not r.has("style") and TWIN in r.deck and r.options == ["duel"]


static func lesson(style: String) -> String:
	return "%s    /    %s for %d combo" % [style, STYLES[style].rule, COMBO]


static func fits(style: String, c: Dictionary) -> bool:
	match style:
		"Swallow": return c.cost == 0
		"Willow": return c.cost > 0 and c.suit == "Ward"
	return false


static func decides(r: Dictionary, c: Dictionary) -> bool:
	return r.has("style") and not r.fight.has("form_hit") \
		and (r.style == "Swallow" or (c.cost > 0 and c.cost == r.fight.energy))


static func lands(r: Dictionary, c: Dictionary) -> bool:
	return decides(r, c) and fits(r.style, c)


static func apply(r: Dictionary, c: Dictionary) -> void:
	# Resolve against the price actually paid, before deducting energy.
	if not decides(r, c):
		return
	var f: Dictionary = r.fight
	f.form_hit = fits(r.style, c)
	if f.form_hit:
		# Top up printed combo. Keep other effects such as Spring ink's heal.
		f.combo += maxi(0, COMBO - (c.amount if c.effect == "combo" else 0))
