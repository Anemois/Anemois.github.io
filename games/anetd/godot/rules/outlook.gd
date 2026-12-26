class_name Outlook
extends RefCounted
## What a tower gets to do in this wave's wind and in the next one: how long balloons stay in its reach,
## and what a move is worth against the kinds that come then. The bot and the screen ask the same functions here.

## A tower that has balloons in reach for less than this part of its range (in calm air) hardly touches them.
const HARDLY := 1.0

## This wave, then the next.
var winds: Array[Vector2] = [Vector2.ZERO, Vector2.ZERO]
var routes: Array[Route] = [Route.new(), Route.new()]
## Whether the pennant Headwind flies, see Route.
var headwind := false
## Waves before this one come quicker, see Ascent.
var summit := 0
var wave_now := 0
## What pennants and courses make of a tower, in this wave and in the next.
var standings: Array[Standing] = [Standing.new(), Standing.new()]
## What part of this wave and of the next each kind is, see Waves.mix.
var mixes: Array[Dictionary] = [{}, {}]

## The river is judged at every third of its points.
const STRIDE := 3
## Plates that are still shut let this much through.
const SHUT := 0.2
## What hits that knock on into others are worth in a crowd.
const KNOCKS := 0.7
## How well a tower opens the plates of all that pass it: quick ones hit everything on the short way through the rapids.
const OPENS := {"needler": 0.9, "lantern": 0.85, "mortar": 0.7, "bellows": 0.0}
const BREAKS := 0.7
## Bellows hurt nothing: they make all that comes after them do more, the colder the more and the further.
const HARM := {"needler": 1.0, "lantern": 1.0, "mortar": 1.0, "bellows": 0.1}
## A move is worth showing when all towers together do this much more after it.
const WORTH := 1.12


func _init() -> void:
	for i in 2:
		standings[i].route = routes[i]


func turn_to(now: Vector2, next: Vector2, wave := 0) -> void:
	winds = [now, next]
	wave_now = wave
	if wave > 0:
		mixes = [Waves.mix(wave), Waves.mix(wave + 1)]
	for i in 2:
		routes[i].headwind = headwind
		routes[i].build(winds[i])
		standings[i].wind = winds[i]
		standings[i].route = routes[i]


## Which wave: 0 this one, 1 the next.
func air(which: int, stats: Dictionary, spot: Vector2) -> float:
	return routes[which].air_in(spot + winds[which] * float(stats.drift), stats.range)


## The seconds a plain balloon spends in reach.
func seconds(which: int, stats: Dictionary, spot: Vector2, wave: int) -> float:
	return air(which, stats, spot) / (Tuning.LAYER_SPEED[1] * Ascent.hurry(wave + which, summit))


## A Beacon works through others, and a far lance sees the whole sky: they never miss.
func misses(which: int, stats: Dictionary, spot: Vector2) -> bool:
	return stats.get("aura", 0.0) <= 0.0 and not stats.get("far", false) and air(which, stats, spot) < HARDLY * float(stats.range)


## The same for one river.
static func touches(route: Route, stats: Dictionary, spot: Vector2) -> bool:
	return stats.get("aura", 0.0) > 0.0 or stats.get("far", false) \
		or route.air_in(spot + route.wind * float(stats.drift), stats.range) >= HARDLY * float(stats.range)


## The towers that hardly touch this wave (where they stand) or the next (where they will stand).
func missing(which: int, towers: Array[Tower]) -> Array[Tower]:
	return towers.filter(func(tower: Tower) -> bool:
		return misses(which, tower.stats, _place(which, tower)) and not (tower.kind == "lantern" and _has_arc(which, tower, towers)))


func _place(which: int, tower: Tower) -> Vector2:
	return tower.plan if which == 1 or tower.sail < 1.0 else tower.pos


## An arc across the route works even when the lantern itself is out of reach.
func _has_arc(which: int, tower: Tower, towers: Array[Tower]) -> bool:
	var spot := _place(which, tower)
	return towers.any(func(other: Tower) -> bool:
		return other != tower and other.kind == "lantern" \
			and spot.distance_to(_place(which, other)) <= maxf(tower.stats.fence, other.stats.fence) \
			and not Bonds.cuts(routes[which], spot, _place(which, other)).is_empty())


# ---------------------------------------------------------------- what a place meets

## How a tower at this spot meets one kind in that wave: {seconds, good, words}. good: 1 at its weak place, -1 where hits
## do little, 0 neither. crew: what the other towers do, see _crew, for armour that is off by then.
func meets(which: int, kind: String, tower: String, stats: Dictionary, spot: Vector2, crew := {}) -> Dictionary:
	var route := routes[which]
	var ride: int = Route.RIDES.get(kind, Route.DRIFTS)
	var speeds := route.rides[ride]
	var weak := Mood.stretch(route, kind)
	var center := spot + winds[which] * float(stats.drift)
	var pace: float = Tuning.LAYER_SPEED[1] * float(Tuning.KINDS[kind].speed) * Ascent.hurry(wave_now + which, summit)
	var all := 0.0
	var there := 0.0
	var whole := 0.0
	var middle := -1
	for i in route.points.size():
		var time := Route.GAP / speeds[i] / pace
		var in_weak := weak.y > 0.0 and Route.inside(weak, i * Route.GAP)
		whole += time if in_weak else 0.0
		if route.points[i].x < 6.0 or not stats.get("far", false) and route.points[i].distance_to(center) > float(stats.range):
			continue
		all += time
		there += time if in_weak else 0.0
		if middle < 0 or not in_weak:
			middle = i
	if all < 0.05:
		return {"seconds": 0.0, "good": -1, "words": "out of reach"}
	if route.is_calm() and kind != "plated":
		return {"seconds": all, "good": 0, "words": "%.1f s in reach" % all}
	var harms: bool = tower != "bellows"
	if kind == "plated":
		if stats.get("breaks", false):
			return {"seconds": all, "good": 1, "words": "breaks the armour, %.1f s" % all}
		if not crew.is_empty() and crew.shut[mini(middle / STRIDE, crew.shut.size() - 1)] < Mood.OFF:
			return {"seconds": all, "good": 1, "words": "armour off by then, %.1f s" % all}
		if not harms:
			return {"seconds": all, "good": -1, "words": "armour shut, it only pushes"}
	elif stats.get("chill", 0.0) > 0.0 or stats.get("whirl", 0.0) > 0.0:
		return {"seconds": all, "good": 1, "words": "holds them itself, %.1f s" % all}
	var part := there / maxf(whole, 0.01)
	var words: Array = Mood.WORDS[kind]
	if part >= Mood.GOOD:
		return {"seconds": there, "good": 1, "words": "%s, %.1f s" % [words[0], there]}
	if part >= Mood.EDGE:
		return {"seconds": there, "good": 0, "words": "%s, but only %.1f s" % [words[0], there]}
	return {"seconds": all, "good": -1, "words": words[1] if harms else "it only pushes them back"}


# ---------------------------------------------------------------- what a move is worth

## What all towers together do to the wave, tower by tower and place by place: made once, then asked about many moves.
## Leaves out the mover. At each point: here, the strength in reach; shut, the part of the plates that is not open yet;
## held, how much more everything does there because of Bellows.
func _crew(which: int, towers: Array[Tower], mover: Tower) -> Dictionary:
	var count := routes[which].points.size() / STRIDE + 1
	var here := PackedFloat32Array()
	here.resize(count)
	var shut := PackedFloat32Array()
	shut.resize(count)
	shut.fill(1.0)
	var held := PackedFloat32Array()
	held.resize(count)
	var rest := PackedVector2Array()
	var worths := PackedFloat32Array()
	var still := 0
	for tower in towers:
		if tower != mover:
			still = maxi(still, tower.still)
			var worth := value(tower) * _power(which, tower, _place(which, tower), _others(which, towers, tower, mover))
			rest.append(_place(which, tower))
			worths.append(value(tower))
			_add(which, tower.kind, tower.stats, _place(which, tower), worth, here, shut, held)
	return {"here": here, "shut": shut, "held": held, "rest": rest, "worths": worths, "still": still}


func _others(which: int, towers: Array[Tower], but: Tower, mover: Tower) -> PackedVector2Array:
	var spots := PackedVector2Array()
	if not standings[which].pennants.is_empty():
		for tower in towers:
			if tower != but and tower != mover:
				spots.append(_place(which, tower))
	return spots


## How much more a tower does by the rules of that wave, standing at a spot (1: as usual).
func _power(which: int, tower: Tower, spot: Vector2, others: PackedVector2Array) -> float:
	var rules := standings[which]
	if rules.is_plain():
		return 1.0
	var stays := spot == tower.pos and tower.sail >= 1.0
	var from := tower.sail_from if tower.sail < 1.0 else tower.pos
	var far := tower.fresh == wave_now + which if stays else from.distance_to(spot) >= Pennants.FRESH_FAR
	var might := rules.might(tower.kind, spot, others, tower.still + which if stays else 0, far)
	return might * (1.0 + tower.haste + rules.haste(tower.stats, spot, others)) / (1.0 + tower.haste)


## What a newcomer at this spot does to its neighbours, as if it were strength of its own.
func _company(which: int, crew: Dictionary, spot: Vector2) -> float:
	var rules := standings[which]
	if not rules.flies("lone") and not rules.flies("close"):
		return 0.0
	var rest: PackedVector2Array = crew.rest
	var worths: PackedFloat32Array = crew.worths
	var sum := 0.0
	for i in rest.size():
		var far := rest[i].distance_to(spot)
		if rules.flies("lone") and far <= Pennants.LONE_FAR and rules.company(rest[i], rest, Pennants.LONE_FAR) == 1:
			sum -= worths[i] * (Pennants.LONE_HASTE + Pennants.LONE_SLOW)
		if rules.flies("close") and far <= Pennants.CLOSE_FAR:
			var many := rules.company(rest[i], rest, Pennants.CLOSE_FAR) - 1
			sum += worths[i] * (Pennants.CLOSE_MORE if many >= Pennants.CLOSE_LEAST else 0.0 if many + 1 < Pennants.CLOSE_LEAST
				else Pennants.CLOSE_LESS + Pennants.CLOSE_MORE * Pennants.CLOSE_LEAST)
	return sum


## Adds one tower to a crew.
func _add(which: int, kind: String, stats: Dictionary, spot: Vector2, worth: float, here: PackedFloat32Array, shut: PackedFloat32Array, held: PackedFloat32Array) -> void:
	if stats.get("aura", 0.0) > 0.0:
		return
	var route := routes[which]
	var center := spot + winds[which] * float(stats.drift)
	var far: bool = stats.get("far", false)
	var most: float = stats.range * stats.range
	var harm: float = worth * HARM[kind] * (0.3 if far else 1.0)
	var opens: float = BREAKS if stats.get("breaks", false) else 0.0
	var first := -1
	var last := -1
	var points := route.points
	var rules := standings[which]
	var uneven := rules.flies("last") or rules.flies("tail") or rules.flies("headwind")
	for k in here.size():
		var i := mini(k * STRIDE, points.size() - 1)
		if points[i].x < 6.0 or not far and points[i].distance_squared_to(center) > most:
			continue
		here[k] += harm * rules.along(kind, spot, points[i], i * Route.GAP) if uneven else harm
		last = k
		if kind == "bellows" and first < 0:
			first = k
		if first < 0:
			if opens > 0.0:
				first = k
			elif Route.inside(route.rapids, i * Route.GAP) and OPENS[kind] > 0.0:
				# it has to see a good part of the rapids, not only their edge
				var middle := route.at((route.rapids.x + route.rapids.y) / 2.0)
				opens = OPENS[kind] * clampf(1.6 - 1.1 * middle.distance_to(center) / float(stats.range), 0.0, 1.0)
				first = k
	if kind == "bellows":
		if first >= 0:
			var more := help(stats)
			for k in range(first, mini(last + int(more.y / (STRIDE * Route.GAP)), held.size())):
				held[k] = maxf(held[k], more.x)
	elif first >= 0:
		for k in range(first, shut.size()):
			shut[k] *= 1.0 - opens


## How much more others do to what these Bellows have blown at, and how far down the river from there.
static func help(stats: Dictionary) -> Vector2:
	if stats.get("catching", false):
		return Vector2(1.0, 460.0)
	if stats.get("chill", 0.0) > 0.0 or stats.get("whirl", 0.0) > 0.0:
		return Vector2(0.5, 200.0)
	return Vector2(0.2, 60.0)


## The gold in a tower: what it can do, without the place.
static func value(tower: Tower) -> float:
	return maxf(tower.spent, Tuning.TOWERS[tower.kind].cost)


## How hard a crew hits the kinds of this wave. The kind it is worst against counts most: that is the one that gets through.
func _strength(which: int, crew: Dictionary) -> float:
	var mix := mixes[which]
	if mix.is_empty():
		mix = {"plain": 1.0}
	var route := routes[which]
	var here: PackedFloat32Array = crew.here
	var shut: PackedFloat32Array = crew.shut
	var held: PackedFloat32Array = crew.held
	var pains := 0.0
	for kind: String in mix:
		var ride := route.rides[Route.RIDES.get(kind, Route.DRIFTS)]
		var weak := Mood.stretch(route, kind)
		var plated := kind == "plated"
		var free: float = 1.0 if plated or route.is_calm() else Mood.GLANCE[kind]
		var full: float = Mood.SHAKEN if plated else Mood.FULL[kind] * (1.0 + KNOCKS if kind == "plain" else 1.0)
		var sum := 1.0
		for k in here.size():
			if here[k] > 0.0:
				# shut plates keep out the cold, and most of everything else
				var open := 1.0 - shut[k] if plated else 1.0
				# cold and whirls catch them anywhere, a plain puff doesn't
				var grip := full if Route.inside(weak, k * STRIDE * Route.GAP) else lerpf(free, maxf(free, Mood.HELD), clampf((held[k] - 0.2) * 3.0, 0.0, 0.9))
				sum += here[k] * grip * (1.0 + held[k] * open) * (SHUT + (1.0 - SHUT) * open) / ride[mini(k * STRIDE, ride.size() - 1)]
		pains += mix[kind] * float(Tuning.KINDS[kind].speed) / sum
	return 1.0 / pains


## How much better all towers together do against what comes, with this one here instead of
## where it will stand: 1 the same, 2 twice as good.
func gain(which: int, towers: Array[Tower], mover: Tower, spot: Vector2) -> float:
	var crew := _crew(which, towers, mover)
	return _with(which, crew, mover, spot) / _with(which, crew, mover, _place(which, mover))


func _with(which: int, crew: Dictionary, mover: Tower, spot: Vector2) -> float:
	var here: PackedFloat32Array = crew.here.duplicate()
	var shut: PackedFloat32Array = crew.shut.duplicate()
	var held: PackedFloat32Array = crew.held.duplicate()
	var worth := value(mover) * _power(which, mover, spot, crew.rest) + _company(which, crew, spot)
	_add(which, mover.kind, mover.stats, spot, worth, here, shut, held)
	return _strength(which, {"here": here, "shut": shut, "held": held}) * _loosened(which, crew, mover, spot)


## Old anchors: what all lose when this one sails.
func _loosened(which: int, crew: Dictionary, mover: Tower, spot: Vector2) -> float:
	if not standings[which].flies("old") or spot == mover.pos:
		return 1.0
	return (1.0 - Pennants.OLD_LESS) / (1.0 - Pennants.OLD_LESS + Pennants.OLD_MORE * mini(crew.still + which, Pennants.OLD_MOST))


## The best place for a tower against what comes: [gain, spot]. free: whether it may stand somewhere.
## far: only places that are at least so far away, even when they are no better.
func best_place(which: int, towers: Array[Tower], mover: Tower, free: Callable, far := 0.0) -> Array:
	var crew := _crew(which, towers, mover)
	var before := _with(which, crew, mover, _place(which, mover))
	var best := [1.0 if far == 0.0 else 0.0, mover.plan]
	for spot in _places(which, mover):
		if (far == 0.0 or spot.distance_to(mover.pos) >= far) and free.call(spot, mover):
			var after := _with(which, crew, mover, spot) / before
			if after > best[0]:
				best = [after, spot]
	return best


## Places worth trying: around the lull and the rapids, and all over the field.
func _places(which: int, mover: Tower) -> PackedVector2Array:
	var route := routes[which]
	var spots := PackedVector2Array()
	var lean := winds[which] * float(mover.stats.drift)
	for stretch: Vector2 in [route.lull, route.rapids]:
		if stretch.y > 0.0:
			for d: float in [0.25, 0.5, 0.75]:
				for side: float in [-70.0, 0.0, 70.0]:
					spots.append((route.at(lerpf(stretch.x, stretch.y, d), side) - lean).round())
	var area := Tuning.BUILD_AREA
	for x in range(int(area.position.x) + 30, int(area.end.x), 84):
		for y in range(int(area.position.y) + 30, int(area.end.y), 84):
			spots.append(Vector2(x, y))
	return spots


## The straight line from this spot that has the most balloons on it: much of the route, and where the air is slow.
## Gives its direction, how much of the trip it meets, and how often it crosses the route.
func sight(which: int, stats: Dictionary, spot: Vector2) -> Array:
	var points := routes[which].points
	var center := spot + winds[which] * float(stats.drift)
	var best := [Vector2.RIGHT, 0.0, 0]
	for i in range(0, points.size(), 3):
		if points[i].x < 6.0 or points[i].distance_to(center) > (9999.0 if stats.get("far", false) else stats.range):
			continue
		var way := (points[i] - spot).normalized()
		var met := 0.0
		var times := 0
		var on := false
		for k in range(0, points.size(), 2):
			var to := points[k] - spot
			var was := on
			on = absf(to.cross(way)) < Arms.LINE and to.dot(way) > 0.0 and points[k].x > 6.0
			if on:
				times += int(not was)
				# what a harpoon would pull back counts double
				var back: bool = stats.get("drag", 0.0) > 0.0 and k > 0 and (points[k] - points[k - 1]).dot(way) > 0.8
				met += Route.GAP * (4.0 if back else 2.0) / routes[which].flow[k]
		if met > best[1]:
			best = [way, met, times]
	return best
