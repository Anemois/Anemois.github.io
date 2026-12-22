class_name Tips
extends RefCounted
# Says each thing once, at the moment it matters, until the player has done it.

const FOES := {
	"shade": "In the dark it has no body.  Strike it in the light.",
	"warden": "Light turns it to stone.  Break it in the dark.",
	"snuffer": "It drinks the flame.  Swat it.",
	"drinker": "It is thirsty.  Leave the flame lying, then strike its open heart.",
}

# what the player has learned, kept in the save
var known: Array = []
var text := ""
var alpha := 0.0
var _next := ""
var _foe := ""
var _foe_t := 0.0
var _weak_t := 0


func learn(what: String) -> void:
	if not known.has(what):
		known.append(what)


func hear(e: Dictionary, world: World, my_id: int) -> void:
	match e.name:
		"hit":
			if e.get("by", -1) == my_id:
				learn("strike")
		"throw":
			learn("throw")
		"take":
			learn("take")
		"dash":
			if known.has("throw"):
				learn("dash")
		"wake":
			if FOES.has(e.kind) and not known.has(e.kind):
				_foe = e.kind
				_foe_t = 7.0
				learn(e.kind)
		"relic":
			learn("relic")
		"lit":
			learn("light" if e.room == 0 else "light2")
		"floor":
			if world.depth > 1:
				learn("stairs")


func advance(world: World, hero: Hero, dt: float) -> void:
	_foe_t -= dt
	_next = _choose(world, hero)
	if _next != text:
		alpha = move_toward(alpha, 0.0, dt * 5.0)
		if alpha == 0.0:
			text = _next
	elif text != "":
		alpha = move_toward(alpha, 1.0, dt * 4.0)


func _choose(world: World, hero: Hero) -> String:
	var flame := world.flame
	if world.over != "":
		return ""
	if hero.down:
		return "The flame lifts you up" if hero.rise > 0.0 else "Too far from the light"
	if not flame.burning:
		return "The flame is out.  Carry it to a burning brazier."
	if world.stairs_open and not known.has("stairs"):
		return "Carry the flame down the stairs"
	if _foe_t > 0.0:
		return FOES[_foe]
	if flame.fuel < Flame.REVIVE and not known.has("weak2"):
		_weak_t += 1
		if _weak_t > 400:
			learn("weak2")
		return "The flame grows weak.  Kills feed it, new braziers fill it."
	if not known.has("light"):
		return "W A S D  move.   Bring the flame to the cold brazier."
	var fighting := false
	for foe in world.foes:
		fighting = fighting or (foe.awake and foe.pos.distance_to(hero.pos) < 480.0)
	if fighting and not known.has("strike"):
		return "Left click  strike"
	if fighting and not known.has("throw"):
		return "Right click  throw the flame, and strike with both hands"
	if not world.gifts.is_empty() and not known.has("relic"):
		return "Choose one relic"
	var boss_near := world.boss != null and world.boss.awake
	if flame.state == Flame.LYING and not boss_near and not known.has("take") and known.has("throw"):
		return "Right click near the flame  take it back"
	if fighting and not known.has("dash"):
		return "Space  dash through a blow"
	if not known.has("light2") and world.dungeon.room_at(hero.pos) != null and not world.dungeon.room_at(hero.pos).lit:
		return "Keep the flame at the brazier until it catches"
	return ""
