class_name SpeciesTile
extends Tile
## One species on the shelf: portrait, how many, what the next buy costs and adds.

const SIZE := Vector2(172, 124)

var kind := 0
var pool: Pool
var amount := 1
var portrait: Portrait
var known := false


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
	var urgent := (0.5 + 0.5 * sin(Time.get_ticks_msec() * 0.005)) if deal.molt else 0.0
	var season := pool.season == kind
	if season:
		var glow := 0.30 + 0.12 * sin(Time.get_ticks_msec() * 0.004)
		draw_texture_rect(Textures.glow, Rect2(Vector2(-60, -50), size + Vector2(120, 100)), false, Color(hue, glow))
	back(ready, Looks.ACCENTS[kind] if deal.molt else hue, 0.7 if season else urgent)
	if season:
		draw_rect(Rect2(11, 4, (size.x - 22.0) * pool.season_in / Balance.SEASON_LONG, 2), hue)

	var right := size.x - 11.0
	Style.text(self, font, Vector2(right, 34), str(pool.count(kind)), 27 if pool.count(kind) < 1000 else 21, Style.IVORY, HORIZONTAL_ALIGNMENT_RIGHT, false)
	var adds: String = "x%s" % Format.number(pool.molt_gain(kind)) if deal.molt else "+" + Format.number(deal.gain)
	var ink := hue.lerp(Color.WHITE, 0.25) if ready else Style.DIM
	var led := pool.leader(Pool.place_of(kind))
	if led >= 0 and led != kind:
		# against the lead a buy can cost more than it brings: then that is what the tile says
		var change: float = pool.outlook(kind, amount).rate
		if change < 0.0:
			adds = Beam.signed(change)
			ink = Beam.WARN
	Style.text(self, Style.plain(), Vector2(right, 57), adds, 17, ink, HORIZONTAL_ALIGNMENT_RIGHT, false)
	var name: String = "Molt!" if deal.molt else kindly.name
	if led == kind:
		crown(Vector2(right - 6.0, 79))
	Style.text(self, font, Vector2(11, 85), name, 18, Looks.ACCENTS[kind] if deal.molt else hue.lerp(Color.WHITE, 0.35), HORIZONTAL_ALIGNMENT_LEFT, false)
	if deal.n > 1:
		Style.text(self, Style.plain(), Vector2(right - (18.0 if led == kind else 0.0), 85), "x%d" % deal.n, 17, Style.DIM, HORIZONTAL_ALIGNMENT_RIGHT, false)
	draw_circle(Vector2(17, 101), 4.5, Style.IVORY if ready else Style.FAINT)
	Style.text(self, font, Vector2(27, 107), Format.number(deal.price), 18, Style.IVORY if ready else Style.FAINT, HORIZONTAL_ALIGNMENT_LEFT, false)

	# how far to the next molt
	var line := Rect2(11, 114, size.x - 22, 3)
	draw_rect(line, Color(hue, 0.18))
	draw_rect(Rect2(line.position, Vector2(line.size.x * pool.molt_progress(kind), 3)), Color(hue, 0.95))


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
	if deal.molt:
		lines.append("Molting now: every %s gives %s times as much." % [kindly.name, Format.number(pool.molt_gain(kind))])
	else:
		lines.append("%s: +%s a second for %s light." % ["Hatch one" if deal.n == 1 else "Hatch %d" % deal.n, Format.number(deal.gain), Format.number(deal.price)])
		lines.append("Molts at level %d (now %d): all of them x%s." % [Balance.molt_level(pool.molts[kind]), pool.levels[kind], Format.number(pool.molt_gain(kind))])
	if pool.known(Pool.kinds_in(Pool.place_of(kind))[1]):
		lines.append(Lead.ABOUT[kind] if pool.molts[kind] else "After the first molt they can lead this water.")
	return {"title": kindly.name, "lines": lines}
