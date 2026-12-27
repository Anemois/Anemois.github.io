class_name Chase
extends Habit
## The hunt (rules/company/hunt.gd): it is heard, and light shivers at the rim where it will come from. Then a Jelly bolts through the
## water in view, the Ribbons right behind it, and lightning stays on its trail. A lantern that is held leads it.

enum Act {REST, CALL, RUN, GLOW}

const CALLS := 4.0
const RUNS := 7.0
const GLOWS := 7.0
## so many seconds before the Jelly is gone it is time to let go, and before the trail is gone it flickers
const SOON := 1.3
const LAST := 3.0
## how fast it swims by itself and to a lantern
const ALONE := 250.0
const LED := 560.0
## the space between two motes on the trail, by itself and led: going round and round in one spot leaves nothing
const SPARSE := 175.0
const DENSE := 104.0
const ROUND := 112.0
const HUNTERS := 3
const HUE := Color("7df0d0")


class Bubble:
	var at := Vector2.ZERO
	var wide := 4.0
	var age := 0.0
	var own := 0.0


var act := Act.REST
var time := 0.0
## the seconds until the next one may begin
var wait := 5.0
var free := true
var prey: Creatures.Creature
var hunters: Array[Creatures.Creature] = []
## where it comes in, and the way it takes by itself
var gate := Vector2.ZERO
var side := 1.0
var speed := Vector2.ZERO
## where it was, a point for every frame: [at, when]
var path: Array[Array] = []
var laid: Array[Vector2] = []
var dropped := 0
var caught := 0
var led := 0.0
var bubbles: Array[Bubble] = []
var next := 0.0
var size := Vector2(1280, 720)


func _init() -> void:
	material = Textures.additive()


func busy() -> bool:
	return act != Act.REST


func clear() -> void:
	if act == Act.CALL and not pool.low:
		# it had not come yet
		pool.hunts = mini(Hunt.WAITING, pool.hunts + 1)
	elif act != Act.REST and not pool.low:
		Hunt.missed(pool, dropped - caught)
	act = Act.REST
	wait = 5.0
	prey = null
	hunters.clear()
	path.clear()
	bubbles.clear()


func advance(delta: float, _holds: bool, _share: float) -> void:
	# a light on the trail keeps it alive, so nobody loses it by holding on
	show.motes.kept = act == Act.GLOW and show.hand.holding and show.motes.on_trail(show.hand.at, pool.reach())
	if not show.motes.kept or prey:
		time += delta
	match act:
		Act.REST:
			wait -= delta
			if wait <= 0.0 and free and pool.hunts > 0 and Hunt.on(pool) and pool.stir < 0 and pool.visit < 0 and not creatures.asleep:
				call_out()
		Act.CALL:
			tremble(delta)
			if time > CALLS:
				start()
		Act.RUN:
			run(delta)
		Act.GLOW:
			leave(delta)
			if charged() == 0 and prey == null:
				end()
	rise(delta)
	visible = act != Act.REST or not bubbles.is_empty()
	if visible:
		queue_redraw()


## The motes that still lie on the trail.
func charged() -> int:
	return show.motes.ties.count(Motes.CHARGED)


# --- its four parts

func call_out() -> void:
	act = Act.CALL
	time = 0.0
	Hunt.begin(pool)
	side = 1.0 if randf() < 0.5 else -1.0
	var area := creatures.area
	gate = Vector2(-70.0 if side > 0.0 else size.x + 70.0, area.position.y + area.size.y * randf_range(0.25, 0.70))
	sounds.hunt()


## Something comes: the water at that rim shivers, and whoever swims there makes room.
func tremble(delta: float) -> void:
	next -= delta
	if next > 0.0:
		return
	next = 0.16
	var at := gate + Vector2(side * randf_range(75.0, 210.0), randf_range(-90.0, 90.0))
	bubble(at)
	if randf() < 0.4 * time / CALLS + 0.1:
		show.water.ripple(at, 0.35 + 0.2 * time / CALLS)
		sounds.crackle(randi() % 5)
	creatures.startle(gate + Vector2(side * 120.0, 0.0), 0.10)


func start() -> void:
	act = Act.RUN
	time = 0.0
	laid.clear()
	led = 0.0
	dropped = 0
	caught = 0
	path.clear()
	creatures.dress(pool, Company.JELLY)
	creatures.dress(pool, Company.RIBBON)
	prey = guest(Company.JELLY, gate)
	prey.plump = 1.7
	prey.tempo = 4.6
	speed = Vector2(side * ALONE, 0.0)
	hunters.clear()
	for n in HUNTERS:
		hunters.append(guest(Company.RIBBON, gate - Vector2(side * (120.0 + 70.0 * n), 0.0)))
	show.water.ripple(gate + Vector2(side * 90.0, 0.0), 1.6)
	sounds.flight()


func guest(kind: int, at: Vector2) -> Creatures.Creature:
	var one := creatures.hatch(kind, at)
	one.guest = true
	one.driven = true
	one.born = 1.0
	one.flash = 0.0
	one.heading = 0.0 if side > 0.0 else PI
	if kind == Company.RIBBON:
		one.chain = Eel.start(at, one.heading)
	return one


func run(delta: float) -> void:
	if not creatures.all.has(prey):
		end()
		return
	var area := creatures.area
	var hand := show.hand
	var holding := hand.holding and not hand.waits
	var wish := Vector2(side * ALONE, 150.0 * sin(time * 1.5 + gate.y))
	if holding:
		# to the light, as fast as it can, and then round it
		var to := hand.at + Vector2.from_angle(time * 2.8 * side) * ROUND - prey.at
		wish = to.normalized() * minf(LED, to.length() * 4.0 + 90.0)
		led += delta
	elif prey.at.y < area.position.y + 70.0 or prey.at.y > area.end.y - 40.0:
		wish.y = 170.0 * signf(area.get_center().y - prey.at.y)
	speed = speed.lerp(wish, 1.0 - exp(-(4.5 if holding else 2.4) * delta))
	step(delta)
	prey.flash = 0.22 + 0.18 * sin(time * 20.0)
	var inside := area.grow(10.0).has_point(prey.at)
	var space := DENSE if holding else SPARSE
	if inside and laid.slice(-6).all(func(at: Vector2) -> bool: return at.distance_to(prey.at) > space) and dropped < (Hunt.LED if led > 0.4 else Hunt.ALONE):
		laid.append(prey.at)
		dropped += 1
		# all of them go out together at the end
		show.motes.charge = Hunt.motes(pool)
		show.motes.rouse(prey.at, RUNS - time + GLOWS, Vector2.ZERO, Motes.CHARGED, dropped)
		sounds.crackle(dropped)
		fx.burst(prey.at, 3, HUE, 90.0, 9.0)
	next -= delta
	if next <= 0.0:
		next = 0.05
		bubble(prey.at)
	var out := prey.at.x > size.x + 90.0 or prey.at.x < -90.0
	if time > RUNS or out:
		act = Act.GLOW
		time = 0.0


## Everybody moves: the Jelly as it wants, each hunter where it was a moment ago.
func step(delta: float) -> void:
	prey.at += speed * delta
	prey.heading = rotate_toward(prey.heading, speed.angle(), 6.0 * delta)
	path.append([prey.at, creatures.clock])
	if path.size() > 240:
		path.pop_front()
	for n in hunters.size():
		var one := hunters[n]
		var late := creatures.clock - 0.40 - 0.24 * n
		var goal := gate
		for i in range(path.size() - 1, -1, -1):
			if path[i][1] <= late:
				goal = path[i][0]
				break
		var to := goal - one.at
		goal += to.normalized().orthogonal() * sin(creatures.clock * 9.0 + n * 2.0) * 16.0
		one.at = one.at.move_toward(goal, 760.0 * delta)
		one.flash = 0.8


## It breaks away and is gone, and for a few seconds the trail still lies there.
func leave(delta: float) -> void:
	if prey == null or not creatures.all.has(prey):
		return
	var way := signf(prey.at.x - size.x * 0.5) if absf(prey.at.x - size.x * 0.5) > 60.0 else side
	speed = speed.lerp(Vector2(way * 720.0, -120.0), 1.0 - exp(-3.0 * delta))
	step(delta)
	if prey.at.x < -160.0 or prey.at.x > size.x + 160.0 or time > 4.0:
		creatures.all.erase(prey)
		prey = null
		for one in hunters:
			one.driven = false
			one.leaving = true
		hunters.clear()


## A catch took this many of the trail.
func take(many: int) -> void:
	if many == 0:
		return
	caught += many
	pool.hunted += 1
	sounds.flight()
	show.water.ripple(show.hand.at, 1.2)


func end() -> void:
	var left := dropped - caught
	if left > 0:
		var worth := Hunt.missed(pool, left)
		fx.note(path[-1][0].clamp(creatures.area.position + Vector2(120, 60), creatures.area.end - Vector2(120, 60)) if path else creatures.area.get_center(), "+" + Format.number(worth), HUE.lerp(Color.WHITE, 0.3), 20, 2.0)
	if prey and creatures.all.has(prey):
		creatures.all.erase(prey)
	for one in hunters:
		one.driven = false
		one.leaving = true
	hunters.clear()
	prey = null
	path.clear()
	act = Act.REST
	wait = 9.0


# --- bubbles

func rise(delta: float) -> void:
	for i in range(bubbles.size() - 1, -1, -1):
		var one := bubbles[i]
		one.age += delta * 0.6
		one.at += Vector2(sin(one.age * 9.0 + one.own) * 22.0, -46.0 - one.wide * 5.0) * delta
		if one.age >= 1.0:
			bubbles.remove_at(i)


func bubble(at: Vector2) -> void:
	if bubbles.size() >= 80:
		return
	var one := Bubble.new()
	one.at = at + Vector2.from_angle(randf() * TAU) * randf_range(4.0, 26.0)
	one.wide = randf_range(2.5, 9.0)
	one.own = randf() * TAU
	one.age = randf_range(0.0, 0.3)
	bubbles.append(one)


## One line for those who haven't caught one yet.
func words() -> String:
	if pool.hunted >= 2 or act == Act.REST or show.hand.waits:
		return ""
	if act == Act.CALL:
		return "A hunt is coming: hold your light on the water"
	if act == Act.RUN and time < RUNS - SOON and dropped < Hunt.LED:
		return "Lead it far through the water: the longer the trail, the better" if show.hand.holding else "Hold: the Jelly flees to your light"
	if show.hand.holding:
		return "Now let go on its trail: all of it is yours" if show.motes.on_trail(show.hand.at, pool.reach()) else "Its trail is fading: move onto it, and let go"
	return "Its trail is fading: hold on it, and let go"


func _draw() -> void:
	if act == Act.CALL:
		var t := time / CALLS
		var at := Vector2(clampf(gate.x, 0.0, size.x), gate.y)
		for n in 3:
			var beat := 0.6 + 0.4 * sin(time * (5.0 + 6.0 * t) + n)
			spot(at, (170.0 + 110.0 * n) * (0.6 + 0.6 * t), Color(HUE, 0.30 * t * beat))
		for n in 4:
			if posmod(hash(int(time * 9.0) + n * 31), 100) < 18 + 40 * t:
				var y := at.y + 60.0 * (n - 1.5)
				Motes.bolt(self, Vector2(at.x, y), Vector2(at.x + side * (90.0 + 130.0 * t), y + 40.0 * sin(time * 7.0 + n)), Color(HUE.lerp(Color.WHITE, 0.4), 0.8), int(time * 13.0) + n, 2.6)
	if prey and act != Act.CALL:
		spot(prey.at, 200.0 + 20.0 * sin(time * 14.0), Color(0.62, 0.52, 1.0, 0.24))
		for n in hunters.size():
			spot(hunters[n].at, 80.0, Color(HUE, 0.22))
			if posmod(hash(int(creatures.clock * 11.0) + n * 7), 100) < 30 and hunters[n].at.distance_to(prey.at) > 90.0:
				Motes.bolt(self, hunters[n].at, prey.at, Color(HUE.lerp(Color.WHITE, 0.45), 0.75), int(creatures.clock * 13.0) + n, 2.4)
	paint_trail()
	for one in bubbles:
		var strength := sin(PI * one.age) * 0.85
		draw_circle(one.at, one.wide, Color(0.75, 0.92, 1.0, 0.16 * strength), true, -1.0, true)
		draw_arc(one.at, one.wide, 0.0, TAU, 14, Color(0.85, 0.97, 1.0, strength), 1.4, true)


## Lightning from one mote of the trail to the next, up to the Jelly itself.
func paint_trail() -> void:
	var motes := show.motes
	var line := {}
	var left := 1.0
	var rest := INF
	for i in motes.places.size():
		if motes.ties[i] == Motes.CHARGED:
			line[motes.ranks[i]] = motes.places[i]
			rest = minf(rest, motes.stays[i])
	var ranks := line.keys()
	ranks.sort()
	if act == Act.GLOW:
		# it burns down for all to see, and at the end it flickers
		left = clampf(0.25 + 0.75 * rest / GLOWS, 0.0, 1.0)
		if rest < LAST:
			left *= 0.55 + 0.45 * signf(sin(creatures.clock * (9.0 + 5.0 * (LAST - rest))))
	var tick := int(creatures.clock * 10.0)
	var ring := show.hand.holding and ranks and motes.on_trail(show.hand.at, pool.reach())
	for i in ranks.size():
		var at: Vector2 = line[ranks[i]]
		spot(at, 34.0 + (12.0 if ring else 0.0), Color(HUE, 0.75 * left))
		if i:
			draw_line(line[ranks[i - 1]], at, Color(HUE, (0.30 if not ring else 0.6) * left), 5.0, true)
			Motes.bolt(self, line[ranks[i - 1]], at, Color(HUE.lerp(Color.WHITE, 0.5), 0.8 * left), tick + i * 3, 2.2 if not ring else 3.4)
	if ranks and prey and act == Act.RUN:
		draw_line(line[ranks[-1]], prey.at, Color(HUE, 0.35), 4.0, true)
