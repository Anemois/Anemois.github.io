class_name Hint
extends Control
## One short hint at a time for a newcomer, gone as soon as it is done.

## seconds a molt waits before anybody says a word about it
const WAITED := 240.0
const HOLLOW: Array[String] = ["A hollow in the rock, on the left: touch it, and choose the water you want",
	"A hollow among the roots, on the left: touch it, and choose the water you want"]

var pool: Pool
var world: World
var shelf: Shelf
var status: Status
## a wonder that was just bought for the first time, until it has been used (or some seconds have passed)
var fresh := -1
var fresh_for := 0.0
## the reef has been opened since the moon last had news
var moon_seen := false
var moon_for := 16.0
## who has been waiting for a molt: the species or -1, for how many seconds, and what was spent on other things meanwhile
var due := -1
var due_for := 0.0
var elsewhere := 0.0
## seconds the word about it is still to be read
var nudge_for := 0.0
## the same for the empty hollow of the Pool and that of the Kelp
var hollow_for: Array[float] = [60.0, 20.0]
var words := ""
## what the open volume takes in the corner
var room := 0.0
var shown := 0.0
var time := 0.0


func _init(with: Pool, pond: World) -> void:
	pool = with
	world = pond
	mouse_filter = MOUSE_FILTER_IGNORE


func wonder(which: int) -> void:
	fresh = which
	fresh_for = 14.0 if which == 0 else 10.0


## Something was bought.
func spent(kind: int, price: float) -> void:
	if kind != due:
		elsewhere += price


## Somebody who keeps spending while a molt waits hears about it once in a whole game.
func watch_molts(delta: float) -> void:
	if due < 0 or not pool.molt_due(due) or Pool.place_of(due) != world.where:
		due = -1
		due_for = 0.0
		elsewhere = 0.0
		for kind in Pool.kinds_in(world.where):
			if pool.known(kind) and pool.molt_due(kind):
				due = kind
				break
		return
	due_for += delta
	if pool.nudged or pool.tides or due_for < WAITED:
		return
	var seen := pool.weigh_molt(due)
	# not while buying something else first is the faster way
	if elsewhere > 0.5 * pool.offer(due, 1).price and seen.wait > 0.0 and seen.other_back > seen.wait:
		pool.nudged = 1
		nudge_for = 14.0


func wanted() -> String:
	if world.greets() or world.clutch.here() and world.back < 40.0:
		# somebody has just come back: first what came in, and one question
		return ""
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
	if world.company.chase.words():
		return world.company.chase.words()
	if world.where and world.visits.words():
		return world.visits.words()
	if world.fx.banners.busy() or world.titled:
		# the large words come first, and nothing is said twice
		return ""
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
	if world.where < 2 and hollow_for[world.where] > 0.0 and pool.tides == 0 and world.company.hollow.calls():
		return HOLLOW[world.where]
	if pool.rung < 2 and world.company.waits():
		return ["A Frill is full: let go near it, and it gives back what it ate", "A bell is full: let go near it, and it rings", ""][world.where]
	if pool.buoy >= Balance.BUOY_MOST and pool.tides < 5:
		return "The buoy is full: touch it"
	if nudge_for > 0.0 and due >= 0:
		return "The %s are bursting out of their skins: save %s light, and they can molt" % [Beam.names(due), Format.number(pool.offer(due, 1).price)]
	if pool.molts.max() == 0 and pool.tides == 0:
		for kind in 6:
			if pool.molt_due(kind):
				if pool.ripe(kind) >= 1.0:
					return "Your %s are bursting out of their skins: let them molt, on the shelf below" % Beam.names(kind)
				return "The skins of your %s grow tight: gather light, and all of them can molt" % Beam.names(kind)
	return ""


func _process(delta: float) -> void:
	time += delta
	nudge_for -= delta
	watch_molts(delta)
	fresh_for -= delta
	if words.begins_with("The moon pulls"):
		moon_for -= delta
	if world.where < 2 and words == HOLLOW[world.where]:
		hollow_for[world.where] -= delta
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
	# between the light on the left and the buttons on the right, in smaller letters when it is tight
	var from := maxf(status.position.x + status.reach, 200.0) + 44.0
	var to := size.x - 100.0 - room
	var big := 22
	var wide := Style.bold().get_string_size(words, HORIZONTAL_ALIGNMENT_LEFT, -1, big).x
	while wide > to - from and big > 15:
		big -= 1
		wide = Style.bold().get_string_size(words, HORIZONTAL_ALIGNMENT_LEFT, -1, big).x
	var at := Vector2(clampf(size.x * 0.5, from + wide * 0.5, maxf(to - wide * 0.5, from + wide * 0.5)), 58.0)
	draw_style_box(Style.box(Color(0.02, 0.06, 0.08, 0.62 * shown), Color(Style.IVORY, 0.20 * shown), 22), Rect2(at.x - wide * 0.5 - 24, at.y - 30, wide + 48, 44))
	Style.text(self, Style.bold(), at, words, big, Color(Style.IVORY, shown), HORIZONTAL_ALIGNMENT_CENTER, false)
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
