class_name Fighter
extends RefCounted
## One player's body and gun.

const SPEED := 4.7
const CRAWL := 0.8
const LOADED := 0.62  # how much slower with a can of petrol in the arms
const SHELLS := 6
const NAILS := 8
const HEALTH := 100.0

enum {SHOTGUN, NAILER}
enum {PETROL, NOISE}  # with friends: who fetches, and who calls them away

var id := 0
var pos := Vector2(30, 27)
var before := Vector2(30, 27)  # position one step ago, for drawing in between
var velocity := Vector2.ZERO
var aim := Vector2(1, 0)  # unit vector
var mark := Vector2.ZERO  # the point aimed at
var health := HEALTH
var alive := true
var down := false  # bleeding on the ground, waiting for a friend
var downs := 0  # times down this night
var bleed := 0.0  # seconds left while down
var saving := 0.0  # how far a friend is with getting this one up, 0 to 1
var sore := 0.0  # seconds until the next bite can land
var safe := 0.0  # seconds nothing can hurt them, right after getting up
var shells := SHELLS
var reserve := 66
var gun := SHOTGUN  # in hand
var nails := NAILS  # in the magazine: there are always more
var gun_wait := 0.0
var reload_wait := 0.0
var shove_wait := 0.0
var crackers := 2
var carrying := 0  # seconds of light in the can in their arms, 0 without one
var left_can := Vector2.ZERO  # the can just put down: not taken up again before they have stepped away
var left_wait := 0.0  # seconds until it is taken up again
var spilt := 0  # metres out of the can in their arms
var spilt_at := Vector2.ZERO  # and where the last one was
var using := 0.0  # seconds E has been held on something
var task := ""  # what on
var ready := false  # wants the night to begin
var out := false  # was in the bus when it left
var job := PETROL  # what they did last: the first is given, then whatever they do makes it theirs
var shown := false  # has really done something of that job
var crowding := 0  # bodies touching: slows you down
var kills := 0
var last := Order.new()  # the previous order, to notice a fresh press
var off := Vector2.ZERO  # a guest's own body is drawn this much beside its place while a correction fades


func standing() -> bool:
	return alive and not down


## Where to draw them, `part` of the way between the last two steps.
func seen(part: float) -> Vector2:
	return before.lerp(pos, part) + off
