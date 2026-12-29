class_name Place
extends Marker3D
## Where something in the room stands, and how it is looked at. The marker lies at the thing's foot, its +z toward
## whoever looks; everything below is in its own axes, the same as that station had in the three.js office.

## a screen this much wider than high
const LOW := 1.9

## the middle of what is looked at, and the way the eye looks at it
@export var middle := Vector3(0, 1.5, 0)
@export var way := Vector3(0, 0, -1)
## how much of it has to fit on the screen (metres across and up), and the lens
@export var hold := Vector2(2, 1.5)
@export var lens := 40.0
@export_group("Tall screen", "tall_")
## the same for a screen higher than wide; no `tall_hold`: as above
@export var tall_hold := Vector2.ZERO
@export var tall_middle := Vector3.ZERO
@export var tall_way := Vector3.ZERO
@export_group("")
## how much of it has to fit on a screen as low as a phone on its side, where the page has its controls beside it (css/cabinet.css); as above at (0, 0)
@export var low_hold := Vector2.ZERO
## the eye stays this far away and the lens changes instead (0: the eye steps back until it fits)
@export var stay := 0.0
@export var tall_stay := 0.0
## on the way there the eyes stay on it: for something one bends over, which would else come into view only at the end
@export var watched := false
## where a person stands before leaning in; none at (0, 0, 0)
@export var stand := Vector3.ZERO


## Where the eye is, what it looks at and its lens, on a screen this wide for its height.
func view(aspect: float) -> Dictionary:
	var tall := aspect < 1.0 and tall_hold != Vector2.ZERO
	var size := tall_hold if tall else low_hold if aspect > LOW and low_hold != Vector2.ZERO else hold
	var look := to_global(tall_middle if tall else middle)
	var along := (global_basis * (tall_way if tall and tall_way != Vector3.ZERO else way)).normalized()
	# half the height that must be seen
	var half := maxf(size.y, size.x / aspect) / 2
	var far := tall_stay if tall else stay
	if far > 0.0:
		return {"eye": look - along * far, "look": look, "lens": minf(80.0, rad_to_deg(2 * atan(half / far)))}
	return {"eye": look - along * half / tan(deg_to_rad(lens) / 2), "look": look, "lens": lens}
