class_name Habit
extends Node2D
## One of the three things that creatures do together (rules/company.gd), as one sees it in the place in view.

var show: CompanyShow
var pool: Pool
var creatures: Creatures
var fx: Fx
var sounds: Sounds
## the drawn ones of the two species in this place: those who seek, and those they seek
var seekers: Array[Creatures.Creature] = []
var partners: Array[Creatures.Creature] = []


## holds: the bond holds in this place. share: how many of the seekers have found room, 0 while they still settle.
func advance(_delta: float, _holds: bool, _share: float) -> void:
	pass


## Another place is in view. What has settled there long ago is simply there.
func clear() -> void:
	pass


## The ones that are full and wait for the hand.
func waiting() -> Array[CompanyShow.Vessel]:
	return []


## A catch touched this one: where the kth of its motes bursts out, and the moment it opens, the nth in this catch.
func scatter(who: Creatures.Creature, _k: int, _many: int) -> Vector2:
	return who.at


func open(_who: Creatures.Creature, _n: int, _from: Vector2) -> void:
	pass


func gather(bond: Company.Bond) -> void:
	seekers.clear()
	partners.clear()
	for one in creatures.all:
		if one.out or one.guest or one.arrive > 0.0:
			continue
		if one.kind == Company.PAIRS[bond][0]:
			seekers.append(one)
		elif one.kind == Company.PAIRS[bond][1]:
			partners.append(one)


## So many of those drawn have room. With little room it is still enough to see it.
func with_room(share: float) -> int:
	return 0 if share <= 0.0 or partners.is_empty() or seekers.is_empty() else clampi(roundi(sqrt(share) * seekers.size()), 1, seekers.size())


func spot(at: Vector2, wide: float, color: Color) -> void:
	draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false, color)
