"""A sample module."""


def greet(name: str) -> str:
    """Return a greeting for name, or for the reader if it is empty."""
    return f"Hello, {name or 'you'}"
