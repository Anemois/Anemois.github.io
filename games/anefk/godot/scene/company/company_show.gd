class_name CompanyShow
extends Node2D
## What living together looks like. Every frame it tells the creatures in view what the rules (rules/company.gd) want of them:
## under a bell, after the crumbs, on the hunt, or pressed to the rim.

var pool: Pool
var creatures: Creatures
var water: Water
var fx: Fx
var sounds: Sounds
## below the bodies: crumbs and fear
var under := Node2D.new()
var roof := Roof.new()
var trail := Crumbs.new()
var chase := Chase.new()
var fear := Fear.new()
## as in Company.Bond
var habits: Array[Habit] = [roof, trail, chase]
var hollow := Hollow.new()
## which bonds held a moment ago
var held: Array[bool] = []


func connect_up() -> void:
	hollow.pool = pool
	for one: Habit in [roof, trail, chase, fear]:
		one.show = self
		one.pool = pool
		one.creatures = creatures
		one.fx = fx
		one.sounds = sounds
	under.add_child(fear)
	under.add_child(trail)
	add_child(roof)
	add_child(chase)
	creatures.startled.connect(roof.shake)


func fit(size: Vector2) -> void:
	hollow.size = size


func go_to(where: int) -> void:
	hollow.where = where
	hollow.look = 0.0
	hollow.shown = float(Company.hollow(pool, where))
	for one: Habit in [roof, trail, chase, fear]:
		one.clear()


func advance(delta: float, dry: bool, busy: bool) -> void:
	hollow.advance(delta)
	visible = not dry
	under.visible = not dry
	if dry:
		return
	if creatures.follow(pool):
		water.ripple(creatures.hole, 1.0)
	for one in creatures.all:
		if not one.out and one.arrive <= 0.0:
			one.goal = Vector2.INF
			one.haste = 1.0
			one.dim_goal = 0.0
			one.fear = 0.0
	for bond in habits.size():
		var holds := Company.meets(pool, bond as Company.Bond) == creatures.where
		habits[bond].advance(delta, holds, Company.share(pool, bond as Company.Bond) if holds else 0.0)
	fear.advance(delta, false, 0.0)
	if not busy:
		watch()


## The moment two species have found each other is said once in large words.
func watch() -> void:
	var first := held.is_empty()
	for bond in habits.size():
		var share := Company.share(pool, bond as Company.Bond)
		if first:
			held.append(share > 0.0)
		elif held[bond] != (share > 0.0):
			held[bond] = share > 0.0
			if held[bond]:
				formed(bond as Company.Bond, share)


func formed(bond: Company.Bond, share: float) -> void:
	var hue := Looks.HUES[Company.PAIRS[bond][0]]
	fx.sweep(hue)
	sounds.bond(bond)
	# each bond speaks for itself: two can form at the same moment
	fx.banners.say("company%d" % bond, CompanyWords.HABIT[bond], hue.lerp(Color.WHITE, 0.4), 38, 5.0, creatures.where,
		"%s: %s" % [CompanyWords.room(pool, bond, share), CompanyWords.worth(pool, bond, share)])
