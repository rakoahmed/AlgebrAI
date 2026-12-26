"""
Teaching content for the five skills.

Templates loop over SKILLS, so names, lesson outlines and reference notes live
in one place. `color` is the skill's colour across the site. `key` matches the concept tag in data/items.csv; `slug` is the
tutorial URL and the name of the lesson in static/js/lesson.js.
"""

SKILLS = [
    {
        'color': 'butter', 'opens': 'Open from the start',
        'key': 'add', 'slug': 'addition', 'op': 'plus', 'name': 'Addition',
        'idea': 'Put two lengths end to end.',
        'video': 'VScM8Z8Jls0',
        'activities': ['Join two blocks', 'Hop along the number line', 'Add in columns',
                       'Five to solve', 'Carry a ten'],
        'steps': [
            ('Know what it means', 'Adding combines two amounts into one. 3 + 5 is 3 things with 5 more joined on.', None),
            ('Line up the places', 'Write bigger numbers in columns: ones under ones, tens under tens.', '  23\n+ 45\n────\n  68'),
            ('Work right to left', 'Start with the ones. If a column makes 10 or more, carry the ten to the next column.', '  1\n  37\n+ 28\n────\n  65'),
        ],
        'ideas': [
            ('Draw it', 'Dots or blocks make small sums easy to see.'),
            ('Jump forward', 'Start at the first number on a line and jump ahead by the second.'),
            ('Split it up', '47 + 25 is (40 + 20) + (7 + 5).'),
        ],
    },
    {
        'color': 'pink', 'opens': 'Open from the start',
        'key': 'subtract', 'slug': 'subtraction', 'op': 'minus', 'name': 'Subtraction',
        'idea': 'Find the length that is left over.',
        'video': 'YLPbduEc4sA',
        'activities': ['Take some away', 'Hop backward', 'Subtract in columns',
                       'Five to solve', 'Borrow a ten'],
        'steps': [
            ('Know what it means', 'Subtracting removes part of an amount. 8 − 3 starts with 8 and takes 3 away.', None),
            ('Put the starting number on top', 'The number you are taking away goes underneath, lined up by place.', '  58\n− 23\n────\n  35'),
            ('Borrow when you need to', 'If the top digit is too small, borrow a ten from the next column.', '  4 12\n  5  2\n− 2  8\n──────\n  2  4'),
        ],
        'ideas': [
            ('Count back', 'Start at the first number and step backward.'),
            ('Think addition', 'For 52 − 28, ask what you add to 28 to reach 52.'),
            ('Round, then fix', '73 − 29 is 73 − 30, plus 1.'),
        ],
    },
    {
        'color': 'red', 'opens': 'Opens after addition and subtraction',
        'key': 'multiply', 'slug': 'multiplication', 'op': 'times', 'name': 'Multiplication',
        'idea': 'Stack equal rows.',
        'video': 'EI2qZC1vUGk',
        'activities': ['Build an array', 'Skip count', 'Multiply in columns',
                       'Five to solve', 'Hunt the times table'],
        'steps': [
            ('Know what it means', 'Multiplying adds the same number again and again. 3 × 4 is 4 + 4 + 4.', None),
            ('Learn the tables', 'Knowing the facts up to 10 × 10 by heart makes everything after them quicker.', '2 × 5 = 10\n3 × 7 = 21\n4 × 6 = 24'),
            ('Look for shortcuts', 'To multiply by 5, multiply by 10 and halve it. To multiply by 9, multiply by 10 and take one group away.', '18 × 5 = 180 ÷ 2 = 90\n 7 × 9 =  70 − 7 = 63'),
        ],
        'ideas': [
            ('Draw the rows', 'Rows and columns turn a product into a rectangle you can count.'),
            ('Swap the order', '3 × 8 and 8 × 3 are the same rectangle, turned.'),
            ('Split a side', '12 × 4 is 10 × 4 plus 2 × 4.'),
        ],
    },
    {
        'color': 'blue', 'opens': 'Opens after addition and subtraction',
        'key': 'divide', 'slug': 'division', 'op': 'over', 'name': 'Division',
        'idea': 'Measure how many times one length fits in another.',
        'video': 'irfMCIgFJZY',
        'activities': ['Share equally', 'Subtract again and again', 'Long division',
                       'Five to solve', 'What is left over'],
        'steps': [
            ('Know what it means', 'Dividing splits an amount into equal groups. 12 ÷ 3 shares 12 things among 3 people.', None),
            ('Turn it into multiplication', 'If 3 × 4 = 12, then 12 ÷ 3 = 4. Use one to check the other.', '3 × 4 = 12\n12 ÷ 3 = 4\n12 ÷ 4 = 3'),
            ('Deal with what is left', 'Some amounts do not split evenly. What is left is the remainder, and it is always smaller than the divisor.', '13 ÷ 4 = 3 remainder 1'),
        ],
        'ideas': [
            ('Picture sharing', 'Deal things out one at a time until they run out.'),
            ('Ask the reverse', 'For 20 ÷ 4, ask what times 4 makes 20.'),
            ('Count the groups', 'Make groups of the divisor and count them.'),
        ],
    },
    {
        'color': 'wine', 'opens': 'Opens after the other four',
        'key': 'linear_equations', 'slug': 'equations', 'op': 'equals', 'name': 'Equations',
        'idea': 'Find the length that makes both sides match.',
        'video': 'I1JTiWmPHFM',
        'activities': ['Keep the balance', 'Undo it', 'One step', 'Two steps', 'Check your answer'],
        'steps': [
            ('Know what it means', 'An equation says two sides are equal. x + 5 = 12 asks what number plus 5 makes 12.', None),
            ('Undo the operations', 'Adding undoes subtracting. Multiplying undoes dividing. Undo until x is alone.', None),
            ('Treat both sides the same', 'Whatever you do to one side, do to the other, so the two stay equal.', 'x + 5     = 12\nx + 5 − 5 = 12 − 5\nx         = 7'),
        ],
        'ideas': [
            ('Think of a scale', 'It only stays level if both sides change together.'),
            ('Work backward', 'Undo the last thing that was done to x first.'),
            ('Put it back in', 'Swap your answer in for x and see if both sides agree.'),
        ],
    },
]

SKILL_BY_KEY = {s['key']: s for s in SKILLS}


def skill_name(concept):
    """Display name for a concept tag, including tags admins add later."""
    skill = SKILL_BY_KEY.get(concept)
    return skill['name'] if skill else concept.replace('_', ' ').capitalize()


def order_mastery(mastery):
    """(concept, probability) pairs in teaching order, unknown tags last."""
    known = [(s['key'], mastery[s['key']]) for s in SKILLS if s['key'] in mastery]
    extra = sorted((c, p) for c, p in mastery.items() if c not in SKILL_BY_KEY)
    return known + extra


def difficulty_word(d):
    """Plain word for an item's 0-1 difficulty."""
    d = 0.5 if d is None else d
    return 'Easy' if d <= 0.2 else 'Medium' if d <= 0.4 else 'Hard'
