from app import security


def test_password_roundtrip():
    stored = security.hash_password("correct horse")
    assert stored.startswith("scrypt$")
    assert security.verify_password("correct horse", stored)
    assert not security.verify_password("wrong", stored)
    assert not security.verify_password("x", "garbage")


def test_two_hashes_of_the_same_password_differ():
    assert security.hash_password("same") != security.hash_password("same")


def test_token_roundtrip():
    token = security.create_token(42)
    assert security.decode_token(token) == 42
    assert security.decode_token(token + "x") is None
    assert security.decode_token("nonsense") is None