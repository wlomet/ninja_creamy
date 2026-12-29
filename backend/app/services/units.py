from decimal import Decimal

BASE_UNITS: dict[str, str] = {"weight": "kg", "liquid": "L"}

UNIT_FACTORS: dict[str, dict[str, Decimal]] = {
    "weight": {"g": Decimal("0.001"), "kg": Decimal("1")},
    "liquid": {"ml": Decimal("0.001"), "cl": Decimal("0.01"), "L": Decimal("1")},
}


def normalize_ingredient(kind: str, quantity: Decimal | None, unit: str | None) -> tuple[Decimal | None, str | None]:
    if kind == "other":
        return quantity, unit
    if quantity is None or unit not in UNIT_FACTORS[kind]:
        raise ValueError(f"Unité invalide pour un ingrédient de type {kind}.")
    return quantity * UNIT_FACTORS[kind][unit], BASE_UNITS[kind]
