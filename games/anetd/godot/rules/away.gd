class_name Away
extends RefCounted
## What the harbour earns while nobody looks: a gift with falling returns, never as much as playing.
## It is counted in "waves' worth" of what the player really earned lately (battle.income).

## Shorter than this is no absence at all, and longer than MOST adds nothing. Seconds.
const LEAST := 120
const MOST := 9 * 3600
## Longer than this and ships come in too, from this wave on.
const SHIPS_AFTER := 15 * 60
const SHIPS_FROM := 4
## So many waves' worth after an hour, and twice that after four.
const AN_HOUR := 6.0


static func now() -> int:
	return int(Time.get_unix_time_from_system())


## A clock that went backwards, or a save that doesn't know, counts as no time.
static func gap(seen: int, now: int) -> int:
	return maxi(0, now - seen) if seen > 0 else 0


static func waves_worth(seconds: int) -> float:
	return AN_HOUR * sqrt(mini(seconds, MOST) / 3600.0) if seconds >= LEAST else 0.0


## All the gold a wave holds: every layer of it, and the bonus for clearing it.
static func worth(wave: int) -> float:
	var layers := 0
	for spawn: Array in Waves.make(wave):
		layers += int(spawn[2])
	return layers * Tuning.layer_gold(wave) + Tuning.clear_bonus(wave)


## Pays for the time away and lets the ships in. Gives the gold; 0 means there is nothing to tell.
static func come_back(battle: Battle, seconds: int) -> int:
	if battle.towers.is_empty():
		return 0
	var pay := roundi(waves_worth(seconds) * battle.usual())
	battle.gold += pay
	if seconds >= SHIPS_AFTER and battle.wave >= SHIPS_FROM:
		Courses.arrive(battle)
	return pay


## "1 h 20 min"
static func span(seconds: int) -> String:
	var minutes := seconds / 60
	if minutes < 60:
		return "%d min" % minutes
	if minutes >= 48 * 60:
		return "%d days" % (minutes / 1440)
	return "%d h" % (minutes / 60) + (" %d min" % (minutes % 60) if minutes % 60 else "")
