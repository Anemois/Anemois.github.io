class_name Dance
extends LooseMoon
## A ring that turns. A lantern that goes round with it takes one light after another along.

func fit(where: Vector2, water: Rect2) -> void:
	size = where
	area = water
	moon = water.position + water.size * Vector2(0.50, 0.50)
