from app.services.prediction.prediction_service import estimate_items, predict


def test_formula():
    assert predict(10, None, 0.9) == 41


def test_low_confidence_leans_high():
    assert estimate_items(3, "small", 0.3) == 15


def test_unknown_load_is_large():
    assert estimate_items(None, None, 0.9) == 30
