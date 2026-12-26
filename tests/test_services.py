"""
Tests for multiple-choice options
"""
import csv
import os
from types import SimpleNamespace
import pytest
from src.services import generate_multiple_choice_options

ITEMS_CSV = os.path.join(os.path.dirname(__file__), '..', 'data', 'items.csv')

def load_items():
    with open(ITEMS_CSV, encoding='utf-8', newline='') as f:
        return [SimpleNamespace(prompt=row['prompt'], answer=row['answer']) for row in csv.DictReader(f)]

@pytest.mark.parametrize('item', load_items(), ids=lambda item: item.prompt)
def test_options(item):
    """Every problem gets four different choices, and one of them is right"""
    for _ in range(20):  # options are random
        options = generate_multiple_choice_options(item)
        assert len(set(options)) == 4
        assert any(abs(float(o) - float(item.answer)) < 0.001 for o in options)
        if 'x' not in item.prompt:
            assert min(float(o) for o in options) >= 0
