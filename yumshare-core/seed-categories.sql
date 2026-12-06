-- Default categories (the add-recipe form requires one). Run once in the Neon SQL editor.
INSERT INTO "categories" ("name", "description", "sort_order") VALUES
  ('Main Dish', 'Hearty main courses', 1),
  ('Appetizer', 'Starters and small bites', 2),
  ('Soup', 'Soups and broths', 3),
  ('Salad', 'Fresh and light salads', 4),
  ('Dessert', 'Sweets and desserts', 5),
  ('Beverage', 'Drinks and smoothies', 6),
  ('Breakfast', 'Morning meals', 7),
  ('Snack', 'Quick snacks', 8)
ON CONFLICT ("name") DO NOTHING;
