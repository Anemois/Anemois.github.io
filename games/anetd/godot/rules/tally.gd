class_name Tally
extends RefCounted
## What one tower did in one wave, counted hit by hit in Battle.hurt, and what that says about its place, in the words
## that the drag used (Mood.WORDS). A knock and a chain of brittle pops belong to the tower whose hit set them off,
## smoke and fire to their Mortar, an arc to its two lanterns in turn. What burns on in a Beacon's light is nobody's.

## Hits that glanced off must be so many more than the others before a place is called a bad one.
const MOSTLY := 1.5
## Fewer say nothing.
const LEAST := 3
## Bellows that reached this part of a wave did their work.
const MANY := 0.33

## By kind of balloon: hits that did something, those of them in its weak place, hits that glanced off, layers popped.
var hits := {}
var weak := {}
var glances := {}
var pops := {}
## Plates it opened, the balloons that a Bellows has blown at, and those of them whose plates kept the cold out.
var opened := 0
var reached := {}
var shut := {}


func hit(kind: String, in_weak: bool) -> void:
	hits[kind] = int(hits.get(kind, 0)) + 1
	if in_weak:
		weak[kind] = int(weak.get(kind, 0)) + 1


func glance(kind: String) -> void:
	glances[kind] = int(glances.get(kind, 0)) + 1


func pop(kind: String) -> void:
	pops[kind] = int(pops.get(kind, 0)) + 1


func idle() -> bool:
	return hits.is_empty() and glances.is_empty()


static func sum(counts: Dictionary) -> int:
	var all := 0
	for kind: String in counts:
		all += counts[kind]
	return all


static func most(counts: Dictionary) -> String:
	var best := ""
	for kind: String in counts:
		if counts[kind] > counts.get(best, 0):
			best = kind
	return best


## The state of a kind in its weak place, or outside it, in one or two words.
static func state(kind: String, in_weak: bool) -> String:
	return Mood.WORDS[kind][0 if in_weak else 1].get_slice(",", 0) if Mood.WORDS.has(kind) else ""


# ---------------------------------------------------------------- what it says

## A wave is over: every tower is told what became of it (Tower.told).
static func report(battle: Battle, which: int) -> void:
	for tower in battle.towers:
		tower.told = verdict(battle, tower, which)


## Counting begins anew for that wave and all before it.
static func clear(battle: Battle, which: int) -> void:
	for tower in battle.towers:
		for old: int in tower.tallies.keys():
			if old <= which:
				tower.tallies.erase(old)


## {good, big, n, small, m, badge}: 1 for a good place, -1 for a wrong one, 0 for neither, then one line in big letters
## and one in small ones, with a # where their number goes, and the one number that says most.
static func verdict(battle: Battle, tower: Tower, which: int) -> Dictionary:
	var tally: Tally = tower.tallies.get(which)
	if tally == null:
		tally = Tally.new()
	if tower.stats.get("aura", 0.0) > 0.0:
		return _light(battle, tower, which, tally)
	if tower.kind == "bellows":
		return _breath(battle, tower, which, tally)
	var popped := sum(tally.pops)
	if tally.idle():
		var missed := _is_now(battle, which) and tower in battle.late(0)
		return _say(-1 if missed else 0, "out of reach" if missed else "hit nothing")
	# the place was chosen for those that lead the wave
	var leads := Waves.leads(which).filter(func(kind: String) -> bool: return tally.hits.has(kind) or tally.glances.has(kind))
	var glances := _only(tally.glances, leads)
	var hit := sum(_only(tally.hits, leads))
	var glanced := sum(glances)
	# in a good place many shots glance off too, while nobody is where it counts: the drag didn't promise otherwise
	if glanced >= LEAST and glanced > hit * MOSTLY and not _stands_well(battle, tower, which, most(glances)):
		var why := state(most(glances), false)
		return _say(-1, "# popped", popped, "# glanced off" + (", " + why if why else ""), glanced)
	var small := "# plates opened" if tally.opened > 0 else ""
	var main := most(_only(tally.hits, leads))
	if small == "" and tally.weak.get(main, 0) * 2 > hit:
		small = state(main, true)
	return _say(1 if popped + tally.opened >= LEAST else 0, "# popped", popped, small, tally.opened)


## The counts of these kinds, or all when there are none.
static func _only(counts: Dictionary, kinds: Array) -> Dictionary:
	if kinds.is_empty():
		return counts
	var some := {}
	for kind: String in kinds:
		some[kind] = counts.get(kind, 0)
	return some


static func _say(good: int, big: String, n := 0, small := "", m := 0) -> Dictionary:
	return {"good": good, "big": big, "n": n, "small": small, "m": m, "badge": n}


## The river still flows as it did in that wave: not so when the next one was called while it flew.
static func _is_now(battle: Battle, which: int) -> bool:
	return battle.wave == which and battle.behind.is_empty()


## Whether the drag would call this a good place for that kind.
static func _stands_well(battle: Battle, tower: Tower, which: int, kind: String) -> bool:
	if not _is_now(battle, which) or not Mood.WORDS.has(kind):
		return false
	return battle.outlook.meets(0, kind, tower.kind, tower.stats, tower.pos, battle.outlook._crew(0, battle.towers, tower)).good > 0


static func _breath(battle: Battle, tower: Tower, which: int, tally: Tally) -> Dictionary:
	var count := tally.reached.size()
	if count == 0:
		return _say(-1 if _is_now(battle, which) and tower in battle.late(0) else 0, "nothing came near")
	var does := "held" if tower.stats.whirl > 0.0 else "chilled" if tower.stats.chill > 0.0 else "pushed back"
	var kept_out := tally.shut.size() if tower.stats.chill > 0.0 else 0
	var good := 1 if count - kept_out >= MANY * Waves.make(which).size() else 0
	return _say(-1 if kept_out > (count - kept_out) * MOSTLY else good, "# " + does, count - kept_out,
		"# kept the cold out, armour shut" if kept_out > 0 else "", kept_out)


static func _light(battle: Battle, tower: Tower, which: int, tally: Tally) -> Dictionary:
	var helped := Bonds.lit(battle, tower.stats, tower.pos, false, tower)
	if helped.is_empty():
		return _say(-1, "nobody in its light")
	var popped := sum(tally.pops)
	for other in helped:
		if other.tallies.has(which):
			popped += sum(other.tallies[which].pops)
	var said := _say(1 if popped >= LEAST else 0, "helped 1 tower" if helped.size() == 1 else "helped # towers", helped.size(), "# popped in its light", popped)
	said.badge = popped
	return said


## The words of a verdict with its numbers, both lines. part: how far they have counted up.
static func lines(told: Dictionary, part := 1.0) -> PackedStringArray:
	var small: String = told.small if told.m != 1 else told.small.replace("plates", "plate")
	return [told.big.replace("#", str(roundi(told.n * part))), small.replace("#", str(roundi(told.m * part)))]


static func line(told: Dictionary) -> String:
	var both := lines(told)
	return both[0] if both[1] == "" else "%s, %s" % [both[0], both[1]]


# ---------------------------------------------------------------- after a loss

## What went wrong in the wave just lost, or {} when no tower stood wrong. Between report() and clear().
## tower: the one that wasted the most, by its gold, and part: how much of the harbour's worth that is. kind, all, glanced,
## opened: its hits on the kind that shrugged off most of them. idle: how many towers hit nothing, if it is one of them.
## failed: all that stood wrong. right, guns: how many of the towers that do harm hit this kind (worst: the one that got
## through most) in its weak place, and how many there are. helper: when only Bellows or Beacons stood wrong, the dearest.
static func blame(battle: Battle, which: int, worst := "plain") -> Dictionary:
	var found := {}
	var most_wasted := 0.0
	var idle := 0
	var worth := 0.0
	var failed: Array[Tower] = []
	var helper: Tower = null
	var right := 0
	var guns := 0
	for tower in battle.towers:
		worth += Outlook.value(tower)
		if tower.kind == "bellows" or tower.stats.get("aura", 0.0) > 0.0:
			if tower.told.good < 0:
				failed.append(tower)
				helper = tower if helper == null or Outlook.value(tower) > Outlook.value(helper) else helper
			continue
		var tally: Tally = tower.tallies.get(which, Tally.new())
		guns += 1
		right += int(tally.weak.get(worst, 0) > 0)
		if tower.told.good >= 0:
			continue
		failed.append(tower)
		var lost := sum(tally.glances)
		idle += int(tally.idle())
		var wasted := Outlook.value(tower) * (float(lost) / (lost + sum(tally.hits)) if lost > 0 else 1.0)
		if wasted > most_wasted:
			most_wasted = wasted
			var kind := most(tally.glances)
			found = {"tower": tower, "kind": kind, "glanced": tally.glances.get(kind, 0), "opened": tally.opened,
				"all": int(tally.glances.get(kind, 0)) + int(tally.hits.get(kind, 0)), "idle": int(tally.idle())}
	if found.is_empty():
		if helper == null:
			return {}
		found = {"tower": helper, "kind": "", "glanced": 0, "opened": 0, "all": 0, "idle": 0, "helper": true}
	if found.idle > 0:
		found.idle = idle
	found.merge({"part": Outlook.value(found.tower) / worth, "failed": failed, "right": right, "guns": guns})
	return found
