class_name SpeciesTile
extends Tile
## One species on the shelf: portrait, how many, what the next buy costs and adds.

const SIZE := Vector2(172, 124)

var kind := 0
var pool: Pool
var amount := 1
var portrait: Portrait
var known := false
## what the buy under the pointer would take out of the light saved for this one's molt
var eaten := 0.0


func _init(of: int) -> void:
	super()
	kind = of
	size = SIZE
	repeats = true
	portrait = Portrait.new(kind)
	portrait.size = Vector2(76, 70)
	portrait.position = Vector2(8, 0)
	portrait.shade(true)
	add_child(portrait)


func _process(delta: float) -> void:
	super(delta)
	if pool.known(kind) != known:
		known = not known
		portrait.shade(not known)
		portrait.flash = 1.0
		pulse = 1.0
	portrait.molts = pool.worn(kind)
	portrait.tight = pool.ripe(kind)


func bought() -> void:
	pulse = 1.0
	portrait.flash = 1.0


func _draw() -> void:
	var font := Style.bold()
	var kindly := Balance.SPECIES[kind]
	if not known:
		draw_style_box(Style.box(Color(Style.PANEL, 0.55), Color(Style.DIM, 0.10)), Rect2(Vector2.ZERO, size))
		Style.text(self, Style.plain(), Vector2(size.x * 0.5, 92), "when your light", 17, Style.FAINT, HORIZONTAL_ALIGNMENT_CENTER, false)
		Style.text(self, Style.plain(), Vector2(size.x * 0.5, 113), "reaches " + Format.depth(kindly.depth), 17, Style.FAINT, HORIZONTAL_ALIGNMENT_CENTER, false)
		return
	var deal := pool.offer(kind, amount)
	var ready: bool = deal.price <= pool.light
	var hue := Looks.HUES[kind]
	# only a molt there is light for calls out loud. Until then it is a wish that fills up.
	var urgent := (0.5 + 0.5 * sin(Time.get_ticks_msec() * 0.005)) if deal.molt and ready else 0.0
	var season := pool.season == kind
	if season:
		var glow := 0.30 + 0.12 * sin(Time.get_ticks_msec() * 0.004)
		draw_texture_rect(Textures.glow, Rect2(Vector2(-60, -50), size + Vector2(120, 100)), false, Color(hue, glow))
	if deal.molt and ready:
		draw_texture_rect(Textures.glow, Rect2(Vector2(-50, -40), size + Vector2(100, 80)), false, Color(Looks.ACCENTS[kind], 0.20 + 0.16 * urgent))
	back(ready, Looks.ACCENTS[kind] if deal.molt else hue, 0.7 if season else (urgent if ready else 0.3 * float(deal.molt)))
	if season:
		draw_rect(Rect2(11, 4, (size.x - 22.0) * pool.season_in / Balance.SEASON_LONG, 2), hue)

	var right := size.x - 11.0
	Style.text(self, font, Vector2(right, 34), str(pool.count(kind)), 27 if pool.count(kind) < 1000 else 21, Style.IVORY, HORIZONTAL_ALIGNMENT_RIGHT, false)
	var adds: String = "all x%s" % Format.number(deal.times) if deal.molt else "+" + Format.number(deal.gain)
	var ink := hue.lerp(Color.WHITE, 0.25) if ready else Style.DIM
	if deal.molt:
		ink = Looks.ACCENTS[kind].lerp(Color.WHITE, 0.25)
	var led := pool.leader(Pool.place_of(kind))
	if led >= 0 and led != kind:
		# against the lead a buy can cost more than it brings: then that is what the tile says
		var change: float = pool.outlook(kind, amount).steady
		if change < 0.0:
			adds = Beam.signed(change)
			ink = Beam.WARN
	Style.text(self, Style.plain(), Vector2(right, 57), adds, 17, ink, HORIZONTAL_ALIGNMENT_RIGHT, false)
	var name: String = ("Molt!" if ready else "Molt") if deal.molt else kindly.name
	if led == kind:
		crown(Vector2(right - 6.0, 79))
	away()
	Style.text(self, font, Vector2(11, 85), name, 18, Looks.ACCENTS[kind] if deal.molt else hue.lerp(Color.WHITE, 0.35), HORIZONTAL_ALIGNMENT_LEFT, false)
	var many: int = deal.n + deal.get("more", 0)
	if many > 1:
		Style.text(self, Style.plain(), Vector2(right - (18.0 if led == kind else 0.0), 85), "x%d" % many, 17, Style.DIM, HORIZONTAL_ALIGNMENT_RIGHT, false)
	draw_circle(Vector2(17, 101), 4.5, Style.IVORY if ready else Style.FAINT)
	Style.text(self, font, Vector2(27, 107), Format.number(deal.price), 18, Style.IVORY if ready else Style.FAINT, HORIZONTAL_ALIGNMENT_LEFT, false)

	if deal.molt:
		saved(deal.price, ready)
		return
	# how far to the next molt
	var line := Rect2(11, 114, size.x - 22, 3)
	draw_rect(line, Color(hue, 0.18))
	draw_rect(Rect2(line.position, Vector2(line.size.x * pool.molt_progress(kind), 3)), Color(hue, 0.95))


## Where they live now, when that isn't here.
func away() -> void:
	var at := Company.at(pool, kind)
	var home := Pool.place_of(kind)
	portrait.modulate.a = 1.0 if at == home else 0.55
	if at == home:
		return
	var words: String = ("up in %s" if at < home else "down in %s") % Balance.PLACES[at].name.replace("The", "the")
	var wide := Style.plain().get_string_size(words, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x
	draw_style_box(Style.box(Color(0.02, 0.07, 0.09, 0.95), Color(Looks.HUES[kind], 0.7), 9), Rect2(8.0, -9.0, wide + 16.0, 19.0))
	Style.text(self, Style.plain(), Vector2(16.0, 5.0), words, 14, Looks.HUES[kind].lerp(Color.WHITE, 0.5), HORIZONTAL_ALIGNMENT_LEFT, false)


## The light saved for a molt, when there will be enough, and what the buy under the pointer would take from it.
func saved(price: float, ready: bool) -> void:
	var tone := Looks.ACCENTS[kind]
	var words: String = "now" if ready else "in " + Format.wait(pool.wait_for(price))
	Style.text(self, Style.bold() if ready else Style.plain(), Vector2(size.x - 11.0, 107), words, 17, tone.lerp(Color.WHITE, 0.35), HORIZONTAL_ALIGNMENT_RIGHT, false)
	var line := Rect2(11, 112, size.x - 22, 6)
	var have := clampf(pool.light / price, 0.0, 1.0)
	draw_rect(line, Color(tone, 0.20))
	draw_rect(Rect2(line.position, Vector2(line.size.x * have, line.size.y)), tone)
	if have > 0.02:
		var tip_at := line.position + Vector2(line.size.x * have, line.size.y * 0.5)
		draw_texture_rect(Textures.glow, Rect2(tip_at - Vector2(13, 13), Vector2(26, 26)), false, Color(tone.lerp(Color.WHITE, 0.4), 0.55 + 0.25 * sin(Time.get_ticks_msec() * 0.004)))
	if eaten > 0.0:
		var left := clampf((pool.light - eaten) / price, 0.0, 1.0)
		if left < have:
			draw_rect(Rect2(line.position.x + line.size.x * left, line.position.y, line.size.x * (have - left), line.size.y), Beam.WARN)


## The small mark of who leads here.
func crown(at: Vector2) -> void:
	var hue := Looks.HUES[kind]
	draw_texture_rect(Textures.glow, Rect2(at.x - 16.0, at.y - 16.0, 32.0, 32.0), false, Color(hue, 0.8))
	draw_colored_polygon(PackedVector2Array([at + Vector2(-8, 5), at + Vector2(-8, -5), at + Vector2(-3.5, 0), at + Vector2(0, -7), at + Vector2(3.5, 0), at + Vector2(8, -5), at + Vector2(8, 5)]), Style.IVORY)


func tip() -> Dictionary:
	var kindly := Balance.SPECIES[kind]
	if not known:
		return {"title": "Something down there", "lines": ["It comes when your light reaches %s." % Format.depth(kindly.depth),
			"All the light you earn goes deeper, spent or not."]}
	var deal := pool.offer(kind, amount)
	var lines: Array[String] = [kindly.about]
	if pool.count(kind) > 0:
		lines.append("%s %s a second, %d%% of all." % ["It gives" if pool.count(kind) == 1 else "%d of them give" % pool.count(kind), Format.number(pool.now_of(kind)),
			roundi(100.0 * pool.now_of(kind) / maxf(pool.rate(), 1e-9))])
	if pool.season == kind:
		lines.append("Its season: %d times the light, and half the price." % int(Balance.SEASON_GAIN))
	var bud := arm()
	if bud:
		lines.append(bud)
	if deal.molt:
		lines.append("A molt: they slip out of their old skins, and every %s gives %s times as much." % [kindly.name, Format.number(deal.times)])
		lines.append(advice())
	else:
		lines.append("%s: +%s a second for %s light." % ["Hatch one" if deal.n + deal.more == 1 else "Hatch %d" % (deal.n + deal.more), Format.number(deal.gain), Format.number(deal.price)])
		var against := takes_lead(deal.gain)
		if against:
			lines.append(against)
		lines.append("Can molt at level %d (now %d): all of them x%s." % [Balance.molt_level(pool.molts[kind]), pool.grown(kind), Format.number(pool.molt_gain(kind))])
	if pool.known(Pool.kinds_in(Pool.place_of(kind))[1]):
		lines.append(Lead.ABOUT[kind] if pool.molts[kind] else "After the first molt they can lead this water.")
	lines.append_array(CompanyWords.buys(pool, kind, amount))
	if Company.hollow(pool, 0) or Company.hollow(pool, 1):
		for bond in Company.PAIRS.size():
			if Company.PAIRS[bond].has(kind) and Company.paired(pool, bond as Company.Bond) == 0:
				lines.append(CompanyWords.WHO[bond] + ("." if Company.FEARS[bond] < 0 else ". %s." % CompanyWords.FEAR[bond]))
	return {"title": kindly.name, "lines": lines}


## Why the tile shows less than its creatures give: the buy takes from whoever leads here. "" when it doesn't.
func takes_lead(gain: float) -> String:
	var led := pool.leader(Pool.place_of(kind))
	if led < 0 or led == kind:
		return ""
	var seen := pool.outlook(kind, amount)
	if seen.steady >= 0.98 * gain:
		return ""
	return "But the %s %s: %s%s a second in all." % [Beam.names(led), "lead it less firmly" if seen.leader == led else "stop leading this water", "" if seen.steady < 0.0 else "+", Beam.signed(seen.steady)]


## What the first buds of the reef do to this species, or "".
func arm() -> String:
	if pool.rising and kind == 2:
		return "The current: they give %d times the light, and each one brings more Glims and Frills up into the Pool." % int(Balance.JELLY_GAIN)
	if pool.has("budding") and pool.swarming() == kind:
		return "There are most of these, so they come in litters: one more with each for every %d." % Balance.LITTER[kind]
	if kind == Balance.FED_KIND and pool.has("undertow"):
		return "Fed by your catches: %s times cheaper by now. Every mote helps." % Format.number(pool.feast())
	if kind == Balance.HUNGRY_KIND and pool.has("undertow"):
		return "Hungry: the Frills eat what you catch. These give little."
	return "%d came up with the current. Every Jelly brings more." % pool.carried(kind) if pool.carried(kind) else ""


## Is it wise to molt now? One plain sentence, from the numbers of this moment.
func advice() -> String:
	var seen := pool.weigh_molt(kind)
	var own := "It pays itself back in %s" % Format.wait(seen.back)
	if seen.other < 0:
		return own + "."
	var other: String = "one more " + Balance.SPECIES[seen.other].name
	if pool.molt_due(seen.other):
		other = "the %s molt" % Balance.SPECIES[seen.other].name
	if seen.wait <= 0.0:
		return "%s; %s would take %s." % [own, other, Format.wait(seen.other_back)] if seen.other_back >= seen.back else "%s has paid itself back sooner, in %s; this takes %s." % [other.left(1).to_upper() + other.substr(1), Format.wait(seen.other_back), Format.wait(seen.back)]
	if seen.other_back < seen.wait:
		return "%s pays itself back in %s: that first, and the molt comes sooner." % [other.left(1).to_upper() + other.substr(1), Format.wait(seen.other_back)]
	return "Worth saving for: nothing else pays itself back before there is light for it."
