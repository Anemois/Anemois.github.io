class_name Fighter
extends RefCounted
## One player's body and gun.

const SPEED := 4.7
const CRAWL := 0.8
const SHELLS := 6
const HEALTH := 100.0

var id := 0
var pos := Vector2(30, 27)
var before := Vector2(30, 27)  # position one step ago, for drawing in between
var velocity := Vector2.ZERO
var aim := Vector2(1, 0)  # unit vector
var health := HEALTH
var alive := true
var down := false  # bleeding on the ground, waiting for a friend
var downs := 0  # times down this night
var bleed := 0.0  # seconds left while down
var saving := 0.0  # how far a friend is with getting this one up, 0 to 1
var safe := 0.0  # seconds nothing can hurt them, right after getting up
var shells := SHELLS
var reserve := 66
var gun_wait := 0.0
var reload_wait := 0.0
var shove_wait := 0.0
var crackers := 2
var using := 0.0  # seconds E has been held on something
var task := ""  # what on
var ready := false  # wants the night to begin
var out := false  # was in the bus when it left
var crowding := 0  # bodies touching: slows you down
var kills := 0
var last := Order.new()  # the previous order, to notice a fresh press
var off := Vector2.ZERO  # a guest's own body is drawn this much beside its place while a correction fades


func standing() -> bool:
	return alive and not down


## Where to draw them, `part` of the way between the last two steps.
func seen(part: float) -> Vector2:
	return before.lerp(pos, part) + off
