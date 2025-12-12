-- Insert data into the tables

USE health;

-- Seed default login user for marking:
-- username: gold
-- password: smiths (hash is: $2b$10$dvmafyM293LjS1.Dh88Am.V0UZCRXcTfqh1i7vs0Xv/jakVYzt//a)
INSERT INTO users (username, first_name, last_name, email, password_hash)
VALUES
  (
    'gold', 
    'Gold', 
    'User', 
    'gold@example.com', 
    '$2b$10$dvmafyM293LjS1.Dh88Am.V0UZCRXcTfqh1i7vs0Xv/jakVYzt//a'
  );

-- Insert test workout data for the 'gold' user (assuming gold is ID 1)
INSERT INTO workouts (user_id, activity_type, duration_mins, calories_burned, log_date)
VALUES
  (1, 'Running', 45, 450, CURDATE()),
  (1, 'Weightlifting', 60, 300, DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
  (1, 'Yoga', 30, 150, DATE_SUB(CURDATE(), INTERVAL 5 DAY));