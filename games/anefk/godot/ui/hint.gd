class_name Hint
extends Control
## One short hint at a time for a newcomer, gone as soon as it is done.

var pool: Pool
var world: World
var shelf: Shelf
## a wonder that was just bought for the first time, until it has been used (or some seconds have passed)
var fresh := -1
var fresh_for := 0.0
## the reef has been opened since the moon last had news
var moon_seen := false
var moon_for := 16.0
var words := ""
var shown := 0.0
var time := 0.0


func _init(with: Pool, pond: World) -> void:
	pool = with
	world = pond
	mouse_filter = MOUSE_FILTER_IGNORE


func wonder(which: int) -> void:
	fresh = which
	fresh_for = 14.0 if which == 0 else 10.0


func wanted() -> String:
	if pool.catches == 0:
		return "Hold on the water to gather light, let go to catch it"
	if pool.levels[0] == 0 and pool.tides == 0:
		if pool.light >= pool.price(0):
			return "Enough light: hatch your first Glim on the shelf below"
		return "Again! The more you catch in one go, the more each is worth"
	if world.gold.active():
		return ["Hold to draw the golden beads in, let go to catch them",
			"Hold, and keep the goldfin inside your light",
			"Hold, and draw through all the stars"][world.where] if pool.golds[world.where] <= 2 else ""
	if world.where == 0 and world.stirs.words():
		return world.stirs.words()
	if pool.charges and pool.goldens == 0:
		return "Your lantern is golden: hold, gather a crowd of motes, let go"
	if pool.golds[world.where] == 0 and world.drops.all:
		return ["Golden light on the water: touch it", "A golden fish circles in the kelp: touch it", "A golden star hangs in the dark: touch it"][world.where]
	if fresh >= 0:
		return ["Motes drift into the eddy: catch them all in its middle",
			"The shoal gathers motes for you, even while you are away",
			"Hold and sweep the lantern: it wakes plankton you can catch"][fresh]
	for where: int in [1, 2]:
		if pool.is_open(where) and pool.visited[where] == 0:
			return ("The way down is open: dive into the glow, or press %d" if pool.place == where - 1 else "Another depth is open: press %d") % (where + 1)
	if pool.tide_ready() and not moon_seen:
		return "The moon is full: the tide can go out. Touch the moon, or press 4"
	if pool.tides == 0 and pool.visited[2] and not moon_seen and moon_for > 0.0:
		return "The moon pulls at the water, more with all the light you earn: touch it"
	if world.guest.here() and world.guest_sum == 0.0:
		return "The Guest is here: hold and sweep the lantern along its back"
	if pool.buoy >= Balance.BUOY_MOST and pool.tides < 5:
		return "The buoy is full: touch it"
	if pool.molts.max() == 0 and pool.tides == 0:
		for kind in 6:
			if pool.molt_due(kind):
				return "%s is ready to molt: its next buy makes all of them shine" % Balance.SPECIES[kind].name
	return ""


func _process(delta: float) -> void:
	time += delta
	fresh_for -= delta
	if words.begins_with("The moon pulls"):
		moon_for -= delta
	if fresh_for <= 0.0:
		fresh = -1
	var want := wanted()
	if want != words:
		shown = move_toward(shown, 0.0, delta * 3.0)
		if shown == 0.0:
			words = want
	else:
		shown = move_toward(shown, 1.0 if words else 0.0, delta * 2.0)
	queue_redraw()


func _draw() -> void:
	if words.is_empty() or shown <= 0.0:
		return
	var at := Vector2(size.x * 0.5, 58.0)
	var wide := Style.bold().get_string_size(words, HORIZONTAL_ALIGNMENT_LEFT, -1, 22).x
	draw_style_box(Style.box(Color(0.02, 0.06, 0.08, 0.62 * shown), Color(Style.IVORY, 0.20 * shown), 22), Rect2(at.x - wide * 0.5 - 24, at.y - 30, wide + 48, 44))
	Style.text(self, Style.bold(), at, words, 22, Color(Style.IVORY, shown), HORIZONTAL_ALIGNMENT_CENTER, false)
	if pool.catches == 0 and not world.hand.holding:
		# a ring that closes, where a hand could be
		var spot := Vector2(size.x * 0.40, size.y * 0.40)
		var t := fposmod(time * 0.45, 1.0)
		var wave := lerpf(80.0, 18.0, smoothstep(0.0, 0.75, t))
		draw_arc(spot, wave, 0.0, TAU, 48, Color(Style.IVORY, sin(PI * t) * 0.75 * shown), 2.0, true)
		draw_circle(spot, 7.0, Color(Style.IVORY, 0.7 * shown), true, -1.0, true)
	elif pool.levels[0] == 0 and pool.tides == 0 and pool.light >= pool.price(0):
		var tip := Vector2(shelf.position.x + SpeciesTile.SIZE.x * 0.5, size.y - 152.0 + sin(time * 4.0) * 5.0)
		draw_colored_polygon(PackedVector2Array([tip + Vector2(-13, -14), tip + Vector2(13, -14), tip]), Color(Style.IVORY, shown))
