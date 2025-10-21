"""
CSV loader for problem bank items
"""
import csv
import os
from .models import Item

def load_items_from_csv(csv_path: str, session):
    """
    Load items from CSV file into database
    
    Args:
        csv_path: Path to CSV file
        session: Database session
    """
    if not os.path.exists(csv_path):
        print(f"CSV file not found: {csv_path}")
        return
    
    required_headers = ['id', 'prompt', 'answer', 'concepts', 'prereqs', 'difficulty', 'hint1', 'hint2', 'solution']
    
    with open(csv_path, 'r', encoding='utf-8') as csvfile:
        reader = csv.DictReader(csvfile)
        
        # Validate headers
        if not all(header in reader.fieldnames for header in required_headers):
            missing = [h for h in required_headers if h not in reader.fieldnames]
            raise ValueError(f"Missing required headers in CSV: {missing}")
        
        items_loaded = 0
        for row in reader:
            try:
                # Parse difficulty as float
                difficulty = float(row['difficulty']) if row['difficulty'].strip() else 0.5
                
                # Create item
                item = Item(
                    id=int(row['id']),
                    prompt=row['prompt'].strip(),
                    answer=row['answer'].strip(),
                    concepts=row['concepts'].strip() if row['concepts'] else None,
                    prereqs=row['prereqs'].strip() if row['prereqs'] else None,
                    difficulty=difficulty,
                    hint1=row['hint1'].strip() if row['hint1'] else None,
                    hint2=row['hint2'].strip() if row['hint2'] else None,
                    solution=row['solution'].strip() if row['solution'] else None
                )
                
                session.add(item)
                items_loaded += 1
                
            except (ValueError, KeyError) as e:
                print(f"Error loading row {row}: {e}")
                continue
        
        session.commit()
        print(f"Successfully loaded {items_loaded} items from CSV")