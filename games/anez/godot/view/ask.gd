class_name Ask
extends RefCounted
## Whoever starts the night in need is asked once a day, by being shown what is at stake. It stands between my hands and
## the World, so it works the same alone, for a host and for a guest, and no rule and no bot knows about it. The day
## goes on; pressing again starts the night, and walking off makes it go away.

const LEAST := World.NIGHT_TIME / 3.0  # less light than this
const LASTS := 9.0
const OFF := 3.0  # metres, but whoever pressed in full run still gets to read it
const READ := 3.0

var text: Array[String] = []  # two lines, empty when nothing is asked

var _asked := ""  # the day of the last question
var _at := Vector2.ZERO
var _age := 0.0
var _held := false  # E is still down from the press that was asked about


## What is at stake, or nothing: never when there is nothing left to do about it.
static func why(world: World, me: int) -> Array[String]:
	var i := world.player(me)
	if not i or not i.standing() or i.ready or world.phase != World.DAY:
		return []
	if i.carrying and world.fuel < world.tank() - 1.0:
		return ["YOU ARE HOLDING %d SECONDS OF LIGHT" % i.carrying, "POUR IT INTO THE GENERATOR FIRST"]
	# with friends only the last one ready starts it
	if world.fuel >= LEAST or world.cans.is_empty() or world.players.any(func(p: Fighter) -> bool: return p != i and p.standing() and not p.ready):
		return []
	var n := world.cans.size()
	return ["LIGHT FOR %d OF %d SECONDS" % [roundi(world.fuel), roundi(World.NIGHT_TIME)], "1 CAN IS STILL OUT THERE" if n == 1 else "%d CANS ARE STILL OUT THERE" % n]


## Once a step, with what my hands want: takes the first press away.
func hear(o: Order, world: World, me: int) -> void:
	_age += World.STEP
	var i := world.player(me)
	var stake := why(world, me)
	if stake.is_empty() or _age > LASTS or (_age > READ and i.pos.distance_to(_at) > OFF):
		text = []
	elif text:
		text = stake
	_held = _held and o.use
	if _held:
		o.use = false
	var day := "%d.%d.%d.%d" % [world.luck_, world.way, world.night, world.back]
	if stake.is_empty() or text or _asked == day:
		return
	var bell := o.use and i.pos.distance_to(Block.BELL) < 2.2
	if not o.ready and not bell:
		return
	_held = o.use
	o.use = false
	o.ready = false
	_asked = day
	_at = i.pos
	_age = 0.0
	text = stake
